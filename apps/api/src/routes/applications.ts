import { Hono } from 'hono';
import { and, asc, eq, inArray } from 'drizzle-orm';
import {
  APPLICATION_STATUS_PROGRESS,
  applicationSchema,
  applicationStatusSchema,
  applicationUpdateSchema,
  labelOf,
  type ApplicationStatus,
} from '@progressstack/shared';
import { applicationEvents, applications, companies } from '../db/schema';
import type { AppEnv } from '../env';
import { logActivity } from '../lib/activity';
import { getOwned, registerCrud, type Ctx, type Row } from '../lib/crud';
import { addDays, startOfMonth, todayIn } from '../lib/dates';
import { assertOrdered, assertOwnFileKey, badRequest, chunk, newId, now, validate } from '../lib/http';

export const applicationRoutes = new Hono<AppEnv>();

/** Finds a company by id (ownership-checked) or by name, creating it when the name is new. */
export async function resolveCompany(
  c: Ctx,
  input: { companyId?: string | null; companyName?: string | null; companyWebsite?: string | null; companyLogoKey?: string | null },
): Promise<string> {
  const db = c.get('db');
  const userId = c.get('userId');
  if (input.companyId) return (await getOwned(c, companies, input.companyId, 'company')).id;
  const name = input.companyName?.trim();
  if (!name) throw badRequest('Company is required');
  const [existing] = await db
    .select()
    .from(companies)
    .where(and(eq(companies.userId, userId), eq(companies.name, name)));
  if (existing) {
    const patch: Record<string, unknown> = {};
    if (input.companyWebsite && !existing.website) patch.website = input.companyWebsite;
    if (input.companyLogoKey) patch.logoKey = input.companyLogoKey;
    if (Object.keys(patch).length) await db.update(companies).set({ ...patch, updatedAt: now() }).where(eq(companies.id, existing.id));
    return existing.id;
  }
  const ts = now();
  const [created] = await db
    .insert(companies)
    .values({
      id: newId(),
      userId,
      name,
      website: input.companyWebsite ?? null,
      logoKey: input.companyLogoKey ?? null,
      createdAt: ts,
      updatedAt: ts,
    })
    .returning();
  await logActivity(db, userId, 'created', `Added new company - ${name}`, 'company', created.id);
  return created.id;
}

export async function withCompanies(c: Ctx, rows: Row[]): Promise<Row[]> {
  const ids = [...new Set(rows.map((r) => r.companyId as string))];
  const map = new Map<string, typeof companies.$inferSelect>();
  for (const part of chunk(ids)) {
    if (!part.length) continue;
    for (const co of await c.get('db').select().from(companies).where(inArray(companies.id, part))) map.set(co.id, co);
  }
  return rows.map((r) => {
    const co = map.get(r.companyId);
    return { ...r, companyName: co?.name ?? '', companyLogoKey: co?.logoKey ?? null, companyWebsite: co?.website ?? null };
  });
}

export async function recordStatusChange(c: Ctx, row: Row, from: string | null, to: string, note?: string | null) {
  const db = c.get('db');
  await db.insert(applicationEvents).values({
    id: newId(),
    userId: c.get('userId'),
    applicationId: row.id,
    fromStatus: from,
    toStatus: to,
    note: note ?? null,
    occurredAt: now(),
  });
}

applicationRoutes.get('/stats', async (c) => {
  const userId = c.get('userId');
  const tz = c.get('tz');
  const days = Math.min(365, Math.max(7, Number(c.req.query('days')) || 30));
  const today = todayIn(tz);
  const from = addDays(today, -(days - 1));
  const monthStartMs = Date.parse(`${startOfMonth(today)}T00:00:00Z`);
  const DB = c.env.DB;

  const [statusRows, timelineRows, topRows, deltaRows, newRow] = await DB.batch([
    DB.prepare('SELECT status, COUNT(*) AS n FROM applications WHERE user_id = ? GROUP BY status').bind(userId),
    DB.prepare(
      `SELECT applied_date AS date, status, COUNT(*) AS n FROM applications
       WHERE user_id = ? AND applied_date BETWEEN ? AND ? GROUP BY applied_date, status`,
    ).bind(userId, from, today),
    DB.prepare(
      `SELECT c.id, c.name, c.logo_key AS logoKey, COUNT(a.id) AS n FROM applications a
       JOIN companies c ON c.id = a.company_id WHERE a.user_id = ?
       GROUP BY c.id ORDER BY n DESC LIMIT 5`,
    ).bind(userId),
    DB.prepare(
      `SELECT to_status AS status, COUNT(DISTINCT application_id) AS n FROM application_events
       WHERE user_id = ? AND occurred_at >= ? GROUP BY to_status`,
    ).bind(userId, monthStartMs),
    DB.prepare('SELECT COUNT(*) AS n FROM applications WHERE user_id = ? AND applied_date >= ?').bind(
      userId,
      startOfMonth(today),
    ),
  ]);

  const statusCounts: Record<string, number> = {};
  let total = 0;
  for (const r of statusRows.results as { status: string; n: number }[]) {
    statusCounts[r.status] = r.n;
    total += r.n;
  }
  const monthDeltas: Record<string, number> = {};
  for (const r of deltaRows.results as { status: string; n: number }[]) monthDeltas[r.status] = r.n;

  return c.json({
    total,
    statusCounts,
    monthDeltas,
    newThisMonth: (newRow.results[0] as { n: number } | undefined)?.n ?? 0,
    timeline: timelineRows.results,
    topCompanies: topRows.results,
    from,
    to: today,
  });
});

