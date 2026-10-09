import { Hono } from 'hono';
import { and, asc, eq, inArray, sql } from 'drizzle-orm';
import { z } from 'zod';
import {
  codeChangeSchema,
  codeChangeUpdateSchema,
  journalEntrySchema,
  journalEntryUpdateSchema,
  microserviceSchema,
  microserviceUpdateSchema,
  weakPointSchema,
  weakPointUpdateSchema,
} from '@progressstack/shared';
import {
  codeChangeFiles,
  codeChanges,
  companies,
  interviews,
  journalEntries,
  journalItems,
  microservices,
  resources,
  studyTopics,
  targets,
  tasks,
  weakPointActions,
  weakPointLinks,
  weakPointLogs,
  weakPointMilestones,
  weakPoints,
} from '../db/schema';
import type { AppEnv } from '../env';
import { getOwned, registerCrud, type Ctx, type Row } from '../lib/crud';
import { addDays, localParts, paddedEpochRange, startOfMonth, startOfWeek, todayIn } from '../lib/dates';
import { chunk, defined, newId, notFound, now, validate } from '../lib/http';
import { streakFrom } from '../lib/streak';

// ---------- Microservices ----------
export const microserviceRoutes = new Hono<AppEnv>();
registerCrud(microserviceRoutes, {
  table: microservices,
  entityType: 'microservice',
  noun: 'microservice',
  createSchema: microserviceSchema,
  updateSchema: microserviceUpdateSchema,
  searchColumns: [microservices.name],
  sorts: { name: microservices.name },
  defaultSort: 'name',
  defaultDir: 'asc',
  titleOf: (r) => r.name,
  async enrich(c, rows) {
    const counts = new Map<string, number>();
    for (const part of chunk(rows.map((r) => r.id))) {
      if (!part.length) continue;
      const res = await c
        .get('db')
        .select({ id: codeChanges.microserviceId, n: sql<number>`COUNT(*)` })
        .from(codeChanges)
        .where(inArray(codeChanges.microserviceId, part))
        .groupBy(codeChanges.microserviceId);
      for (const r of res) counts.set(r.id, r.n);
    }
    return rows.map((r) => ({ ...r, changeCount: counts.get(r.id) ?? 0 }));
  },
});

// ---------- Code changes ----------
export async function withCodeChangeDetails(c: Ctx, rows: Row[]): Promise<Row[]> {
  const db = c.get('db');
  const files = new Map<string, Row[]>();
  const services = new Map<string, string>();
  for (const part of chunk(rows.map((r) => r.id))) {
    if (!part.length) continue;
    for (const f of await db.select().from(codeChangeFiles).where(inArray(codeChangeFiles.codeChangeId, part)))
      files.set(f.codeChangeId, [...(files.get(f.codeChangeId) ?? []), f]);
  }
  for (const part of chunk([...new Set(rows.map((r) => r.microserviceId as string))])) {
    if (!part.length) continue;
    for (const m of await db.select({ id: microservices.id, name: microservices.name }).from(microservices).where(inArray(microservices.id, part)))
      services.set(m.id, m.name);
  }
  return rows.map((r) => ({ ...r, microserviceName: services.get(r.microserviceId) ?? '', files: files.get(r.id) ?? [] }));
}

async function replaceFiles(c: Ctx, codeChangeId: string, files: z.infer<typeof codeChangeSchema>['files']) {
  const db = c.get('db');
  await db.delete(codeChangeFiles).where(eq(codeChangeFiles.codeChangeId, codeChangeId));
  if (files?.length) {
    await db.insert(codeChangeFiles).values(
      files.map((f, i) => ({
        id: newId(),
        codeChangeId,
        path: f.path,
        additions: f.additions ?? null,
        deletions: f.deletions ?? null,
        note: f.note ?? null,
        changeKind: f.changeKind ?? null,
        diffText: f.diffText ?? null,
        sortOrder: f.sortOrder ?? i,
      })),
    );
  }
}

export const codeChangeRoutes = new Hono<AppEnv>();

const SPRINT_DAYS = 14;

