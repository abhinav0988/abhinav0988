import {careReportsRoutes} from './careReports';
import {habitRoutes} from './habits';
import { syncHabitReminders } from '../lib/habitReminders';
import { syncAppointmentReminders } from '../lib/appointmentReminders';
import { removeUnreferencedHealthFile } from '../lib/healthFiles';
import { syncSleepBedReminder } from '../lib/sleepReminders';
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
import {localParts} from '../lib/dates';
import { badRequest, validate } from '../lib/http';

export const selfCareRoutes = new Hono<AppEnv>();
selfCareRoutes.route('/', careReportsRoutes);
selfCareRoutes.route('/', habitRoutes);
selfCareRoutes.route('/', careWorkflowRoutes);
selfCareRoutes.route('/', careInsightsRoutes);
selfCareRoutes.route('/', careNotificationRoutes);
const moduleSchema = z.enum(CARE_MODULES);
const rangeSchema = z.object({ from: careDate, to: careDate }).refine(v => v.from <= v.to && (Date.parse(v.to) - Date.parse(v.from)) / 86400000 < 366, 'Choose a range of up to 366 days');
selfCareRoutes.get('/summary', validate('query', rangeSchema), async c => {
  const { from, to } = c.req.valid('query');
  const db = c.get('db'); const user = c.get('userId'); const t = careEntries;
  const range = and(eq(t.userId, user), eq(t.kind, 'log'), ne(t.module, 'study'), gte(t.date, from), lte(t.date, to), sql`NOT (${t.module}='reading' AND COALESCE(json_extract(${t.details},'$.readingKind'),'Session')='Annotation')`, sql`NOT (${t.module} = 'sleep' AND (COALESCE(json_extract(${t.details}, '$.includeAnalytics'),'Yes') = 'No' OR COALESCE(json_extract(${t.details}, '$.sleepKind'),'Sleep') = 'Plan'))`);
  const [daily, goals, nutrition, inventory, study, studyGoal] = await Promise.all([
    db.select({ module: t.module, date: t.date,
      total: sql<number>`COALESCE(SUM(CASE WHEN ${t.status} = 'completed' THEN ${t.amount} ELSE 0 END),0)`,
      completed: sql<number>`SUM(CASE WHEN ${t.status} = 'completed' THEN 1 ELSE 0 END)`,
      planned: sql<number>`SUM(CASE WHEN ${t.status} = 'planned' THEN 1 ELSE 0 END)`,
    }).from(t).where(range).groupBy(t.module, t.date).orderBy(t.date),
    db.select({ module: careGoals.module, target: careGoals.target }).from(careGoals).where(and(eq(careGoals.userId, user), ne(careGoals.module, 'study'))),
    db.select({ protein: sql<number>`COALESCE(SUM(json_extract(${t.details}, '$.protein')),0)`, carbs: sql<number>`COALESCE(SUM(json_extract(${t.details}, '$.carbs')),0)`, fat: sql<number>`COALESCE(SUM(json_extract(${t.details}, '$.fat')),0)`, fiber: sql<number>`COALESCE(SUM(json_extract(${t.details}, '$.fiber')),0)` }).from(t).where(and(range, eq(t.module, 'food'), eq(t.status, 'completed'))),
    db.select({ module: t.module, count: sql<number>`count(*)` }).from(t).where(and(eq(t.userId, user), eq(t.kind, 'item'), eq(t.status, 'active'), sql`NOT (${t.module}='reading' AND COALESCE(json_extract(${t.details},'$.readingKind'),'Book')='Goals')`, sql`NOT (${t.module} = 'fitness' AND COALESCE(json_extract(${t.details}, '$.fitnessKind'),'Exercise') IN ('Goal','Measurement'))`)).groupBy(t.module),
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
  if (parsed.data === 'sleep' && c.req.valid('json').target > 1440) throw badRequest('Sleep goal cannot exceed 24 hours');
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
  updateSchema: careEntrySchema.partial().extend({ version: z.number().int().nonnegative().optional() }), hasUpdatedAt: true, versionColumn: careEntries.updatedAt,
  filters: { module: careEntries.module, kind: careEntries.kind, status: careEntries.status, parentId: careEntries.parentId },
  dateColumn: careEntries.date, searchColumns: [careEntries.title, careEntries.notes],
  sorts: { date: careEntries.date, time: careEntries.time, title: careEntries.title, created: careEntries.createdAt }, defaultSort: 'date',
  titleOf: r => r.title,
  async afterCreate(c, row) { await syncHabitReminders(c,row); await syncSleepBedReminder(c,row); await syncAppointmentReminders(c,row); if (row.kind === 'item') await syncCareRoutines(c.env.DB, Date.now(), row.id); },
  async afterUpdate(c, row, existing) { await syncHabitReminders(c,row); await syncSleepBedReminder(c,row); await syncAppointmentReminders(c,row); if (row.kind === 'item') await syncCareRoutines(c.env.DB, Date.now(), row.id); if(row.module==='health'&&existing.fileKey!==row.fileKey)await removeUnreferencedHealthFile(c,existing.fileKey); },
  async afterDelete(c,row) { await syncHabitReminders(c,row); await syncAppointmentReminders(c,row); if(row.module==='health')await removeUnreferencedHealthFile(c,row.fileKey); },
  async beforeDelete(c, row) {
    if(row.module==='reading'&&row.kind==='item'){
      const active=await c.env.DB.prepare("SELECT id FROM care_entries WHERE user_id=? AND parent_id=? AND module='reading' AND (status='planned' OR json_extract(details,'$.sessionState') IN ('in_progress','paused')) LIMIT 1").bind(c.get('userId'),row.id).first();
      if(active)throw badRequest('Complete or cancel pending reading sessions before deleting this book. Saved history and notes are retained.');
    }
    if (row.module === 'skincare' && row.kind === 'item' && row.details.skincareKind !== 'Routine' && row.details.routineSteps === undefined) {
      const linked = await c.env.DB.prepare("SELECT e.id FROM care_entries e, json_each(CASE WHEN json_valid(json_extract(e.details,'$.routineSteps')) THEN json_extract(e.details,'$.routineSteps') ELSE '[]' END) s WHERE e.user_id = ? AND e.module = 'skincare' AND (e.kind = 'item' OR e.status = 'planned') AND json_extract(s.value,'$.productId') = ? LIMIT 1").bind(c.get('userId'), row.id).first();
      if (linked) throw badRequest('Remove this product from pending routines before deleting it. Completed history is retained.');
    }
    if (row.module === 'medicine' && row.kind === 'item') {
      const prefix = `medicine:${row.id}:`;
      await c.env.DB.prepare("DELETE FROM care_reminders WHERE user_id = ? AND (substr(id,1,?) = ? OR substr(id,1,?) = ?)").bind(c.get('userId'),prefix.length,prefix,('snooze:'+prefix).length,'snooze:'+prefix).run();
    }
    if (row.kind === 'item') await c.env.DB.prepare("DELETE FROM care_entries WHERE user_id = ? AND parent_id = ? AND substr(id,1,?) = ? AND status = 'planned' AND NOT (module = 'fitness' AND COALESCE(json_extract(details,'$.workoutState'),'planned') IN ('in_progress','paused'))").bind(c.get('userId'), row.id, `routine:${row.id}:`.length, `routine:${row.id}:`).run();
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
    if(existing?.module==='habits'&&existing.kind==='item'&&!full.details.habitsKind&&(full.status!==existing.status||full.repeat!==existing.repeat||String(full.details.weekdays||'')!==String(existing.details.weekdays||''))){
      const pref=await c.env.DB.prepare('SELECT timezone FROM user_preferences WHERE user_id=?').bind(c.get('userId')).first<{timezone:string}>();
      const date=localParts(Date.now(),pref?.timezone??'UTC').date;
      const history=existing.details.scheduleHistory?JSON.parse(String(existing.details.scheduleHistory)):[{from:existing.date,active:existing.status==='active',repeat:existing.repeat,weekdays:String(existing.details.weekdays||'')}];
      full.details={...full.details,scheduleHistory:JSON.stringify([...history.filter((h:{from:string})=>h.from<date),{from:date,active:full.status==='active',repeat:full.repeat,weekdays:String(full.details.weekdays||'')}])};
    }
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
  updateSchema: careReminderSchema.partial().extend({version:z.number().int().nonnegative().optional()}), hasUpdatedAt: true, versionColumn: careReminders.updatedAt,
  filters: { module: careReminders.module }, boolFilters: { enabled: careReminders.enabled },
  sorts: { time: careReminders.time, created: careReminders.createdAt }, defaultSort: 'time', defaultDir: 'asc', titleOf: r => r.title,
  prepare(_c,data,existing){
    if(existing?.id.startsWith('habit:')&&data.repeat==='once')throw badRequest('Habit reminders follow the habit schedule. Choose daily or weekly.');
    return data;
  },
  async afterUpdate(c, row) {
    if (!row.id.startsWith('snooze:')) {
      if(!row.enabled&&row.module!=='habits')await c.env.DB.prepare('UPDATE care_reminders SET enabled=0,updated_at=? WHERE user_id=? AND id=?').bind(Date.now(),c.get('userId'),`snooze:${row.id}`).run();
      else await c.env.DB.prepare('DELETE FROM care_reminders WHERE user_id = ? AND id = ?').bind(c.get('userId'),`snooze:${row.id}`).run();
    }
    if(row.id.startsWith('habit:')){
      const source=await c.env.DB.prepare("SELECT date,status,repeat,details FROM care_entries WHERE user_id=? AND id=? AND module='habits' AND kind='item'").bind(c.get('userId'),row.id.slice(6)).first<{date:string;status:string;repeat:string;details:string}>();
      if(source){
        const details=JSON.parse(source.details);
        if(source.repeat!==row.repeat||String(details.weekdays||'')!==row.weekdays){
          const pref=await c.env.DB.prepare('SELECT timezone FROM user_preferences WHERE user_id=?').bind(c.get('userId')).first<{timezone:string}>();
          const date=localParts(Date.now(),pref?.timezone??'UTC').date;
          const history=details.scheduleHistory?JSON.parse(String(details.scheduleHistory)):[{from:source.date,active:source.status==='active',repeat:source.repeat,weekdays:String(details.weekdays||'')}];
          details.scheduleHistory=JSON.stringify([...history.filter((h:{from:string})=>h.from<date),{from:date,active:source.status==='active',repeat:row.repeat,weekdays:row.weekdays}]);
        }
        details.reminderEnabled=row.enabled?'Yes':'No';details.weekdays=row.weekdays;
        // A notification's start date must not erase earlier habit history.
        await c.env.DB.prepare("UPDATE care_entries SET time=?,repeat=?,details=?,updated_at=MAX(updated_at+1,?) WHERE user_id=? AND id=? AND module='habits' AND kind='item'").bind(row.time,row.repeat,JSON.stringify(details),Date.now(),c.get('userId'),row.id.slice(6)).run();
      }
      await syncCareRoutines(c.env.DB,Date.now(),row.id.slice(6));
    }
  },
  async afterDelete(c,row){if(row.module==='habits')await c.env.DB.prepare("DELETE FROM care_entries WHERE user_id=? AND id=? AND json_extract(details,'$.habitsKind')='ReminderMetadata'").bind(c.get('userId'),`habit-reminder-metadata:${row.id}`).run();},
  async beforeDelete(c, row) {
    if(row.id.startsWith('habit:'))await c.env.DB.prepare("UPDATE care_entries SET details=json_set(details,'$.reminderEnabled','No'),updated_at=MAX(updated_at+1,?) WHERE user_id=? AND id=? AND module='habits'").bind(Date.now(),c.get('userId'),row.id.slice(6)).run();
    if (row.module === 'skincare' && row.kind === 'item' && row.details.skincareKind !== 'Routine' && row.details.routineSteps === undefined) {
      const linked = await c.env.DB.prepare("SELECT e.id FROM care_entries e, json_each(CASE WHEN json_valid(json_extract(e.details,'$.routineSteps')) THEN json_extract(e.details,'$.routineSteps') ELSE '[]' END) s WHERE e.user_id = ? AND e.module = 'skincare' AND (e.kind = 'item' OR e.status = 'planned') AND json_extract(s.value,'$.productId') = ? LIMIT 1").bind(c.get('userId'), row.id).first();
      if (linked) throw badRequest('Remove this product from pending routines before deleting it. Completed history is retained.');
    }
    if (!row.id.startsWith('snooze:')) await c.env.DB.prepare('DELETE FROM care_reminders WHERE user_id = ? AND id = ?').bind(c.get('userId'),`snooze:${row.id}`).run();
  },
});
selfCareRoutes.route('/reminders', reminders);
