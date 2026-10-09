import { addDays, zonedTimeToUtc } from './dates';
import { RECURRENCE_HORIZON, generateOccurrences, localNow, type RecurrenceRow } from './schedule';

const DEFAULT_TZ = 'Asia/Kolkata';
const REVIEW_HOUR = 21;
const PLANNING_HOUR = 19;

/** Extends every active recurring schedule so occurrences exist up to the horizon in the owner's timezone. */
export async function extendRecurrences(db: D1Database, nowMs: number) {
  const rows = await db
    .prepare(
      `SELECT r.id, r.user_id AS userId, r.title, r.category, r.priority, r.days_of_week AS daysOfWeek, r.start_time AS startTime,
              r.duration_min AS durationMin, r.start_date AS startDate, r.end_date AS endDate, r.target_id AS targetId,
              r.study_topic_id AS studyTopicId, r.notes, r.reminder_min AS reminderMin, r.active, r.generated_until AS generatedUntil,
              COALESCE(p.timezone, ?) AS tz
       FROM schedule_recurrences r LEFT JOIN user_preferences p ON p.user_id = r.user_id
       WHERE r.active = 1 LIMIT 500`,
    )
    .bind(DEFAULT_TZ)
    .all<RecurrenceRow & { tz: string }>();
  for (const r of rows.results) {
    const today = localNow(r.tz, nowMs).date;
    const until = addDays(today, RECURRENCE_HORIZON);
    if (r.generatedUntil && r.generatedUntil >= until) continue;
    if (r.endDate && r.generatedUntil && r.generatedUntil >= r.endDate) continue;
    await generateOccurrences(db, r, today, until);
  }
}

/** A reminder that was due during a missed cron tick is still sent up to this long after the start time. */
export const START_REMINDER_GRACE_MS = 10 * 60_000;

const startKey = (sqlTask: string) =>
  `'task-start:' || ${sqlTask}.id || ':' || ${sqlTask}.due_date || 'T' || ${sqlTask}.due_time || ':' || ${sqlTask}.reminder_min`;

/**
 * "Starts soon" reminders for timed tasks with `reminder_min` set. The dedupe key includes the task's current
 * date, time and offset, so reruns never duplicate a reminder and a rescheduled task gets a fresh one.
 */
export async function taskStartReminders(db: D1Database, nowMs: number) {
  const day = new Date(nowMs).toISOString().slice(0, 10);
  const rows = await db
    .prepare(
      `SELECT k.id, k.user_id AS userId, k.title, k.due_date AS dueDate, k.due_time AS dueTime, k.reminder_min AS reminderMin,
              COALESCE(p.timezone, ?) AS tz
       FROM tasks k LEFT JOIN user_preferences p ON p.user_id = k.user_id
       WHERE k.reminder_min IS NOT NULL AND k.status = 'pending' AND k.started_at IS NULL AND k.due_time IS NOT NULL
         AND k.due_date BETWEEN ? AND ? AND ${reminderOn('k.user_id')}`,
    )
    .bind(DEFAULT_TZ, addDays(day, -1), addDays(day, 2))
    .all<{ id: string; userId: string; title: string; dueDate: string; dueTime: string; reminderMin: number; tz: string }>();
  const insert = `INSERT OR IGNORE INTO notifications (id, user_id, kind, title, link, dedupe_key, created_at)
                  VALUES (lower(hex(randomblob(16))), ?, 'task_start', ?, ?, ?, ?)`;
  const stmts: D1PreparedStatement[] = [];
  for (const t of rows.results) {
    const startMs = zonedTimeToUtc(t.dueDate, t.dueTime, t.tz);
    if (nowMs < startMs - t.reminderMin * 60_000 || nowMs >= startMs + START_REMINDER_GRACE_MS) continue;
    const mins = Math.round((startMs - nowMs) / 60_000);
    const when = mins > 0 ? `in ${mins} min` : 'now';
    stmts.push(
      db
        .prepare(insert)
        .bind(t.userId, `Starts ${when} (${t.dueTime}): ${t.title}`, '/schedule', `task-start:${t.id}:${t.dueDate}T${t.dueTime}:${t.reminderMin}`, nowMs),
    );
  }
  for (let i = 0; i < stmts.length; i += 50) await db.batch(stmts.slice(i, i + 50));
}

/**
 * Removes unread start reminders that no longer match an open task at the same date, time and offset
 * (completed, cancelled, started, rescheduled, deleted or reminder switched off).
 */
export async function clearStaleStartReminders(db: D1Database, userId?: string) {
  await db
    .prepare(
      `DELETE FROM notifications
       WHERE kind = 'task_start' AND read_at IS NULL ${userId ? 'AND user_id = ?' : ''}
         AND NOT EXISTS (
           SELECT 1 FROM tasks k
           WHERE k.user_id = notifications.user_id AND k.status = 'pending' AND k.started_at IS NULL
             AND k.reminder_min IS NOT NULL AND notifications.dedupe_key = ${startKey('k')}
         )`,
    )
    .bind(...(userId ? [userId] : []))
    .run();
}

const reminderOn = (userCol: string) =>
  `COALESCE((SELECT json_extract(p.notification_settings, '$.taskReminders') FROM user_preferences p WHERE p.user_id = ${userCol}), 1) != 0`;

/**
 * In-app schedule reminders: tasks missed three or more times, an evening daily-review prompt, and a Sunday
 * planning prompt. Each is deduped per task/miss count or per local date.
 */
export async function scheduleReminders(db: D1Database, nowMs: number) {
  const insert = `INSERT OR IGNORE INTO notifications (id, user_id, kind, title, link, dedupe_key, created_at)`;
  await db
    .prepare(
      `${insert}
       SELECT lower(hex(randomblob(16))), k.user_id, 'task_repeated_miss',
              'Missed ' || k.miss_count || ' times: ' || k.title, '/schedule?tab=missed',
              'repeat-miss:' || k.id || ':' || k.miss_count, ?1
       FROM tasks k WHERE k.status = 'pending' AND k.miss_count >= 3 AND ${reminderOn('k.user_id')}`,
    )
    .bind(nowMs)
    .run();

  const users = await db
    .prepare(`SELECT u.id AS userId, COALESCE(p.timezone, ?) AS tz FROM users u LEFT JOIN user_preferences p ON p.user_id = u.id WHERE ${reminderOn('u.id')}`)
    .bind(DEFAULT_TZ)
    .all<{ userId: string; tz: string }>();
  const stmts: D1PreparedStatement[] = [];
  for (const u of users.results) {
    const now = localNow(u.tz, nowMs);
    const hour = Math.floor(now.minutes / 60);
    if (hour === REVIEW_HOUR) {
      stmts.push(
        db
          .prepare(`${insert} VALUES (lower(hex(randomblob(16))), ?, 'daily_review', ?, '/schedule?tab=review', ?, ?)`)
          .bind(u.userId, 'Time for your daily review', `review:${now.date}`, nowMs),
      );
    }
    if (hour === PLANNING_HOUR && new Date(`${now.date}T00:00:00Z`).getUTCDay() === 0) {
      stmts.push(
        db
          .prepare(`${insert} VALUES (lower(hex(randomblob(16))), ?, 'weekly_planning', ?, '/schedule?tab=missed', ?, ?)`)
          .bind(u.userId, 'Plan next week and review missed work', `planning:${now.date}`, nowMs),
      );
    }
  }
  for (let i = 0; i < stmts.length; i += 50) await db.batch(stmts.slice(i, i + 50));
}
