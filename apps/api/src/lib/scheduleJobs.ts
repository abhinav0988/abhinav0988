import { addDays } from './dates';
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
              r.study_topic_id AS studyTopicId, r.notes, r.active, r.generated_until AS generatedUntil,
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
