import { careScheduleItems } from '../lib/careSchedule';
import { Hono } from 'hono';
import { and, desc, eq, isNull, sql } from 'drizzle-orm';
import { isValidDate, labelOf, type CalendarItem } from '@progressstack/shared';
import { activities, notifications } from '../db/schema';
import type { AppEnv } from '../env';
import { addDays, localParts, paddedEpochRange, startOfMonth, todayIn } from '../lib/dates';
import { badRequest, notFound } from '../lib/http';
import { searchIndex } from '../lib/search';

// ---------- Unified calendar ----------
export const calendarRoutes = new Hono<AppEnv>();

calendarRoutes.get('/', async (c) => {
  const userId = c.get('userId');
  const tz = c.get('tz');
  const today = todayIn(tz);
  const from = c.req.query('from') ?? startOfMonth(today);
  const to = c.req.query('to') ?? addDays(startOfMonth(today), 41);
  if (!isValidDate(from) || !isValidDate(to)) throw badRequest('from/to must be valid YYYY-MM-DD dates');
  const types = new Set((c.req.query('types') ?? '').split(',').filter(Boolean));
  const want = (t: string) => types.size === 0 || types.has(t);
  const [fromMs, toMs] = paddedEpochRange(from, to);
  const DB = c.env.DB;

  const [ints, appsApplied, appsNext, taskRows, studyRows, eventRows, targetRows, topicRows] = await DB.batch([
    DB.prepare(
      `SELECT i.id, i.round, i.scheduled_at AS startsAt, i.duration_min AS durationMin, i.status, co.name AS company
       FROM interviews i JOIN applications a ON a.id = i.application_id JOIN companies co ON co.id = a.company_id
       WHERE i.user_id = ? AND i.scheduled_at BETWEEN ? AND ?`,
    ).bind(userId, fromMs, toMs),
    DB.prepare(
      `SELECT a.id, a.applied_date AS date, a.role, co.name AS company FROM applications a
       JOIN companies co ON co.id = a.company_id
       WHERE a.user_id = ? AND a.applied_date BETWEEN ? AND ?`,
    ).bind(userId, from, to),
    DB.prepare(
      `SELECT a.id, a.next_step_date AS date, a.next_step AS nextStep, co.name AS company FROM applications a
       JOIN companies co ON co.id = a.company_id
       WHERE a.user_id = ? AND a.next_step_date BETWEEN ? AND ? AND a.status NOT IN ('rejected','withdrawn')`,
    ).bind(userId, from, to),
    DB.prepare(
      `SELECT id, title, due_date AS date, due_time AS time, duration_min AS durationMin, status, done, category FROM tasks
       WHERE user_id = ? AND due_date BETWEEN ? AND ? AND status != 'cancel'`,
    ).bind(userId, from, to),
    DB.prepare(
      `SELECT l.id, l.log_date AS date, l.start_time AS time, l.end_time AS endTime, l.description, t.name AS topic
       FROM daily_logs l LEFT JOIN study_topics t ON t.id = l.topic_id
       WHERE l.user_id = ? AND l.category = 'study' AND l.log_date BETWEEN ? AND ?`,
    ).bind(userId, from, to),
    DB.prepare(
      `SELECT id, title, type, starts_at AS startsAt, ends_at AS endsAt, description FROM calendar_events
       WHERE user_id = ? AND starts_at BETWEEN ? AND ?`,
    ).bind(userId, fromMs, toMs),
    DB.prepare(
      `SELECT id, title, target_date AS date, current_value AS currentValue, target_value AS targetValue, status FROM targets
       WHERE user_id = ? AND target_date BETWEEN ? AND ?`,
    ).bind(userId, from, to),
    DB.prepare(
      `SELECT id, name, target_date AS date, status FROM study_topics WHERE user_id = ? AND target_date BETWEEN ? AND ?`,
    ).bind(userId, from, to),
  ]);

  const items: CalendarItem[] = [];
  if (want('self_care')) for (const item of await careScheduleItems(DB, userId, from, to, tz)) items.push({
    id: item.id, source: 'self-care', sourceId: item.sourceId, type: 'self_care', title: item.title,
    subtitle: `${item.module} · ${item.state}`, date: item.date, time: item.time, startsAt: null, endsAt: null, done: item.status === 'completed',
  });
  type R = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

  if (want('interview')) {
    for (const r of ints.results as R[]) {
      const { date, time } = localParts(r.startsAt, tz);
      items.push({
        id: `interview:${r.id}`,
        source: 'interview',
        sourceId: r.id,
        type: 'interview',
        title: `Interview: ${r.company}`,
        subtitle: labelOf(r.round),
        date,
        time,
        startsAt: r.startsAt,
        endsAt: r.durationMin ? r.startsAt + r.durationMin * 60_000 : null,
        done: r.status !== 'upcoming',
      });
    }
  }
  if (want('application')) {
    for (const r of appsApplied.results as R[]) {
      items.push({
        id: `application:${r.id}`,
        source: 'application',
        sourceId: r.id,
        type: 'application',
        title: `Apply: ${r.company}`,
        subtitle: r.role,
        date: r.date,
        time: null,
        startsAt: null,
        endsAt: null,
      });
    }
  }
  if (want('follow_up')) {
    for (const r of appsNext.results as R[]) {
      items.push({
        id: `follow_up:${r.id}`,
        source: 'application',
        sourceId: r.id,
        type: 'follow_up',
        title: `Follow-up: ${r.company}`,
        subtitle: r.nextStep,
        date: r.date,
        time: null,
        startsAt: null,
        endsAt: null,
      });
    }
  }
  if (want('task')) {
    for (const r of taskRows.results as R[]) {
      items.push({
        id: `task:${r.id}`,
        source: 'task',
        sourceId: r.id,
        type: 'task',
        title: r.title,
        subtitle: r.category ? labelOf(r.category) : null,
        date: r.date,
        time: r.time,
        startsAt: null,
        endsAt: null,
        done: r.status === 'complete' || Boolean(r.done),
      });
    }
  }
  if (want('study')) {
    for (const r of studyRows.results as R[]) {
      items.push({
        id: `study:${r.id}`,
        source: 'study',
        sourceId: r.id,
        type: 'study',
        title: `Study: ${r.topic ?? r.description.slice(0, 40)}`,
        subtitle: `${r.time} - ${r.endTime}`,
        date: r.date,
        time: r.time,
        startsAt: null,
        endsAt: null,
      });
    }
  }
  for (const r of eventRows.results as R[]) {
    if (!want(r.type)) continue;
    const { date, time } = localParts(r.startsAt, tz);
    items.push({
      id: `event:${r.id}`,
      source: 'event',
      sourceId: r.id,
      type: r.type,
      title: r.title,
      subtitle: r.description,
      date,
      time,
      startsAt: r.startsAt,
      endsAt: r.endsAt,
    });
  }

  if (want('deadline')) {
    for (const r of targetRows.results as R[]) {
      items.push({
        id: `target:${r.id}`,
        source: 'target',
        sourceId: r.id,
        type: 'deadline',
        title: `Target due: ${r.title}`,
        subtitle: `${r.currentValue} / ${r.targetValue}`,
        date: r.date,
        time: null,
        startsAt: null,
        endsAt: null,
        done: r.status === 'completed' || r.currentValue >= r.targetValue,
      });
    }
    for (const r of topicRows.results as R[]) {
      items.push({
        id: `study_topic:${r.id}`,
        source: 'study_topic',
        sourceId: r.id,
        type: 'deadline',
        title: `Study deadline: ${r.name}`,
        subtitle: labelOf(r.status),
        date: r.date,
        time: null,
        startsAt: null,
        endsAt: null,
        done: r.status === 'completed',
      });
    }
  }

  const inRange = items.filter((i) => i.date >= from && i.date <= to);
  inRange.sort((a, b) => (a.date + (a.time ?? '99:99')).localeCompare(b.date + (b.time ?? '99:99')));
  return c.json({ items: inRange, from, to });
});

