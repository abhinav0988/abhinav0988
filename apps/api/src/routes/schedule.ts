import { careScheduleItems } from '../lib/careSchedule';
import { Hono } from 'hono';
import {
  STUDY_KINDS,
  conflictCheckSchema,
  isValidDate,
  recoveryApplySchema,
  recurrenceSchema,
  recurrenceUpdateSchema,
  scheduleActionSchema,
  scheduleKindOf,
  scheduleSettingsSchema,
  type ScheduleKind,
} from '@progressstack/shared';
import { studyTopics, targets } from '../db/schema';
import type { AppEnv } from '../env';
import { logActivity } from '../lib/activity';
import { getOwned, type Ctx, type Row } from '../lib/crud';
import { addDays, daysBetween, localParts, startOfMonth, startOfWeek } from '../lib/dates';
import { badRequest, conflict, newId, notFound, validate } from '../lib/http';
import { syncTaskGoalProgress } from '../lib/learningLoop';
import {
  RECURRENCE_HORIZON,
  TASK_SELECT,
  applyReschedule,
  conflictsFor,
  deriveState,
  elapsedMin,
  generateOccurrences,
  getSettings,
  interviewDays,
  loadTasks,
  localNow,
  nameMaps,
  proposeRecovery,
  recoverableMissed,
  templateKeyFor,
  toItem,
  toMin,
  type RecurrenceRow,
  type ScheduleItem,
  type TaskRow,
} from '../lib/schedule';
import { clearStaleStartReminders } from '../lib/scheduleJobs';

export const scheduleRoutes = new Hono<AppEnv>();

const MAX_RANGE_DAYS = 92;
const tzOf = (c: Ctx) => c.get('tz') || 'Asia/Kolkata';
const isStudy = (k: ScheduleKind) => STUDY_KINDS.includes(k);
const plannedMin = (t: { durationMin: number | null }) => (t.durationMin && t.durationMin > 0 ? t.durationMin : 30);
/** Completed study time: timer minutes when tracked, otherwise the planned duration of a completed task. */
const doneMin = (t: ScheduleItem) => (t.state === 'completed' ? (t.liveMin > 0 ? t.liveMin : plannedMin(t)) : t.liveMin);

function range(c: Ctx): { from: string; to: string } {
  const from = c.req.query('from') ?? '';
  const to = c.req.query('to') ?? '';
  if (!isValidDate(from) || !isValidDate(to) || from > to) throw badRequest('from and to must be valid dates with from <= to');
  if (daysBetween(from, to) > MAX_RANGE_DAYS) throw badRequest(`Range is limited to ${MAX_RANGE_DAYS} days`);
  return { from, to };
}

async function ownedTask(c: Ctx, id: string): Promise<TaskRow> {
  const row = await c.env.DB.prepare(`${TASK_SELECT} WHERE t.id = ? AND t.user_id = ?`).bind(id, c.get('userId')).first<TaskRow>();
  if (!row) throw notFound('Task');
  return row;
}

async function itemsFor(c: Ctx, from: string, to: string) {
  const DB = c.env.DB;
  const userId = c.get('userId');
  const now = localNow(tzOf(c));
  const [rows, names] = await Promise.all([loadTasks(DB, userId, from, to), nameMaps(DB, userId)]);
  return { now, items: rows.map((t) => toItem(t, now, names)) };
}

// ---------- Items for a date range ----------
scheduleRoutes.get('/items', async (c) => {
  const { from, to } = range(c);
  const DB = c.env.DB;
  const userId = c.get('userId');
  const tz = tzOf(c);
  const { now, items } = await itemsFor(c, from, to);
  const kind = c.req.query('kind');
  const targetId = c.req.query('targetId');
  const state = c.req.query('state');
  const filtered = items.filter(
    (i) =>
      (!kind || kind.split(',').includes(i.kind)) &&
      (!targetId || i.targetId === targetId) &&
      (!state || (state === 'overdue' ? i.overdue : state.split(',').includes(i.state))),
  );

  const start = Date.parse(`${addDays(from, -1)}T00:00:00Z`);
  const end = Date.parse(`${addDays(to, 2)}T00:00:00Z`);
  const [iv, ev, overdue] = await DB.batch([
    DB.prepare(
      `SELECT i.id, i.scheduled_at AS at, i.duration_min AS durationMin, i.round, i.status, co.name AS company, a.role
       FROM interviews i JOIN applications a ON a.id = i.application_id JOIN companies co ON co.id = a.company_id
       WHERE i.user_id = ? AND i.scheduled_at BETWEEN ? AND ? AND i.status != 'cancelled'`,
    ).bind(userId, start, end),
    DB.prepare('SELECT id, title, type, starts_at AS at, ends_at AS endsAt FROM calendar_events WHERE user_id = ? AND starts_at BETWEEN ? AND ?').bind(
      userId,
      start,
      end,
    ),
    DB.prepare(`SELECT COUNT(*) AS n FROM tasks WHERE user_id = ? AND status = 'pending' AND due_date < ?`).bind(userId, now.date),
  ]);
  const local = (at: number) => localParts(at, tz);
  const interviews = (iv.results as Row[])
    .map((r) => ({ ...r, date: local(r.at).date, time: local(r.at).time }))
    .filter((r) => r.date >= from && r.date <= to);
  const events = (ev.results as Row[])
    .map((r) => ({ ...r, date: local(r.at).date, time: local(r.at).time }))
    .filter((r) => r.date >= from && r.date <= to);

  const settings = await getSettings(DB, userId);
  const busy = await interviewDays(DB, userId, tz, from, to);
  const days = [];
  for (let d = from; d <= to; d = addDays(d, 1)) {
    const key = templateKeyFor(settings, d, busy.has(d));
    days.push({ date: d, template: key, ...settings.templates[key] });
  }
  return c.json({
    today: now.date,
    nowMinutes: now.minutes,
    timezone: tz,
    items: filtered,
    interviews,
    events,
    care: await careScheduleItems(DB, userId, from, to, tz),
    days,
    overdueTotal: (overdue.results[0] as { n: number }).n,
  });
});