applicationRoutes.get('/:id/timeline', async (c) => {
  const app = await getOwned(c, applications, c.req.param('id'), 'application');
  const events = await c
    .get('db')
    .select()
    .from(applicationEvents)
    .where(eq(applicationEvents.applicationId, app.id))
    .orderBy(asc(applicationEvents.occurredAt));
  return c.json({ items: events });
});

applicationRoutes.patch('/:id/status', validate('json', applicationStatusSchema), async (c) => {
  const db = c.get('db');
  const userId = c.get('userId');
  const existing = await getOwned(c, applications, c.req.param('id'), 'application');
  const { status, note } = c.req.valid('json');
  if (status === existing.status) return c.json((await withCompanies(c, [existing]))[0]);
  const [row] = await db
    .update(applications)
    .set({ status, progress: APPLICATION_STATUS_PROGRESS[status], updatedAt: now() })
    .where(eq(applications.id, existing.id))
    .returning();
  await recordStatusChange(c, row, existing.status, status, note);
  const [withCo] = await withCompanies(c, [row]);
  await logActivity(
    db,
    userId,
    'status_changed',
    `${withCo.companyName} moved to ${labelOf(status)}`,
    'application',
    row.id,
  );
  return c.json({ ...withCo, tags: [] });
});

registerCrud(applicationRoutes, {
  table: applications,
  entityType: 'application',
  noun: 'application',
  createSchema: applicationSchema,
  updateSchema: applicationUpdateSchema,
  filters: {
    status: applications.status,
    companyId: applications.companyId,
    workMode: applications.workMode,
    source: applications.source,
    priority: applications.priority,
  },
  searchColumns: [applications.role, applications.location, applications.notes],
  dateColumn: applications.appliedDate,
  sorts: {
    applied: applications.appliedDate,
    role: applications.role,
    status: applications.status,
    nextStep: applications.nextStepDate,
    updated: applications.updatedAt,
  },
  defaultSort: 'applied',
  taggable: true,
  hasUpdatedAt: true,
  titleOf: (r) => `${r.companyName ?? ''} - ${r.role}`,
  createdSummary: (r) => (r.status === 'wishlist' ? `Bookmarked ${r.companyName}` : `Applied to ${r.companyName}`),
  searchBody: (r) => [r.location, r.notes, r.nextStep, r.source].filter(Boolean).join(' '),
  async prepare(c, data, existing) {
    const { companyId, companyName, companyWebsite, companyLogoKey, ...rest } = data as Row;
    assertOwnFileKey(c.get('userId'), companyLogoKey, 'companyLogoKey');
    assertOrdered({ ...existing, ...rest }, 'appliedDate', 'nextStepDate', 'Next step date cannot be before the applied date');
    const out: Record<string, unknown> = { ...rest };
    if (!existing || companyId || companyName) {
      if (companyId || companyName) {
        out.companyId = await resolveCompany(c, { companyId, companyName, companyWebsite, companyLogoKey });
      }
    }
    const status = (rest.status ?? existing?.status) as ApplicationStatus | undefined;
    const progressFor = (s: unknown) => APPLICATION_STATUS_PROGRESS[s as ApplicationStatus];
    if (!existing && (rest.progress === null || rest.progress === undefined) && status) {
      out.progress = progressFor(status);
    } else if (existing && rest.status && rest.status !== existing.status && rest.progress === undefined) {
      out.progress = progressFor(rest.status);
    }
    return out;
  },
  enrich: withCompanies,
  async afterCreate(c, row) {
    await recordStatusChange(c, row, null, row.status);
  },
  async afterUpdate(c, row, existing) {
    if (row.status !== existing.status) await recordStatusChange(c, row, existing.status, row.status);
  },
});
