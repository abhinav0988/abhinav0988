import { syncCareRoutines } from './lib/selfCareRoutines';
import { selfCareReminders } from './lib/selfCareReminders';
import type { Bindings } from './env';
import { addDays } from './lib/dates';
import { rescheduleMissedTasks } from './lib/learningLoop';
import { allowsByFrequency, inQuietHours } from './lib/quietHours';
import { clearStaleStartReminders, extendRecurrences, scheduleReminders, taskStartReminders } from './lib/scheduleJobs';

/** Keys of `user_preferences.notification_settings`; a missing key means enabled. */
export const NOTIFICATION_KINDS = ['interviewReminders', 'followUpReminders', 'targetAlerts', 'taskReminders'] as const;

const enabled = (userCol: string, key: (typeof NOTIFICATION_KINDS)[number]) =>
  `COALESCE((SELECT json_extract(p.notification_settings, '$.${key}') FROM user_preferences p WHERE p.user_id = ${userCol}), 1) != 0`;

type PrefRow = {
  userId: string;
  timezone: string;
  weekStart: 'monday' | 'sunday';
  quietHoursEnabled: number;
  quietHoursStart: string;
  quietHoursEnd: string;
  notificationFrequency: string;
};

/**
 * Cron job: creates reminder notifications. `dedupe_key` + the unique index make
 * reruns idempotent, so a reminder is only ever inserted once.
 *
 * Quiet hours and digest frequency are applied per user (timezone-aware) after the
 * candidate inserts — rows for users currently in quiet hours or outside their digest
 * window are deleted in the same batch.
 */
export async function runScheduled(env: Bindings, nowMs = Date.now(), opts: { hourly?: boolean } = {}) {
  const DB = env.DB;
  await clearStaleStartReminders(DB);
  await taskStartReminders(DB, nowMs);
  if (opts.hourly !== false) {
    await hourlyJobs(DB, nowMs);
    await selfCareReminders(DB, nowMs);
    await applyDeliveryWindows(DB, nowMs);
  }
}

/** The cron fires every 5 minutes for start reminders; everything else runs on the first tick of each hour. */
export const isHourlyTick = (scheduledTime: number) => new Date(scheduledTime).getUTCMinutes() < 5;

async function hourlyJobs(DB: D1Database, nowMs: number) {
  await syncCareRoutines(DB, nowMs);
  await extendRecurrences(DB, nowMs);
  await rescheduleMissedTasks(DB, nowMs);
  await scheduleReminders(DB, nowMs);
  const today = new Date(nowMs).toISOString().slice(0, 10);
  const tomorrow = addDays(today, 1);
  const insert = `INSERT OR IGNORE INTO notifications (id, user_id, kind, title, link, dedupe_key, created_at)`;

  await DB.batch([
    DB.prepare(
      `${insert}
       SELECT lower(hex(randomblob(16))), i.user_id, 'interview_reminder',
              'Interview with ' || co.name || ' in less than 24 hours', '/interviews?id=' || i.id,
              'interview:' || i.id || ':24h', ?1
       FROM interviews i JOIN applications a ON a.id = i.application_id JOIN companies co ON co.id = a.company_id
       WHERE i.status = 'upcoming' AND i.scheduled_at BETWEEN ?1 AND ?1 + 86400000 AND ${enabled('i.user_id', 'interviewReminders')}`,
    ).bind(nowMs),
    DB.prepare(
      `${insert}
       SELECT lower(hex(randomblob(16))), a.user_id, 'follow_up',
              'Follow up with ' || co.name || COALESCE(': ' || a.next_step, ''), '/applications?id=' || a.id,
              'followup:' || a.id || ':' || a.next_step_date, ?1
       FROM applications a JOIN companies co ON co.id = a.company_id
       WHERE a.next_step_date IN (?2, ?3) AND a.status NOT IN ('rejected','withdrawn','selected')
         AND ${enabled('a.user_id', 'followUpReminders')}`,
    ).bind(nowMs, today, tomorrow),
    DB.prepare(
      `${insert}
       SELECT lower(hex(randomblob(16))), t.user_id, 'target_overdue', 'Target overdue: ' || t.title, '/targets',
              'target:' || t.id || ':overdue', ?1
       FROM targets t
       WHERE t.target_date < ?2 AND t.status != 'completed' AND t.auto_track = 0 AND t.current_value < t.target_value
         AND ${enabled('t.user_id', 'targetAlerts')}`,
    ).bind(nowMs, today),
    DB.prepare(
      `${insert}
       SELECT lower(hex(randomblob(16))), k.user_id, 'task_due', 'Task due today: ' || k.title, '/tasks',
              'task:' || k.id || ':' || k.due_date, ?1
       FROM tasks k WHERE k.due_date = ?2 AND k.status = 'pending' AND ${enabled('k.user_id', 'taskReminders')}`,
    ).bind(nowMs, today),
    DB.prepare('DELETE FROM sessions WHERE expires_at < ?').bind(nowMs),
    DB.prepare('DELETE FROM rate_limits WHERE reset_at < ?').bind(nowMs),
    DB.prepare('DELETE FROM password_reset_tokens WHERE expires_at < ? OR used_at IS NOT NULL').bind(nowMs),
    DB.prepare('DELETE FROM notifications WHERE read_at IS NOT NULL AND read_at < ?').bind(nowMs - 30 * 86_400_000),
  ]);
}

/** Drops notifications created this tick for users in quiet hours or outside their digest window. */
async function applyDeliveryWindows(DB: D1Database, nowMs: number) {
  const prefs = await DB.prepare(
    `SELECT user_id AS userId, timezone, week_start AS weekStart,
            quiet_hours_enabled AS quietHoursEnabled, quiet_hours_start AS quietHoursStart,
            quiet_hours_end AS quietHoursEnd, notification_frequency AS notificationFrequency
     FROM user_preferences`,
  ).all<PrefRow>();

  const blocked: string[] = [];
  for (const p of prefs.results ?? []) {
    const quiet =
      p.quietHoursEnabled === 1 && inQuietHours(nowMs, p.timezone || 'UTC', p.quietHoursStart || '22:00', p.quietHoursEnd || '07:00');
    const freqOk = allowsByFrequency(
      nowMs,
      p.timezone || 'UTC',
      (p.weekStart === 'sunday' ? 'sunday' : 'monday') as 'monday' | 'sunday',
      p.notificationFrequency || 'hourly',
    );
    if (quiet || !freqOk) blocked.push(p.userId);
  }
  if (blocked.length) {
    // Chunk to stay under D1 bind limits.
    for (let i = 0; i < blocked.length; i += 40) {
      const chunk = blocked.slice(i, i + 40);
      const placeholders = chunk.map(() => '?').join(',');
      await DB.prepare(`DELETE FROM notifications WHERE created_at = ? AND user_id IN (${placeholders})`)
        .bind(nowMs, ...chunk)
        .run();
    }
  }
}