codeChangeRoutes.get('/stats', async (c) => {
  const userId = c.get('userId');
  const tz = c.get('tz');
  const today = todayIn(tz);
  const weekStart = startOfWeek(today, c.get('weekStart'));
  const sprintStart = addDays(today, -(SPRINT_DAYS - 1));
  const windowStart = weekStart < sprintStart ? weekStart : sprintStart;
  const [padFrom, padTo] = paddedEpochRange(windowStart, today);
  const DB = c.env.DB;
  const [byService, byEnv, byStatus, recent] = await DB.batch([
    DB.prepare(
      `SELECT ms.name, COUNT(*) AS n FROM code_changes cc JOIN microservices ms ON ms.id = cc.microservice_id
       WHERE cc.user_id = ? GROUP BY ms.id ORDER BY n DESC`,
    ).bind(userId),
    DB.prepare('SELECT environment, COUNT(*) AS n FROM code_changes WHERE user_id = ? GROUP BY environment').bind(userId),
    DB.prepare('SELECT status, COUNT(*) AS n FROM code_changes WHERE user_id = ? GROUP BY status').bind(userId),
    DB.prepare(
      `SELECT cc.changed_at AS at, cc.microservice_id AS ms,
              (SELECT COUNT(*) FROM code_change_files f WHERE f.code_change_id = cc.id) AS files
       FROM code_changes cc WHERE cc.user_id = ? AND cc.changed_at BETWEEN ? AND ?`,
    ).bind(userId, padFrom, padTo),
  ]);
  const window = (from: string) => {
    const rows = (recent.results as { at: number; ms: string; files: number }[]).filter((r) => {
      const d = localParts(r.at, tz).date;
      return d >= from && d <= today;
    });
    return {
      changes: rows.length,
      files: rows.reduce((s, r) => s + r.files, 0),
      microservices: new Set(rows.map((r) => r.ms)).size,
    };
  };
  const total = (byStatus.results as { n: number }[]).reduce((s, r) => s + r.n, 0);
  return c.json({
    total,
    thisWeek: window(weekStart),
    sprint: { ...window(sprintStart), days: SPRINT_DAYS },
    byService: byService.results,
    byEnvironment: byEnv.results,
    byStatus: byStatus.results,
  });
});

registerCrud(codeChangeRoutes, {
  table: codeChanges,
  entityType: 'code_change',
  noun: 'code change',
  createSchema: codeChangeSchema,
  updateSchema: codeChangeUpdateSchema,
  filters: {
    microserviceId: codeChanges.microserviceId,
    environment: codeChanges.environment,
    status: codeChanges.status,
    changeType: codeChanges.changeType,
  },
  searchColumns: [codeChanges.title, codeChanges.purpose, codeChanges.ticket, codeChanges.commitRef, codeChanges.sprint],
  dateColumn: codeChanges.changedAt,
  sorts: { changed: codeChanges.changedAt, status: codeChanges.status },
  defaultSort: 'changed',
  taggable: true,
  hasUpdatedAt: true,
  titleOf: (r) => `${r.microserviceName ?? ''}: ${r.title || r.purpose}`,
  createdSummary: (r) => `Logged code change in ${r.microserviceName} (${String(r.environment).toUpperCase()})`,
  searchBody: (r) =>
    [r.title, r.ticket, r.commitRef, r.commitMessage, r.additionalNotes, ...(r.files ?? []).map((f: Row) => f.path)]
      .filter(Boolean)
      .join(' '),
  async prepare(c, data) {
    const { files, ...rest } = data as { files?: Row[] } & Row;
    if (rest.microserviceId) await getOwned(c, microservices, rest.microserviceId, 'microservice');
    if (!rest.title && rest.purpose) rest.title = String(rest.purpose).slice(0, 200);
    if (files) {
      rest.additions = files.reduce((s: number, f: Row) => s + (f.additions ?? 0), 0);
      rest.deletions = files.reduce((s: number, f: Row) => s + (f.deletions ?? 0), 0);
    }
    return rest;
  },
  async afterCreate(c, row, input) {
    await replaceFiles(c, row.id, (input as Row).files);
  },
  async afterUpdate(c, row, _existing, input) {
    if ((input as Row).files !== undefined) await replaceFiles(c, row.id, (input as Row).files);
  },
  enrich: withCodeChangeDetails,
});