// ---------- Task actions ----------
scheduleRoutes.post('/tasks/:id/action', validate('json', scheduleActionSchema), async (c) => {
  const DB = c.env.DB;
  const userId = c.get('userId');
  const body = c.req.valid('json');
  const existing = await ownedTask(c, c.req.param('id'));
  const nowMs = Date.now();
  const now = localNow(tzOf(c), nowMs);
  const running = existing.startedAt ? elapsedMin(existing.startedAt, nowMs) : 0;
  const open = existing.status === 'pending';

  let sql = '';
  let args: unknown[] = [];
  let activity: string | null = null;
  switch (body.action) {
    case 'start':
    case 'resume': {
      if (!open) throw conflict('Only open tasks can be started');
      if (existing.startedAt) break;
      await DB.prepare(
        `UPDATE tasks SET actual_min = actual_min + MIN(720, MAX(0, ROUND((?1 - started_at) / 60000.0))), started_at = NULL
         WHERE user_id = ?2 AND started_at IS NOT NULL AND id != ?3`,
      )
        .bind(nowMs, userId, existing.id)
        .run();
      sql = 'UPDATE tasks SET started_at = ? WHERE id = ? AND user_id = ? AND status = ? AND started_at IS NULL';
      args = [nowMs, existing.id, userId, 'pending'];
      break;
    }
    case 'pause': {
      if (!existing.startedAt) break;
      sql = 'UPDATE tasks SET started_at = NULL, actual_min = actual_min + ? WHERE id = ? AND user_id = ? AND started_at = ?';
      args = [running, existing.id, userId, existing.startedAt];
      break;
    }
    case 'complete': {
      if (existing.status === 'complete') break;
      sql = `UPDATE tasks SET status = 'complete', done = 1, completed_at = ?, started_at = NULL, actual_min = actual_min + ?,
             skip_reason = NULL WHERE id = ? AND user_id = ? AND status = ?`;
      args = [nowMs, running, existing.id, userId, existing.status];
      activity = `Completed task - ${existing.title}`;
      break;
    }
    case 'skip':
    case 'cancel': {
      if (existing.status === 'cancel' && (body.action === 'cancel' || existing.skipReason)) break;
      sql = `UPDATE tasks SET status = 'cancel', done = 0, completed_at = NULL, started_at = NULL, actual_min = actual_min + ?,
             skip_reason = ? WHERE id = ? AND user_id = ? AND status = ?`;
      args = [running, body.action === 'skip' ? body.reason : null, existing.id, userId, existing.status];
      activity = body.action === 'skip' ? `Skipped task - ${existing.title}` : `Cancelled task - ${existing.title}`;
      break;
    }
    case 'reopen': {
      if (open) break;
      sql = `UPDATE tasks SET status = 'pending', done = 0, completed_at = NULL, skip_reason = NULL WHERE id = ? AND user_id = ? AND status = ?`;
      args = [existing.id, userId, existing.status];
      break;
    }
    case 'reschedule': {
      if (!open) throw conflict('Reopen the task before rescheduling it');
      const missed = deriveState(existing, now).state === 'missed';
      await applyReschedule(DB, userId, existing.id, body.date!, body.time ?? existing.dueTime, missed);
      activity = `Rescheduled task - ${existing.title} to ${body.date}`;
      await logActivity(c.get('db'), userId, 'rescheduled', activity, 'task', existing.id);
      activity = null;
      break;
    }
    case 'notes': {
      sql = 'UPDATE tasks SET notes = ? WHERE id = ? AND user_id = ?';
      args = [body.notes ?? null, existing.id, userId];
      break;
    }
  }
  if (sql) {
    const res = await DB.prepare(sql).bind(...args).run();
    if (!res.meta.changes && body.action !== 'notes') throw conflict('The task changed in another tab. Refresh and try again.');
  }
  const row = await ownedTask(c, existing.id);
  await clearStaleStartReminders(DB, userId);
  if (row.status !== existing.status || row.actualMin !== existing.actualMin) {
    await syncTaskGoalProgress(c, row as unknown as Row, existing as unknown as Row);
  }
  if (activity) await logActivity(c.get('db'), userId, body.action === 'complete' ? 'completed' : body.action, activity, 'task', row.id);
  const names = await nameMaps(DB, userId);
  return c.json(toItem(row, localNow(tzOf(c)), names));
});

// ---------- Conflicts ----------
scheduleRoutes.post('/check', validate('json', conflictCheckSchema), async (c) => {
  const body = c.req.valid('json');
  const DB = c.env.DB;
  const userId = c.get('userId');
  const tz = tzOf(c);
  const [settings, nearby, busy] = await Promise.all([
    getSettings(DB, userId),
    loadTasks(DB, userId, addDays(body.date, -1), addDays(body.date, 1)),
    interviewDays(DB, userId, tz, body.date, addDays(body.date, 1)),
  ]);
  return c.json(conflictsFor(settings, body.date, toMin(body.time), body.durationMin, busy, nearby, tz, body.excludeTaskId));
});

