import { careInsightsRoutes } from './careInsights';
import { careNotificationRoutes } from './careNotifications';
import { careWorkflowRoutes, prepareCareWorkflow } from './careWorkflows';
import { syncCareRoutines } from '../lib/selfCareRoutines';
import { Hono } from 'hono';
import { and, eq, gte, inArray, lte, ne, sql } from 'drizzle-orm';
import { z } from 'zod';
import { CARE_MODULES, careDate, careEntrySchema, careGoalSchema, careReminderSchema } from '@progressstack/shared';
import { careEntries, careGoals, careReminders, dailyLogs, userPreferences } from '../db/schema';
import type { AppEnv } from '../env';
import { getOwned, registerCrud } from '../lib/crud';
import { badRequest, validate } from '../lib/http';

export const selfCareRoutes = new Hono<AppEnv>();
selfCareRoutes.route('/', careWorkflowRoutes);
selfCareRoutes.route('/', careInsightsRoutes);
selfCareRoutes.route('/', careNotificationRoutes);
const moduleSchema = z.enum(CARE_MODULES);
const rangeSchema = z.object({ from: careDate, to: careDate }).refine(v => v.from <= v.to && (Date.parse(v.to) - Date.parse(v.from)) / 86400000 < 366, 'Choose a range of up to 366 days');
selfCareRoutes.get('/summary', validate('query', rangeSchema), async c => {
  const { from, to } = c.req.valid('query');
  const db = c.get('db'); const user = c.get('userId'); const t = careEntries;
  const range = and(eq(t.userId, user), eq(t.kind, 'log'), ne(t.module, 'study'), gte(t.date, from), lte(t.date, to));
  const [daily, goals, nutrition, inventory, study, studyGoal] = await Promise.all([
    db.select({ module: t.module, date: t.date,
      total: sql<number>`COALESCE(SUM(CASE WHEN ${t.status} = 'completed' THEN ${t.amount} ELSE 0 END),0)`,
      completed: sql<number>`SUM(CASE WHEN ${t.status} = 'completed' THEN 1 ELSE 0 END)`,
      planned: sql<number>`SUM(CASE WHEN ${t.status} = 'planned' THEN 1 ELSE 0 END)`,
    }).from(t).where(range).groupBy(t.module, t.date).orderBy(t.date),
    db.select({ module: careGoals.module, target: careGoals.target }).from(careGoals).where(and(eq(careGoals.userId, user), ne(careGoals.module, 'study'))),
    db.select({ protein: sql<number>`COALESCE(SUM(json_extract(${t.details}, '$.protein')),0)`, carbs: sql<number>`COALESCE(SUM(json_extract(${t.details}, '$.carbs')),0)`, fat: sql<number>`COALESCE(SUM(json_extract(${t.details}, '$.fat')),0)`, fiber: sql<number>`COALESCE(SUM(json_extract(${t.details}, '$.fiber')),0)` }).from(t).where(and(range, eq(t.module, 'food'), eq(t.status, 'completed'))),
    db.select({ module: t.module, count: sql<number>`count(*)` }).from(t).where(and(eq(t.userId, user), eq(t.kind, 'item'), eq(t.status, 'active'))).groupBy(t.module),
    db.select({ date: dailyLogs.logDate, total: sql<number>`SUM(${dailyLogs.durationMin})`, completed: sql<number>`count(*)` }).from(dailyLogs).where(and(eq(dailyLogs.userId, user), eq(dailyLogs.category, 'study'), gte(dailyLogs.logDate, from), lte(dailyLogs.logDate, to))).groupBy(dailyLogs.logDate),
    db.select({ target: userPreferences.dailyStudyGoalMin }).from(userPreferences).where(eq(userPreferences.userId, user)),
  ]);
  daily.push(...study.map(row => ({ ...row, module: 'study', planned: 0 })));
  if (studyGoal[0]) goals.push({ module: 'study', target: studyGoal[0].target });
  return c.json({ from, to, days: Math.round((Date.parse(to) - Date.parse(from)) / 86400000) + 1, daily, goals, nutrition: nutrition[0], inventory });
});
selfCareRoutes.get('/water/insights', validate('query', rangeSchema), async c => {
  const { from, to } = c.req.valid('query');
  const user = c.get('userId');
  const [totals, distribution, goal] = await c.env.DB.batch([
    c.env.DB.prepare(`SELECT date, SUM(amount) AS totalMl FROM care_entries WHERE user_id = ? AND module = 'water' AND kind = 'log' AND status = 'completed' AND date BETWEEN ? AND ? GROUP BY date`).bind(user, from, to),
    c.env.DB.prepare(`SELECT CASE WHEN time < '06:00' THEN 'Night' WHEN time < '12:00' THEN 'Morning' WHEN time < '18:00' THEN 'Afternoon' ELSE 'Evening' END AS period, SUM(amount) AS totalMl FROM care_entries WHERE user_id = ? AND module = 'water' AND kind = 'log' AND status = 'completed' AND date BETWEEN ? AND ? GROUP BY period`).bind(user, from, to),
    c.env.DB.prepare("SELECT target FROM care_goals WHERE user_id = ? AND module = 'water'").bind(user),
  ]);
  const days = Math.round((Date.parse(to) - Date.parse(from)) / 86400000) + 1;
  const rows = totals.results as { date: string; totalMl: number }[];
  const totalMl = rows.reduce((sum, row) => sum + row.totalMl, 0);
  const goalMl = (goal.results[0] as { target: number } | undefined)?.target ?? 2500;
  return c.json({ from, to, days, totalMl, averageMl: totalMl / days, goalMl,
    daysAtGoal: rows.filter(row => row.totalMl >= goalMl).length,
    bestDayMl: Math.max(0, ...rows.map(row => row.totalMl)), distribution: distribution.results });
});
selfCareRoutes.put('/goals/:module', validate('json', careGoalSchema), async c => {
  const parsed = moduleSchema.safeParse(c.req.param('module'));
  if (!parsed.success) throw badRequest('Unknown tracker');
  if (parsed.data === 'study') throw badRequest('Set your study goal in existing Study preferences');
  const row = { userId: c.get('userId'), module: parsed.data, target: c.req.valid('json').target, updatedAt: Date.now() };
  await c.get('db').insert(careGoals).values(row).onConflictDoUpdate({ target: [careGoals.userId, careGoals.module], set: { target: row.target, updatedAt: row.updatedAt } });
  return c.json(row);
});
const entries = new Hono<AppEnv>();
// A cancelled occurrence is a tombstone, so the hourly routine expansion cannot recreate it.
entries.delete('/:id', async (c, next) => {
  if (!c.req.param('id').startsWith('routine:')) return next();
  const row = await getOwned(c, careEntries, c.req.param('id'), 'self-care record');
  await c.get('db').update(careEntries).set({ status: 'cancelled', updatedAt: Date.now() }).where(and(eq(careEntries.id, row.id), eq(careEntries.userId, c.get('userId'))));
  return c.json({ ok: true });
});
registerCrud(entries, {
  table: careEntries, entityType: 'self_care', noun: 'self-care record', createSchema: careEntrySchema,
  updateSchema: careEntrySchema.partial(), hasUpdatedAt: true,
  filters: { module: careEntries.module, kind: careEntries.kind, status: careEntries.status, parentId: careEntries.parentId },
  dateColumn: careEntries.date, searchColumns: [careEntries.title, careEntries.notes],
  sorts: { date: careEntries.date, time: careEntries.time, title: careEntries.title, created: careEntries.createdAt }, defaultSort: 'date',
  titleOf: r => r.title,
  async afterCreate(c, row) { if (row.kind === 'item') await syncCareRoutines(c.env.DB, Date.now(), row.id); },
  async afterUpdate(c, row) { if (row.kind === 'item') await syncCareRoutines(c.env.DB, Date.now(), row.id); },
  async beforeDelete(c, row) {
    if (row.kind === 'item') await c.env.DB.prepare("DELETE FROM care_entries WHERE user_id = ? AND parent_id = ? AND id LIKE ? AND status = 'planned'").bind(c.get('userId'), row.id, `routine:${row.id}:%`).run();
  },
  async enrich(c, rows) {
    const items = rows.filter(r => r.kind === 'item');
    if (!items.length) return rows;
    const t = careEntries;
    const stats = await c.get('db').select({ parentId: t.parentId, logs: sql<number>`count(*)`, amount: sql<number>`SUM(${t.amount})`, pages: sql<number>`COALESCE(SUM(json_extract(${t.details}, '$.pages')),0)`, lastDate: sql<string>`max(${t.date})` }).from(t).where(and(eq(t.userId, c.get('userId')), eq(t.status, 'completed'), eq(t.kind, 'log'), inArray(t.parentId, items.map(r => r.id)))).groupBy(t.parentId);
    return rows.map(r => {
      if (r.kind !== 'item') return r;
      const stat = stats.find(s => s.parentId === r.id);
      return { ...r, usage: { logs: stat?.logs ?? 0, amount: stat?.amount ?? 0, pages: stat?.pages ?? 0, lastDate: stat?.lastDate ?? null, remaining: r.module === 'medicine' && r.details.stock !== undefined ? Math.max(0, r.details.stock - (stat?.amount ?? 0)) : null } };
    });
  },
  async prepare(c, data, existing) {
    if (existing && ((data.module && data.module !== existing.module) || (data.kind && data.kind !== existing.kind))) throw badRequest('Tracker and record type cannot be changed');
    const full = careEntrySchema.parse({ ...Object.fromEntries(Object.keys(careEntrySchema.shape).map(key => [key, existing?.[key]])), ...data });
    // Status actions must also correct the prior outcome, otherwise a Taken
    // detail would silently turn Undo back into a completed dose.
    if (existing?.module === 'medicine' && existing.kind === 'log' && data.status && !data.details) {
      if (data.status === 'completed') full.details = { ...full.details, outcome: 'Taken' };
      else if (data.status === 'skipped') full.details = { ...full.details, outcome: 'Skipped' };
      else { full.details = { ...full.details }; delete full.details.outcome; }
    }
    return await prepareCareWorkflow(c, full, existing ? { details: existing.details } : undefined);
  },
});
selfCareRoutes.route('/entries', entries);
const reminders = new Hono<AppEnv>();
registerCrud(reminders, {
  table: careReminders, entityType: 'self_care_reminder', noun: 'self-care reminder', createSchema: careReminderSchema,
  updateSchema: careReminderSchema.partial(), hasUpdatedAt: true,
  filters: { module: careReminders.module }, boolFilters: { enabled: careReminders.enabled },
  sorts: { time: careReminders.time, created: careReminders.createdAt }, defaultSort: 'time', defaultDir: 'asc', titleOf: r => r.title,
});
selfCareRoutes.route('/reminders', reminders);