// ---------- Journal ----------
async function withJournalDetails(c: Ctx, rows: Row[]): Promise<Row[]> {
  const db = c.get('db');
  const items = new Map<string, Row[]>();
  for (const part of chunk(rows.map((r) => r.id))) {
    if (!part.length) continue;
    for (const i of await db.select().from(journalItems).where(inArray(journalItems.entryId, part)))
      items.set(i.entryId, [...(items.get(i.entryId) ?? []), i]);
  }
  const changeIds = [...new Set(rows.map((r) => r.codeChangeId).filter(Boolean))] as string[];
  const changes = new Map<string, Row>();
  for (const part of chunk(changeIds)) {
    const found = await db.select().from(codeChanges).where(inArray(codeChanges.id, part));
    for (const cc of await withCodeChangeDetails(c, found as Row[])) changes.set(cc.id, cc);
  }
  return rows.map((r) => ({
    ...r,
    items: items.get(r.id) ?? [],
    codeChange: r.codeChangeId ? (changes.get(r.codeChangeId) ?? null) : null,
  }));
}

async function replaceItems(c: Ctx, entryId: string, list: z.infer<typeof journalEntrySchema>['items']) {
  const db = c.get('db');
  await db.delete(journalItems).where(eq(journalItems.entryId, entryId));
  if (list?.length) {
    await db.insert(journalItems).values(
      list.map((i) => ({ id: newId(), entryId, kind: i.kind, text: i.text, done: i.done ?? false, dueDate: i.dueDate ?? null })),
    );
  }
}

export const journalRoutes = new Hono<AppEnv>();

journalRoutes.get('/stats', async (c) => {
  const from = c.req.query('from');
  const to = c.req.query('to');
  if (!from || !to) return c.json({ daily: [], byCategory: [] });
  const userId = c.get('userId');
  const DB = c.env.DB;
  const [daily, byCategory] = await DB.batch([
    DB.prepare(
      'SELECT entry_date AS date, category, COUNT(*) AS n FROM journal_entries WHERE user_id = ? AND entry_date BETWEEN ? AND ? GROUP BY entry_date, category',
    ).bind(userId, from, to),
    DB.prepare(
      'SELECT category, COUNT(*) AS n FROM journal_entries WHERE user_id = ? AND entry_date BETWEEN ? AND ? GROUP BY category',
    ).bind(userId, from, to),
  ]);
  return c.json({ daily: daily.results, byCategory: byCategory.results });
});

journalRoutes.get('/summary', async (c) => {
  const userId = c.get('userId');
  const today = todayIn(c.get('tz'));
  const weekStart = startOfWeek(today, c.get('weekStart'));
  const monthStart = startOfMonth(today);
  const DB = c.env.DB;
  const [counts, days, moods, categories] = await DB.batch([
    DB.prepare(
      `SELECT COUNT(*) AS total,
              SUM(CASE WHEN entry_date >= ?2 AND entry_date <= ?4 THEN 1 ELSE 0 END) AS thisWeek,
              SUM(CASE WHEN entry_date >= ?3 AND entry_date <= ?4 THEN 1 ELSE 0 END) AS thisMonth
       FROM journal_entries WHERE user_id = ?1`,
    ).bind(userId, weekStart, monthStart, today),
    DB.prepare('SELECT DISTINCT entry_date AS date FROM journal_entries WHERE user_id = ? AND entry_date BETWEEN ? AND ?').bind(
      userId,
      addDays(today, -365),
      today,
    ),
    DB.prepare(
      'SELECT mood, COUNT(*) AS n FROM journal_entries WHERE user_id = ? AND mood IS NOT NULL AND entry_date BETWEEN ? AND ? GROUP BY mood',
    ).bind(userId, addDays(today, -29), today),
    DB.prepare('SELECT category, COUNT(*) AS n FROM journal_entries WHERE user_id = ? AND entry_date BETWEEN ? AND ? GROUP BY category').bind(
      userId,
      monthStart,
      today,
    ),
  ]);
  const n = (counts.results[0] ?? {}) as Row;
  return c.json({
    total: n.total ?? 0,
    thisWeek: n.thisWeek ?? 0,
    thisMonth: n.thisMonth ?? 0,
    streak: streakFrom((days.results as { date: string }[]).map((r) => r.date), today),
    moods30d: moods.results,
    categoriesThisMonth: categories.results,
  });
});

journalRoutes.patch(
  '/items/:iid',
  validate('json', z.object({ done: z.boolean().optional(), text: z.string().trim().min(1).max(500).optional() })),
  async (c) => {
    const db = c.get('db');
    const [found] = await db
      .select({ item: journalItems })
      .from(journalItems)
      .innerJoin(journalEntries, eq(journalEntries.id, journalItems.entryId))
      .where(and(eq(journalItems.id, c.req.param('iid')), eq(journalEntries.userId, c.get('userId'))));
    if (!found) throw notFound('Journal item');
    const data = defined(c.req.valid('json'));
    if (!Object.keys(data).length) return c.json(found.item);
    const [row] = await db.update(journalItems).set(data).where(eq(journalItems.id, found.item.id)).returning();
    return c.json(row);
  },
);