// ---------- Activity feed ----------
export const activityRoutes = new Hono<AppEnv>();

activityRoutes.get('/', async (c) => {
  const limit = Math.min(100, Number(c.req.query('limit')) || 20);
  const rows = await c
    .get('db')
    .select()
    .from(activities)
    .where(eq(activities.userId, c.get('userId')))
    .orderBy(desc(activities.createdAt))
    .limit(limit);
  return c.json({ items: rows });
});

// ---------- Notifications ----------
export const notificationRoutes = new Hono<AppEnv>();

notificationRoutes.get('/', async (c) => {
  const db = c.get('db');
  const userId = c.get('userId');
  const [rows, [{ unread }]] = await Promise.all([
    db.select().from(notifications).where(eq(notifications.userId, userId)).orderBy(desc(notifications.createdAt)).limit(30),
    db
      .select({ unread: sql<number>`COUNT(*)` })
      .from(notifications)
      .where(and(eq(notifications.userId, userId), isNull(notifications.readAt))),
  ]);
  return c.json({ items: rows, unread });
});

notificationRoutes.patch('/:id/read', async (c) => {
  const [row] = await c
    .get('db')
    .update(notifications)
    .set({ readAt: Date.now() })
    .where(and(eq(notifications.id, c.req.param('id')), eq(notifications.userId, c.get('userId'))))
    .returning();
  if (!row) throw notFound('Notification');
  return c.json(row);
});

notificationRoutes.post('/read-all', async (c) => {
  await c
    .get('db')
    .update(notifications)
    .set({ readAt: Date.now() })
    .where(and(eq(notifications.userId, c.get('userId')), isNull(notifications.readAt)));
  return c.json({ ok: true });
});

// ---------- Global search ----------
export const searchRoutes = new Hono<AppEnv>();

searchRoutes.get('/', async (c) => {
  const q = (c.req.query('q') ?? '').trim();
  if (q.length < 2) return c.json({ items: [] });
  return c.json({ items: await searchIndex(c.env.DB, c.get('userId'), q, 20) });
});