// ---------- Missed, overdue, and recovery ----------
scheduleRoutes.get('/missed', async (c) => {
  const DB = c.env.DB;
  const userId = c.get('userId');
  const tz = tzOf(c);
  const now = localNow(tz);
  const from = addDays(now.date, -60);
  const { items } = await itemsFor(c, from, now.date);
  const open = items.filter((i) => i.state === 'missed' || i.overdue);
  const recoverable = await recoverableMissed(DB, userId, now);
  const settings = await getSettings(DB, userId);
  const proposals = await proposeRecovery(DB, userId, tz, settings, recoverable, { weekendOnly: c.req.query('weekendOnly') === '1' });

  const weekAgo = Date.now() - 7 * 86_400_000;
  const [moved, skipped] = await DB.batch([
    DB.prepare(`SELECT COUNT(*) AS n FROM activities WHERE user_id = ? AND action = 'rescheduled' AND created_at >= ?`).bind(userId, weekAgo),
    DB.prepare(`SELECT COUNT(*) AS n FROM activities WHERE user_id = ? AND action = 'skip' AND created_at >= ?`).bind(userId, weekAgo),
  ]);
  const byKind: Record<string, number> = {};
  for (const i of open) if (i.state === 'missed') byKind[i.kind] = (byKind[i.kind] ?? 0) + 1;
  return c.json({
    today: now.date,
    items: open,
    proposals,
    autoRecover: settings.autoRecover,
    report: {
      rescheduledLast7: (moved.results[0] as { n: number }).n,
      skippedLast7: (skipped.results[0] as { n: number }).n,
      currentlyMissed: open.filter((i) => i.state === 'missed').length,
      overdue: open.filter((i) => i.overdue).length,
      repeated: open.filter((i) => (i.missCount ?? 0) >= 2).length,
      byKind,
    },
  });
});

scheduleRoutes.post('/recovery/apply', validate('json', recoveryApplySchema), async (c) => {
  const DB = c.env.DB;
  const userId = c.get('userId');
  const now = localNow(tzOf(c));
  const body = c.req.valid('json');
  let applied = 0;
  const skipped: string[] = [];
  for (const it of body.items) {
    const task = await DB.prepare(`${TASK_SELECT} WHERE t.id = ? AND t.user_id = ?`).bind(it.taskId, userId).first<TaskRow>();
    if (!task || task.status !== 'pending') {
      skipped.push(it.taskId);
      continue;
    }
    if (task.dueDate === it.date && task.dueTime === (it.time ?? null)) continue;
    const missed = deriveState(task, now).state === 'missed';
    const res = await applyReschedule(DB, userId, task.id, it.date, it.time ?? task.dueTime, missed);
    if (res.meta.changes) {
      applied += 1;
      await logActivity(c.get('db'), userId, 'rescheduled', `Rescheduled task - ${task.title} to ${it.date}`, 'task', task.id);
    } else skipped.push(it.taskId);
  }
  if (applied) await clearStaleStartReminders(DB, userId);
  return c.json({ applied, skipped });
});

// ---------- Recurring schedules ----------
const RECURRENCE_SELECT = `SELECT id, user_id AS userId, title, category, priority, days_of_week AS daysOfWeek, start_time AS startTime,
  duration_min AS durationMin, start_date AS startDate, end_date AS endDate, target_id AS targetId, study_topic_id AS studyTopicId,
  notes, reminder_min AS reminderMin, active, generated_until AS generatedUntil, created_at AS createdAt, updated_at AS updatedAt
  FROM schedule_recurrences`;

const recurrenceOut = (r: RecurrenceRow) => ({ ...r, active: Boolean(r.active), daysOfWeek: r.daysOfWeek.split(',').map(Number) });

async function ownedRecurrence(c: Ctx, id: string): Promise<RecurrenceRow> {
  const r = await c.env.DB.prepare(`${RECURRENCE_SELECT} WHERE id = ? AND user_id = ?`).bind(id, c.get('userId')).first<RecurrenceRow>();
  if (!r) throw notFound('Recurring schedule');
  return r;
}

async function assertLinks(c: Ctx, data: { targetId?: string | null; studyTopicId?: string | null }) {
  if (data.targetId) await getOwned(c, targets, data.targetId, 'target');
  if (data.studyTopicId) await getOwned(c, studyTopics, data.studyTopicId, 'study topic');
}

/** Removes open, never-started future occurrences so a changed or deleted schedule does not leave stale tasks. */
async function dropFutureOccurrences(c: Ctx, recurrenceId: string, from: string) {
  await c.env.DB.prepare(
    `DELETE FROM tasks WHERE recurrence_id = ? AND user_id = ? AND due_date >= ? AND status = 'pending' AND started_at IS NULL AND actual_min = 0`,
  )
    .bind(recurrenceId, c.get('userId'), from)
    .run();
}

scheduleRoutes.get('/recurrences', async (c) => {
  const rows = await c.env.DB.prepare(`${RECURRENCE_SELECT} WHERE user_id = ? ORDER BY created_at DESC LIMIT 100`).bind(c.get('userId')).all<RecurrenceRow>();
  return c.json({ items: rows.results.map(recurrenceOut) });
});