registerCrud(journalRoutes, {
  table: journalEntries,
  entityType: 'journal_entry',
  noun: 'journal entry',
  createSchema: journalEntrySchema,
  updateSchema: journalEntryUpdateSchema,
  filters: { category: journalEntries.category, entryDate: journalEntries.entryDate, mood: journalEntries.mood },
  searchColumns: [journalEntries.title, journalEntries.body, journalEntries.reflectionSummary],
  dateColumn: journalEntries.entryDate,
  sorts: { date: journalEntries.entryDate, created: journalEntries.createdAt },
  defaultSort: 'date',
  taggable: true,
  hasUpdatedAt: true,
  titleOf: (r) => r.title,
  createdSummary: (r) => `Wrote journal - ${r.title}`,
  searchBody: (r) => [r.body, r.reflectionSummary, ...(r.items ?? []).map((i: Row) => i.text)].filter(Boolean).join(' '),
  async prepare(c, data) {
    const { items: _items, ...rest } = data as { items?: Row[] } & Row;
    if (rest.codeChangeId) await getOwned(c, codeChanges, rest.codeChangeId, 'code change');
    return rest;
  },
  async afterCreate(c, row, input) {
    await replaceItems(c, row.id, (input as Row).items);
  },
  async afterUpdate(c, row, _existing, input) {
    if ((input as Row).items !== undefined) await replaceItems(c, row.id, (input as Row).items);
  },
  enrich: withJournalDetails,
});

// ---------- Weak points ----------
export const weakPointRoutes = new Hono<AppEnv>();
const IMPROVEMENT_WINDOW_MS = 30 * 86_400_000;

async function replaceWeakChildren(
  c: Ctx,
  weakPointId: string,
  input: {
    actions?: z.infer<typeof weakPointSchema>['actions'];
    milestones?: z.infer<typeof weakPointSchema>['milestones'];
    links?: z.infer<typeof weakPointSchema>['links'];
  },
) {
  const db = c.get('db');
  const userId = c.get('userId');
  const ts = now();
  if (input.actions !== undefined) {
    await db.delete(weakPointActions).where(eq(weakPointActions.weakPointId, weakPointId));
    if (input.actions.length) {
      await db.insert(weakPointActions).values(
        input.actions.map((a, i) => ({
          id: newId(),
          userId,
          weakPointId,
          title: a.title,
          dueDate: a.dueDate ?? null,
          completed: a.completed ?? false,
          sortOrder: a.sortOrder ?? i,
          createdAt: ts,
          updatedAt: ts,
        })),
      );
    }
  }
  if (input.milestones !== undefined) {
    await db.delete(weakPointMilestones).where(eq(weakPointMilestones.weakPointId, weakPointId));
    if (input.milestones.length) {
      await db.insert(weakPointMilestones).values(
        input.milestones.map((m, i) => ({
          id: newId(),
          userId,
          weakPointId,
          title: m.title,
          targetPercent: m.targetPercent,
          targetDate: m.targetDate ?? null,
          completed: m.completed ?? false,
          completedAt: m.completedAt ?? null,
          sortOrder: m.sortOrder ?? i,
          createdAt: ts,
        })),
      );
    }
  }
  if (input.links !== undefined) {
    await db.delete(weakPointLinks).where(eq(weakPointLinks.weakPointId, weakPointId));
    if (input.links.length) {
      await db.insert(weakPointLinks).values(
        input.links.map((l) => ({
          id: newId(),
          userId,
          weakPointId,
          linkType: l.linkType,
          entityId: l.entityId ?? null,
          label: l.label ?? null,
          url: l.url ?? null,
          createdAt: ts,
        })),
      );
    }
  }
}

