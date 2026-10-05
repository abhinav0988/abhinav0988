import { Hono } from 'hono';
import { and, eq, inArray } from 'drizzle-orm';
import {
  APPLICATION_STATUSES,
  APPLICATION_STATUS_PROGRESS,
  interviewSchema,
  interviewUpdateSchema,
  labelOf,
  type ApplicationStatus,
} from '@progressstack/shared';
import { applications, companies, interviews } from '../db/schema';
import type { AppEnv } from '../env';
import { getOwned, registerCrud, type Ctx, type Row } from '../lib/crud';
import { chunk, newId, now } from '../lib/http';
import { recordStatusChange, resolveCompany } from './applications';

export const interviewRoutes = new Hono<AppEnv>();

const ROUND_TO_STATUS: Record<string, ApplicationStatus> = {
  oa: 'oa',
  technical: 'technical',
  hr: 'hr',
  managerial: 'hr',
  final: 'hr',
};

const rank = (s: string) => APPLICATION_STATUSES.indexOf(s as ApplicationStatus);

async function resolveApplication(c: Ctx, data: Row): Promise<string> {
  if (data.applicationId) return (await getOwned(c, applications, data.applicationId, 'application')).id;
  const db = c.get('db');
  const userId = c.get('userId');
  const companyId = await resolveCompany(c, { companyName: data.companyName });
  const [existing] = await db
    .select({ id: applications.id })
    .from(applications)
    .where(and(eq(applications.userId, userId), eq(applications.companyId, companyId), eq(applications.role, data.role)));
  if (existing) return existing.id;
  const status = ROUND_TO_STATUS[data.round] ?? 'applied';
  const ts = now();
  const [created] = await db
    .insert(applications)
    .values({
      id: newId(),
      userId,
      companyId,
      role: data.role,
      status,
      progress: APPLICATION_STATUS_PROGRESS[status],
      createdAt: ts,
      updatedAt: ts,
    })
    .returning();
  await recordStatusChange(c, created, null, status);
  return created.id;
}

async function withApplication(c: Ctx, rows: Row[]): Promise<Row[]> {
  const db = c.get('db');
  const appIds = [...new Set(rows.map((r) => r.applicationId as string))];
  const apps = new Map<string, { role: string; companyName: string; companyLogoKey: string | null }>();
  for (const part of chunk(appIds)) {
    if (!part.length) continue;
    const found = await db
      .select({ id: applications.id, role: applications.role, companyName: companies.name, companyLogoKey: companies.logoKey })
      .from(applications)
      .innerJoin(companies, eq(companies.id, applications.companyId))
      .where(inArray(applications.id, part));
    for (const a of found) apps.set(a.id, a);
  }
  return rows.map((r) => {
    const a = apps.get(r.applicationId);
    return { ...r, role: a?.role ?? '', companyName: a?.companyName ?? '', companyLogoKey: a?.companyLogoKey ?? null };
  });
}

/** Moves the parent application forward when an interview for a later round is scheduled. */
async function advanceApplication(c: Ctx, interview: Row) {
  const target = ROUND_TO_STATUS[interview.round];
  if (!target) return;
  const app = await getOwned(c, applications, interview.applicationId, 'application');
  if (['rejected', 'withdrawn', 'offer', 'selected'].includes(app.status) || rank(app.status) >= rank(target)) return;
  const [row] = await c
    .get('db')
    .update(applications)
    .set({ status: target, progress: APPLICATION_STATUS_PROGRESS[target], updatedAt: now() })
    .where(eq(applications.id, app.id))
    .returning();
  await recordStatusChange(c, row, app.status, target, `${labelOf(interview.round)} interview scheduled`);
}

interviewRoutes.get('/stats', async (c) => {
  const userId = c.get('userId');
  const weekAhead = Date.now() + 7 * 86_400_000;
  const [byStatus, upcoming] = await c.env.DB.batch([
    c.env.DB.prepare('SELECT status, COUNT(*) AS n FROM interviews WHERE user_id = ? GROUP BY status').bind(userId),
    c.env.DB.prepare(
      "SELECT COUNT(*) AS n FROM interviews WHERE user_id = ? AND status = 'upcoming' AND scheduled_at BETWEEN ? AND ?",
    ).bind(userId, Date.now(), weekAhead),
  ]);
  const statusCounts: Record<string, number> = {};
  let total = 0;
  for (const r of byStatus.results as { status: string; n: number }[]) {
    statusCounts[r.status] = r.n;
    total += r.n;
  }
  return c.json({ total, statusCounts, upcomingNext7Days: (upcoming.results[0] as { n: number }).n });
});

registerCrud(interviewRoutes, {
  table: interviews,
  entityType: 'interview',
  noun: 'interview',
  createSchema: interviewSchema,
  updateSchema: interviewUpdateSchema,
  filters: {
    status: interviews.status,
    applicationId: interviews.applicationId,
    mode: interviews.mode,
    round: interviews.round,
  },
  searchColumns: [interviews.notes, interviews.prepTopics, interviews.interviewer],
  dateColumn: interviews.scheduledAt,
  sorts: { scheduled: interviews.scheduledAt, status: interviews.status, round: interviews.round },
  defaultSort: 'scheduled',
  taggable: true,
  hasUpdatedAt: true,
  titleOf: (r) => `${r.companyName ?? ''} ${labelOf(r.round)}`.trim(),
  createdSummary: (r) => `Interview scheduled with ${r.companyName}`,
  searchBody: (r) => [r.role, r.prepTopics, r.notes, r.preparation, r.feedback].filter(Boolean).join(' '),
  async prepare(c, data, existing) {
    const { companyName, role, ...rest } = data as Row;
    const out: Record<string, unknown> = { ...rest };
    if (!existing || rest.applicationId || companyName) {
      if (rest.applicationId || (companyName && role)) {
        out.applicationId = await resolveApplication(c, { ...rest, companyName, role, round: rest.round ?? existing?.round });
      }
    }
    return out;
  },
  enrich: withApplication,
  async afterCreate(c, row) {
    await advanceApplication(c, row);
  },
  async afterUpdate(c, row, existing) {
    if (row.round !== existing.round || row.applicationId !== existing.applicationId) {
      await advanceApplication(c, row);
    }
  },
});