scheduleRoutes.post('/recurrences', validate('json', recurrenceSchema), async (c) => {
  const data = c.req.valid('json');
  await assertLinks(c, data);
  const id = newId();
  const ts = Date.now();
  const today = localNow(tzOf(c)).date;
  await c.env.DB.prepare(
    `INSERT INTO schedule_recurrences (id, user_id, title, category, priority, days_of_week, start_time, duration_min, start_date, end_date,
       target_id, study_topic_id, notes, reminder_min, active, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(
      id,
      c.get('userId'),
      data.title,
      data.category,
      data.priority ?? null,
      [...new Set(data.daysOfWeek)].sort().join(','),
      data.startTime,
      data.durationMin,
      data.startDate,
      data.endDate ?? null,
      data.targetId ?? null,
      data.studyTopicId ?? null,
      data.notes ?? null,
      data.reminderMin ?? null,
      data.active === false ? 0 : 1,
      ts,
      ts,
    )
    .run();
  const r = await ownedRecurrence(c, id);
  const created = await generateOccurrences(c.env.DB, r, today, addDays(today, RECURRENCE_HORIZON));
  return c.json({ ...recurrenceOut(await ownedRecurrence(c, id)), generated: created }, 201);
});

scheduleRoutes.patch('/recurrences/:id', validate('json', recurrenceUpdateSchema), async (c) => {
  const existing = await ownedRecurrence(c, c.req.param('id'));
  const data = c.req.valid('json');
  await assertLinks(c, data);
  const merged = { ...existing, ...Object.fromEntries(Object.entries(data).filter(([, v]) => v !== undefined)) } as Row;
  if (merged.endDate && merged.endDate < merged.startDate) throw badRequest('End date must be on or after the start date');
  const today = localNow(tzOf(c)).date;
  await dropFutureOccurrences(c, existing.id, today);
  await c.env.DB.prepare(
    `UPDATE schedule_recurrences SET title = ?, category = ?, priority = ?, days_of_week = ?, start_time = ?, duration_min = ?,
       start_date = ?, end_date = ?, target_id = ?, study_topic_id = ?, notes = ?, reminder_min = ?, active = ?, generated_until = ?, updated_at = ?
     WHERE id = ? AND user_id = ?`,
  )
    .bind(
      merged.title,
      merged.category,
      merged.priority ?? null,
      Array.isArray(merged.daysOfWeek) ? [...new Set(merged.daysOfWeek as number[])].sort().join(',') : merged.daysOfWeek,
      merged.startTime,
      merged.durationMin,
      merged.startDate,
      merged.endDate ?? null,
      merged.targetId ?? null,
      merged.studyTopicId ?? null,
      merged.notes ?? null,
      merged.reminderMin ?? null,
      merged.active === false || merged.active === 0 ? 0 : 1,
      addDays(today, -1),
      Date.now(),
      existing.id,
      c.get('userId'),
    )
    .run();
  const r = await ownedRecurrence(c, existing.id);
  const created = await generateOccurrences(c.env.DB, r, today, addDays(today, RECURRENCE_HORIZON));
  return c.json({ ...recurrenceOut(await ownedRecurrence(c, existing.id)), generated: created });
});

scheduleRoutes.delete('/recurrences/:id', async (c) => {
  const r = await ownedRecurrence(c, c.req.param('id'));
  if (c.req.query('removeFuture') === '1') await dropFutureOccurrences(c, r.id, localNow(tzOf(c)).date);
  await c.env.DB.prepare('DELETE FROM schedule_recurrences WHERE id = ? AND user_id = ?').bind(r.id, c.get('userId')).run();
  return c.json({ ok: true });
});

// ---------- Routine templates ----------
scheduleRoutes.get('/settings', async (c) => c.json(await getSettings(c.env.DB, c.get('userId'))));

scheduleRoutes.put('/settings', validate('json', scheduleSettingsSchema), async (c) => {
  const s = c.req.valid('json');
  await c.env.DB.prepare(
    `INSERT INTO schedule_settings (user_id, auto_recover, templates, day_map, overrides, updated_at) VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET auto_recover = excluded.auto_recover, templates = excluded.templates,
       day_map = excluded.day_map, overrides = excluded.overrides, updated_at = excluded.updated_at`,
  )
    .bind(c.get('userId'), s.autoRecover ? 1 : 0, JSON.stringify(s.templates), JSON.stringify(s.dayMap), JSON.stringify(s.overrides), Date.now())
    .run();
  return c.json(await getSettings(c.env.DB, c.get('userId')));
});

// ---------- Study plan progress ----------
type DayRollup = { date: string; total: number; completed: number; missed: number; open: number; status: 'completed' | 'partial' | 'missed' | 'upcoming' | 'today' | 'skipped' };

function rollupDays(items: ScheduleItem[], today: string): DayRollup[] {
  const map = new Map<string, ScheduleItem[]>();
  for (const i of items) if (i.dueDate) map.set(i.dueDate, [...(map.get(i.dueDate) ?? []), i]);
  return [...map.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, list]) => {
      const active = list.filter((i) => i.state !== 'cancelled' && i.state !== 'skipped');
      const completed = active.filter((i) => i.state === 'completed').length;
      const missed = active.filter((i) => i.state === 'missed').length;
      const open = active.length - completed;
      let status: DayRollup['status'];
      if (!active.length) status = 'skipped';
      else if (completed === active.length) status = 'completed';
      else if (date > today) status = 'upcoming';
      else if (date === today) status = 'today';
      else if (completed > 0) status = 'partial';
      else status = 'missed';
      return { date, total: active.length, completed, missed, open, status };
    });
}

function planSummary(items: ScheduleItem[], today: string, startDate: string | null, endDate: string | null) {
  const active = items.filter((i) => i.state !== 'cancelled' && i.state !== 'skipped');
  const days = rollupDays(items, today);
  const totalDays = startDate && endDate ? daysBetween(startDate, endDate) + 1 : days.length;
  const dayIndex = startDate ? Math.min(Math.max(daysBetween(startDate, today) + 1, 0), totalDays) : null;
  const upcoming = active.filter((i) => i.state !== 'completed' && i.dueDate && i.dueDate >= today).sort((a, b) =>
    `${a.dueDate}${a.dueTime ?? '99'}`.localeCompare(`${b.dueDate}${b.dueTime ?? '99'}`),
  );
  const todays = upcoming.filter((i) => i.dueDate === today);
  return {
    totalTasks: active.length,
    completed: active.filter((i) => i.state === 'completed').length,
    inProgress: active.filter((i) => i.state === 'in_progress' || i.state === 'paused').length,
    pending: active.filter((i) => i.state === 'pending').length,
    missed: active.filter((i) => i.state === 'missed').length,
    skipped: items.filter((i) => i.state === 'skipped').length,
    revisionSessions: active.filter((i) => i.kind === 'revision').length,
    plannedMin: active.reduce((s, i) => s + plannedMin(i), 0),
    actualMin: active.reduce((s, i) => s + i.liveMin, 0),
    completionPct: active.length ? Math.round((active.filter((i) => i.state === 'completed').length / active.length) * 100) : 0,
    totalDays,
    dayIndex,
    daysRemaining: endDate ? Math.max(0, daysBetween(today, endDate)) : null,
    completedDays: days.filter((d) => d.status === 'completed').length,
    partialDays: days.filter((d) => d.status === 'partial').length,
    missedDays: days.filter((d) => d.status === 'missed').length,
    upcomingDays: days.filter((d) => d.status === 'upcoming' || d.status === 'today').length,
    current: todays[0] ? { id: todays[0].id, title: todays[0].title, date: todays[0].dueDate } : null,
    next: (todays[1] ?? upcoming.find((i) => i.dueDate! > today))
      ? (({ id, title, dueDate }) => ({ id, title, date: dueDate }))(todays[1] ?? upcoming.find((i) => i.dueDate! > today)!)
      : null,
  };
}

async function linkedItems(c: Ctx) {
  const DB = c.env.DB;
  const userId = c.get('userId');
  const now = localNow(tzOf(c));
  const [rows, names] = await Promise.all([
    DB.prepare(`${TASK_SELECT} WHERE t.user_id = ? AND (t.target_id IS NOT NULL OR t.study_topic_id IS NOT NULL)`).bind(userId).all<TaskRow>(),
    nameMaps(DB, userId),
  ]);
  return { now, items: rows.results.map((t) => toItem(t, now, names)) };
}

scheduleRoutes.get('/plans', async (c) => {
  const DB = c.env.DB;
  const userId = c.get('userId');
  const { now, items } = await linkedItems(c);
  const [goalRows, topicRows, milestoneRows, logRows] = await DB.batch([
    DB.prepare(
      `SELECT id, title, category, type, target_value AS targetValue, current_value AS currentValue, start_date AS startDate,
              target_date AS targetDate, status, auto_track AS autoTrack FROM targets WHERE user_id = ? ORDER BY target_date`,
    ).bind(userId),
    DB.prepare(
      `SELECT id, name, category, status, start_date AS startDate, target_date AS targetDate, estimated_hours AS estimatedHours
       FROM study_topics WHERE user_id = ? ORDER BY COALESCE(start_date, '9999')`,
    ).bind(userId),
    DB.prepare(
      `SELECT m.topic_id AS topicId, COUNT(*) AS total, SUM(m.done) AS done FROM study_milestones m
       JOIN study_topics s ON s.id = m.topic_id WHERE s.user_id = ? GROUP BY m.topic_id`,
    ).bind(userId),
    DB.prepare(`SELECT topic_id AS topicId, COALESCE(SUM(duration_min), 0) AS minutes FROM daily_logs WHERE user_id = ? AND topic_id IS NOT NULL GROUP BY topic_id`).bind(
      userId,
    ),
  ]);
  const milestones = new Map((milestoneRows.results as Row[]).map((r) => [r.topicId as string, r]));
  const logged = new Map((logRows.results as Row[]).map((r) => [r.topicId as string, Number(r.minutes)]));
  const goals = (goalRows.results as Row[]).map((g) => ({
    ...g,
    autoTrack: Boolean(g.autoTrack),
    ...planSummary(
      items.filter((i) => i.targetId === g.id),
      now.date,
      g.startDate,
      g.targetDate,
    ),
  }));
  const topics = (topicRows.results as Row[]).map((t) => ({
    ...t,
    milestonesTotal: Number(milestones.get(t.id)?.total ?? 0),
    milestonesDone: Number(milestones.get(t.id)?.done ?? 0),
    loggedMin: logged.get(t.id) ?? 0,
    ...planSummary(
      items.filter((i) => i.studyTopicId === t.id),
      now.date,
      t.startDate ?? null,
      t.targetDate ?? null,
    ),
  }));
  return c.json({ today: now.date, goals, topics });
});

scheduleRoutes.get('/plans/:type/:id/days', async (c) => {
  const type = c.req.param('type');
  if (type !== 'target' && type !== 'topic') throw notFound('Plan');
  const id = c.req.param('id');
  if (type === 'target') await getOwned(c, targets, id, 'target');
  else await getOwned(c, studyTopics, id, 'study topic');
  const { now, items } = await linkedItems(c);
  const mine = items.filter((i) => (type === 'target' ? i.targetId === id : i.studyTopicId === id));
  const days = rollupDays(mine, now.date).map((d) => ({
    ...d,
    tasks: mine
      .filter((i) => i.dueDate === d.date)
      .map((i) => ({ id: i.id, title: i.title, state: i.state, kind: i.kind, dueTime: i.dueTime, liveMin: i.liveMin })),
  }));
  return c.json({ today: now.date, days });
});

/** Links unlinked tasks inside the topic's date range whose kind matches the topic (DSA topics take DSA tasks). */
scheduleRoutes.post('/plans/topics/:id/link-range', async (c) => {
  const topic = await getOwned(c, studyTopics, c.req.param('id'), 'study topic');
  if (!topic.startDate || !topic.targetDate) throw badRequest('Set a start and target date on the topic first');
  const DB = c.env.DB;
  const userId = c.get('userId');
  const rows = await DB.prepare(`${TASK_SELECT} WHERE t.user_id = ? AND t.study_topic_id IS NULL AND t.due_date BETWEEN ? AND ?`)
    .bind(userId, topic.startDate, topic.targetDate)
    .all<TaskRow>();
  const wanted: ScheduleKind[] =
    topic.category === 'dsa' ? ['dsa'] : topic.category === 'system_design' ? ['system_design', 'study', 'project'] : ['study', 'project', 'system_design'];
  const ids = rows.results.filter((t) => wanted.includes(scheduleKindOf(t.title, t.category))).map((t) => t.id);
  for (let i = 0; i < ids.length; i += 50) {
    const part = ids.slice(i, i + 50);
    await DB.prepare(`UPDATE tasks SET study_topic_id = ? WHERE user_id = ? AND study_topic_id IS NULL AND id IN (${part.map(() => '?').join(',')})`)
      .bind(topic.id, userId, ...part)
      .run();
  }
  return c.json({ linked: ids.length });
});

// ---------- Weak points, communication, interview ----------
scheduleRoutes.get('/insights', async (c) => {
  const DB = c.env.DB;
  const userId = c.get('userId');
  const now = localNow(tzOf(c));
  const weekStart = startOfWeek(now.date, c.get('weekStart'));
  const { items } = await itemsFor(c, addDays(now.date, -28), addDays(now.date, 14));
  const [wp, attempts, comm, upcoming] = await DB.batch([
    DB.prepare(
      `SELECT id, title, status, priority, progress, next_review_date AS nextReviewDate, category FROM weak_points WHERE user_id = ?`,
    ).bind(userId),
    DB.prepare(
      `SELECT a.id, a.kind, a.question, a.concept, a.score, a.category, a.weak_point_id AS weakPointId, a.created_at AS createdAt,
              w.status AS weakStatus
       FROM assessment_attempts a LEFT JOIN weak_points w ON w.id = a.weak_point_id
       WHERE a.user_id = ? ORDER BY a.created_at DESC LIMIT 200`,
    ).bind(userId),
    DB.prepare(
      `SELECT COALESCE(SUM(CASE WHEN done = 1 THEN COALESCE(duration_min, 0) ELSE 0 END), 0) AS minutes, SUM(done) AS practiced, COUNT(*) AS total
       FROM communication_entries WHERE user_id = ? AND entry_date BETWEEN ? AND ?`,
    ).bind(userId, weekStart, now.date),
    DB.prepare(
      `SELECT i.id, i.scheduled_at AS at, i.round, co.name AS company, a.role FROM interviews i
       JOIN applications a ON a.id = i.application_id JOIN companies co ON co.id = a.company_id
       WHERE i.user_id = ? AND i.status = 'upcoming' AND i.scheduled_at >= ? ORDER BY i.scheduled_at LIMIT 5`,
    ).bind(userId, Date.now()),
  ]);
  const points = wp.results as Row[];
  const all = attempts.results as Row[];
  const rank: Record<string, number> = { high: 0, medium: 1, low: 2 };
  const open = points.filter((p) => p.status !== 'resolved');
  const dueReviews = open.filter((p) => p.nextReviewDate && p.nextReviewDate <= addDays(now.date, 7));
  const top =
    [...open].sort(
      (a, b) =>
        (rank[a.priority] ?? 3) - (rank[b.priority] ?? 3) || String(a.nextReviewDate ?? '9999').localeCompare(String(b.nextReviewDate ?? '9999')),
    )[0] ?? null;
  const improvement = new Map<string, { first: number; last: number; n: number }>();
  for (const a of [...all].reverse()) {
    if (!a.weakPointId) continue;
    const cur = improvement.get(a.weakPointId);
    improvement.set(a.weakPointId, cur ? { ...cur, last: a.score, n: cur.n + 1 } : { first: a.score, last: a.score, n: 1 });
  }
  const futureItems = items.filter((i) => i.dueDate && i.dueDate >= now.date && (i.state === 'pending' || i.state === 'paused' || i.state === 'in_progress'));
  const weekItems = items.filter((i) => i.dueDate && i.dueDate >= weekStart && i.dueDate <= now.date);

  const commItems = weekItems.filter((i) => i.kind === 'communication');
  const commAttempts = all.filter((a) => a.kind === 'communication');
  const interviewAttempts = all.filter((a) => a.kind === 'interview');
  const recent30 = interviewAttempts.filter((a) => a.createdAt >= Date.now() - 30 * 86_400_000);
  const weekly = (list: Row[]) => {
    const out: { week: string; avg: number; n: number }[] = [];
    for (let w = 3; w >= 0; w--) {
      const start = addDays(weekStart, -7 * w);
      const end = addDays(start, 6);
      const inWeek = list.filter((a) => {
        const d = localParts(a.createdAt, tzOf(c)).date;
        return d >= start && d <= end;
      });
      out.push({ week: start, n: inWeek.length, avg: inWeek.length ? Math.round(inWeek.reduce((s, a) => s + a.score, 0) / inWeek.length) : 0 });
    }
    return out;
  };
  const mocks = items.filter((i) => i.kind === 'interview');

  return c.json({
    today: now.date,
    weakPoints: {
      total: points.length,
      active: points.filter((p) => p.status === 'not_started' || p.status === 'in_progress').length,
      improving: points.filter((p) => p.status === 'improving').length,
      resolved: points.filter((p) => p.status === 'resolved').length,
      pendingReassessments: dueReviews.length,
      upcomingRevisions: futureItems
        .filter((i) => i.kind === 'revision')
        .slice(0, 5)
        .map((i) => ({ id: i.id, title: i.title, date: i.dueDate, time: i.dueTime })),
      reviseNext: top ? { id: top.id, title: top.title, priority: top.priority, nextReviewDate: top.nextReviewDate, status: top.status } : null,
      improvement: points
        .filter((p) => (improvement.get(p.id)?.n ?? 0) >= 2)
        .map((p) => ({ id: p.id, title: p.title, ...improvement.get(p.id)! })),
    },
    communication: {
      planned: commItems.length,
      completed: commItems.filter((i) => i.state === 'completed').length,
      missed: commItems.filter((i) => i.state === 'missed').length,
      taskMinutes: commItems.reduce((s, i) => s + (i.state === 'completed' || i.liveMin > 0 ? doneMin(i) : 0), 0),
      entryMinutes: Number((comm.results[0] as Row)?.minutes ?? 0),
      entriesPracticed: Number((comm.results[0] as Row)?.practiced ?? 0),
      recentAssessments: commAttempts.slice(0, 5).map((a) => ({ id: a.id, concept: a.concept, score: a.score, createdAt: a.createdAt })),
      trend: commAttempts.length ? weekly(commAttempts) : null,
      next: futureItems.find((i) => i.kind === 'communication') ?? null,
    },
    interview: {
      upcomingInterviews: (upcoming.results as Row[]).map((r) => ({ ...r, date: localParts(r.at, tzOf(c)).date, time: localParts(r.at, tzOf(c)).time })),
      nextMock: futureItems.find((i) => i.kind === 'interview') ?? null,
      completedMocks30: mocks.filter((i) => i.state === 'completed').length,
      pendingMocks: mocks.filter((i) => i.state === 'pending' || i.state === 'missed').length,
      needsRevision: interviewAttempts
        .filter((a) => a.score < 70 && a.weakStatus !== 'resolved')
        .slice(0, 8)
        .map((a) => ({ id: a.id, question: a.question, concept: a.concept, score: a.score, weakPointId: a.weakPointId })),
      readiness:
        recent30.length >= 3
          ? {
              avgScore: Math.round(recent30.reduce((s, a) => s + a.score, 0) / recent30.length),
              attempts: recent30.length,
              passRate: Math.round((recent30.filter((a) => a.score >= 70).length / recent30.length) * 100),
            }
          : null,
      trend: interviewAttempts.length ? weekly(interviewAttempts) : null,
    },
  });
});

// ---------- Weekly / monthly report ----------
scheduleRoutes.get('/report', async (c) => {
  const period = c.req.query('period') === 'month' ? 'month' : 'week';
  const anchor = c.req.query('date') && isValidDate(c.req.query('date')!) ? c.req.query('date')! : localNow(tzOf(c)).date;
  const from = period === 'week' ? startOfWeek(anchor, c.get('weekStart')) : startOfMonth(anchor);
  const to = period === 'week' ? addDays(from, 6) : addDays(startOfMonth(addDays(from, 32)), -1);
  const DB = c.env.DB;
  const userId = c.get('userId');
  const { now, items } = await itemsFor(c, from, to);
  const startMs = Date.parse(`${addDays(from, -1)}T00:00:00Z`);
  const endMs = Date.parse(`${addDays(to, 2)}T00:00:00Z`);
  const [attempts, comm, goals] = await DB.batch([
    DB.prepare('SELECT kind, score, created_at AS createdAt FROM assessment_attempts WHERE user_id = ? AND created_at BETWEEN ? AND ?').bind(userId, startMs, endMs),
    DB.prepare(
      `SELECT entry_date AS date, COALESCE(SUM(CASE WHEN done = 1 THEN COALESCE(duration_min, 0) ELSE 0 END), 0) AS minutes
       FROM communication_entries WHERE user_id = ? AND entry_date BETWEEN ? AND ? GROUP BY entry_date`,
    ).bind(userId, from, to),
    DB.prepare('SELECT id, title, type, current_value AS currentValue, target_value AS targetValue FROM targets WHERE user_id = ? AND auto_track = 0').bind(userId),
  ]);
  const scored = (attempts.results as Row[]).filter((a) => {
    const d = localParts(a.createdAt, tzOf(c)).date;
    return d >= from && d <= to;
  });
  const commByDate = new Map((comm.results as Row[]).map((r) => [r.date as string, Number(r.minutes)]));
  const active = items.filter((i) => i.state !== 'cancelled');
  const past = active.filter((i) => i.dueDate! <= now.date);
  type Daily = {
    date: string;
    scheduled: number;
    completed: number;
    missed: number;
    plannedStudyMin: number;
    actualStudyMin: number;
    completedStudyMin: number;
    englishMin: number;
  };
  const daily: Daily[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) {
    const day = active.filter((i) => i.dueDate === d);
    const study = day.filter((i) => isStudy(i.kind));
    daily.push({
      date: d,
      scheduled: day.length,
      completed: day.filter((i) => i.state === 'completed').length,
      missed: day.filter((i) => i.state === 'missed').length,
      plannedStudyMin: study.reduce((s, i) => s + plannedMin(i), 0),
      actualStudyMin: study.reduce((s, i) => s + i.liveMin, 0),
      completedStudyMin: study.filter((i) => i.state === 'completed').reduce((s, i) => s + doneMin(i), 0),
      englishMin: day.filter((i) => i.kind === 'communication').reduce((s, i) => s + (i.state === 'completed' ? doneMin(i) : i.liveMin), 0) + (commByDate.get(d) ?? 0),
    });
  }
  const byKind: Record<string, { scheduled: number; completed: number; missed: number }> = {};
  for (const i of active) {
    const k = (byKind[i.kind] ??= { scheduled: 0, completed: 0, missed: 0 });
    k.scheduled += 1;
    if (i.state === 'completed') k.completed += 1;
    if (i.state === 'missed') k.missed += 1;
  }
  const sum = (key: Exclude<keyof Daily, 'date'>) => daily.reduce((s, d) => s + d[key], 0);
  const completed = active.filter((i) => i.state === 'completed').length;
  const studyDays = daily.filter((d) => d.completedStudyMin > 0 || d.actualStudyMin > 0).length;
  const elapsed = Math.max(0, Math.min(daysBetween(from, now.date) + 1, daysBetween(from, to) + 1));
  const interviewScores = scored.filter((a) => a.kind === 'interview');
  const topicsCovered = new Set(active.filter((i) => i.state === 'completed' && i.topicName).map((i) => i.topicName)).size;
  return c.json({
    period,
    from,
    to,
    today: now.date,
    scheduled: active.length,
    completed,
    missed: active.filter((i) => i.state === 'missed').length,
    skipped: items.filter((i) => i.state === 'skipped').length,
    completionRate: past.length ? Math.round((past.filter((i) => i.state === 'completed').length / past.length) * 100) : null,
    plannedStudyMin: sum('plannedStudyMin'),
    actualStudyMin: sum('actualStudyMin'),
    completedStudyMin: sum('completedStudyMin'),
    dsaCompleted: active.filter((i) => i.kind === 'dsa' && i.state === 'completed').length,
    dsaScheduled: active.filter((i) => i.kind === 'dsa').length,
    mocksCompleted: active.filter((i) => i.kind === 'interview' && i.state === 'completed').length,
    englishMin: sum('englishMin'),
    assessments: scored.length,
    interviewAvg: interviewScores.length ? Math.round(interviewScores.reduce((s, a) => s + a.score, 0) / interviewScores.length) : null,
    studyConsistency: elapsed ? { activeDays: studyDays, elapsedDays: elapsed, pct: Math.round((studyDays / elapsed) * 100) } : null,
    topicsCovered,
    byKind,
    attention: Object.entries(byKind)
      .filter(([, v]) => v.missed >= 2 || (v.scheduled >= 3 && v.completed / v.scheduled < 0.5))
      .map(([kind, v]) => ({ kind, ...v })),
    daily,
    goals: (goals.results as Row[]).map((g) => ({ ...g, pct: g.targetValue ? Math.min(100, Math.round((g.currentValue / g.targetValue) * 100)) : 0 })),
  });
});

// ---------- Daily review ----------
export const reviewTitle = (date: string) => `Daily review — ${date}`;

scheduleRoutes.get('/review', async (c) => {
  const now = localNow(tzOf(c));
  const date = c.req.query('date') && isValidDate(c.req.query('date')!) ? c.req.query('date')! : now.date;
  const { items } = await itemsFor(c, date, addDays(date, 1));
  const today = items.filter((i) => i.dueDate === date);
  const tomorrow = items.filter((i) => i.dueDate === addDays(date, 1) && i.state !== 'cancelled' && i.state !== 'skipped');
  const entry = await c.env.DB.prepare('SELECT id FROM journal_entries WHERE user_id = ? AND entry_date = ? AND title = ? LIMIT 1')
    .bind(c.get('userId'), date, reviewTitle(date))
    .first<{ id: string }>();
  const pick = (i: ScheduleItem) => ({ id: i.id, title: i.title, kind: i.kind, state: i.state, liveMin: i.liveMin, skipReason: i.skipReason });
  const rank: Record<string, number> = { high: 0, medium: 1, low: 2 };
  return c.json({
    date,
    title: reviewTitle(date),
    entryId: entry?.id ?? null,
    completed: today.filter((i) => i.state === 'completed').map(pick),
    pending: today.filter((i) => ['pending', 'in_progress', 'paused'].includes(i.state)).map(pick),
    missed: today.filter((i) => i.state === 'missed').map(pick),
    skipped: today.filter((i) => i.state === 'skipped').map(pick),
    studyMin: today.filter((i) => isStudy(i.kind)).reduce((s, i) => s + i.liveMin, 0),
    tomorrowPriorities: [...tomorrow]
      .sort((a, b) => (rank[a.priority ?? ''] ?? 3) - (rank[b.priority ?? ''] ?? 3) || String(a.dueTime ?? '99').localeCompare(String(b.dueTime ?? '99')))
      .slice(0, 3)
      .map(pick),
  });
});