async function withWeakDetails(c: Ctx, rows: Row[]): Promise<Row[]> {
  const improved = await withImprovement(c, rows);
  const db = c.get('db');
  const actions = new Map<string, Row[]>();
  const milestones = new Map<string, Row[]>();
  const links = new Map<string, Row[]>();
  for (const part of chunk(improved.map((r) => r.id))) {
    if (!part.length) continue;
    for (const a of await db.select().from(weakPointActions).where(inArray(weakPointActions.weakPointId, part)))
      actions.set(a.weakPointId, [...(actions.get(a.weakPointId) ?? []), a]);
    for (const m of await db.select().from(weakPointMilestones).where(inArray(weakPointMilestones.weakPointId, part)))
      milestones.set(m.weakPointId, [...(milestones.get(m.weakPointId) ?? []), m]);
    for (const l of await db.select().from(weakPointLinks).where(inArray(weakPointLinks.weakPointId, part)))
      links.set(l.weakPointId, [...(links.get(l.weakPointId) ?? []), l]);
  }
  return improved.map((r) => ({
    ...r,
    actions: (actions.get(r.id) ?? []).sort((a, b) => (a.sortOrder as number) - (b.sortOrder as number)),
    milestones: (milestones.get(r.id) ?? []).sort((a, b) => (a.sortOrder as number) - (b.sortOrder as number)),
    links: links.get(r.id) ?? [],
  }));
}

async function assertWeakLinkTargets(c: Ctx, links: z.infer<typeof weakPointSchema>['links']) {
  if (!links?.length) return;
  for (const l of links) {
    if (!l.entityId) continue;
    if (l.linkType === 'resource') await getOwned(c, resources, l.entityId, 'resource');
    else if (l.linkType === 'journal_entry') await getOwned(c, journalEntries, l.entityId, 'journal entry');
    else if (l.linkType === 'task') await getOwned(c, tasks, l.entityId, 'task');
    else if (l.linkType === 'study_topic') await getOwned(c, studyTopics, l.entityId, 'study topic');
    else if (l.linkType === 'interview') await getOwned(c, interviews, l.entityId, 'interview');
    else if (l.linkType === 'company') await getOwned(c, companies, l.entityId, 'company');
  }
}

weakPointRoutes.get('/stats', async (c) => {
  const userId = c.get('userId');
  const today = todayIn(c.get('tz'));
  const DB = c.env.DB;
  const [totals, gained] = await DB.batch([
    DB.prepare(
      `SELECT COUNT(*) AS total,
              SUM(CASE WHEN status = 'resolved' THEN 1 ELSE 0 END) AS resolved,
              SUM(CASE WHEN status IN ('in_progress','improving') THEN 1 ELSE 0 END) AS inProgress,
              SUM(CASE WHEN status != 'resolved' AND target_date IS NOT NULL AND target_date < ?2 THEN 1 ELSE 0 END) AS overdue,
              SUM(CASE WHEN next_review_date IS NOT NULL AND next_review_date <= ?2 AND status != 'resolved' THEN 1 ELSE 0 END) AS dueReview,
              ROUND(AVG(progress)) AS avgProgress,
              MAX(last_practiced_at) AS lastPracticedAt
       FROM weak_points WHERE user_id = ?1`,
    ).bind(userId, today),
    DB.prepare('SELECT COUNT(*) AS updates FROM weak_point_logs WHERE user_id = ? AND created_at >= ? AND note IS NULL').bind(
      userId,
      Date.now() - IMPROVEMENT_WINDOW_MS,
    ),
  ]);
  const t = (totals.results[0] ?? {}) as Row;
  return c.json({
    total: t.total ?? 0,
    resolved: t.resolved ?? 0,
    inProgress: t.inProgress ?? 0,
    overdue: t.overdue ?? 0,
    dueReview: t.dueReview ?? 0,
    avgProgress: t.total ? (t.avgProgress ?? 0) : null,
    lastPracticedAt: t.lastPracticedAt ?? null,
    updates30d: (gained.results[0] as Row | undefined)?.updates ?? 0,
  });
});

registerCrud(weakPointRoutes, {
  table: weakPoints,
  entityType: 'weak_point',
  noun: 'weak point',
  createSchema: weakPointSchema,
  updateSchema: weakPointUpdateSchema,
  filters: { status: weakPoints.status, category: weakPoints.category, priority: weakPoints.priority },
  searchColumns: [weakPoints.title, weakPoints.description, weakPoints.whyThisMatters, weakPoints.rootCause],
  sorts: { created: weakPoints.createdAt, progress: weakPoints.progress, target: weakPoints.targetDate, review: weakPoints.nextReviewDate },
  defaultSort: 'created',
  defaultDir: 'asc',
  taggable: true,
  hasUpdatedAt: true,
  titleOf: (r) => r.title,
  searchBody: (r) =>
    [r.description, r.actionPlan, r.whyThisMatters, r.rootCause, r.additionalNotes].filter(Boolean).join(' '),
  async prepare(c, data, existing) {
    const { actions, milestones, links, ...rest } = data as Row;
    const out = { ...rest } as Row;
    if (out.journalEntryId) await getOwned(c, journalEntries, out.journalEntryId, 'journal entry');
    if (out.resourceId) await getOwned(c, resources, out.resourceId, 'resource');
    if (out.taskId) await getOwned(c, tasks, out.taskId, 'task');
    if (out.studyTopicId) await getOwned(c, studyTopics, out.studyTopicId, 'study topic');
    if (out.targetId) await getOwned(c, targets, out.targetId, 'target');
    if (links !== undefined) await assertWeakLinkTargets(c, links);
    const progress = out.progress;
    if (progress !== undefined && progress !== null && (!existing || progress !== existing.progress)) {
      out.lastPracticedAt = Date.now();
    }
    if (out.status === 'resolved' && !out.resolvedAt && (!existing || existing.status !== 'resolved')) {
      out.resolvedAt = Date.now();
    }
    if (out.status && out.status !== 'resolved') out.resolvedAt = null;
    void actions;
    void milestones;
    return out;
  },
  async afterCreate(c, row, input) {
    const payload = input as {
      actions?: z.infer<typeof weakPointSchema>['actions'];
      milestones?: z.infer<typeof weakPointSchema>['milestones'];
      links?: z.infer<typeof weakPointSchema>['links'];
    };
    await replaceWeakChildren(c, row.id, payload);
    await logWeakPointProgress(c, row, 'Created');
  },
  async afterUpdate(c, row, existing, input) {
    const payload = input as {
      actions?: z.infer<typeof weakPointSchema>['actions'];
      milestones?: z.infer<typeof weakPointSchema>['milestones'];
      links?: z.infer<typeof weakPointSchema>['links'];
    };
    if (payload.actions !== undefined || payload.milestones !== undefined || payload.links !== undefined) {
      await replaceWeakChildren(c, row.id, payload);
    }
    if (row.progress !== existing.progress) await logWeakPointProgress(c, row, null);
  },
  enrich: withWeakDetails,
});

weakPointRoutes.get('/:id/history', async (c) => {
  const point = await getOwned(c, weakPoints, c.req.param('id'), 'weak point');
  const rows = await c
    .get('db')
    .select({ progress: weakPointLogs.progress, note: weakPointLogs.note, createdAt: weakPointLogs.createdAt })
    .from(weakPointLogs)
    .where(eq(weakPointLogs.weakPointId, point.id))
    .orderBy(asc(weakPointLogs.createdAt))
    .limit(200);
  return c.json(rows);
});

async function logWeakPointProgress(c: Ctx, row: Row, note: string | null) {
  await c
    .get('db')
    .insert(weakPointLogs)
    .values({ id: newId(), userId: c.get('userId'), weakPointId: row.id, progress: row.progress, note, createdAt: Date.now() });
}


/** Progress gained since 30 days ago: current progress minus the last logged value before the window (or the first value inside it). */
async function withImprovement(c: Ctx, rows: Row[]): Promise<Row[]> {
  const baseline = new Map<string, number>();
  const since = Date.now() - IMPROVEMENT_WINDOW_MS;
  for (const part of chunk(rows.map((r) => r.id))) {
    if (!part.length) continue;
    const placeholders = part.map(() => '?').join(',');
    const res = await c.env.DB.prepare(
      `SELECT weak_point_id AS id,
              COALESCE(
                (SELECT l2.progress FROM weak_point_logs l2 WHERE l2.weak_point_id = l.weak_point_id AND l2.created_at < ?1
                 ORDER BY l2.created_at DESC LIMIT 1),
                (SELECT l3.progress FROM weak_point_logs l3 WHERE l3.weak_point_id = l.weak_point_id
                 ORDER BY l3.created_at ASC LIMIT 1)
              ) AS base
       FROM weak_point_logs l WHERE l.user_id = ?2 AND l.weak_point_id IN (${placeholders}) GROUP BY l.weak_point_id`,
    )
      .bind(since, c.get('userId'), ...part)
      .all<{ id: string; base: number | null }>();
    for (const r of res.results) if (r.base !== null) baseline.set(r.id, r.base);
  }
  return rows.map((r) => ({ ...r, improvement30d: baseline.has(r.id) ? r.progress - baseline.get(r.id)! : null }));
}
