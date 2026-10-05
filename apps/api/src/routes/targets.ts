import { Hono } from 'hono';
import { targetSchema, targetUpdateSchema } from '@progressstack/shared';
import { targets } from '../db/schema';
import type { AppEnv } from '../env';
import { registerCrud, type Ctx, type Row } from '../lib/crud';
import { daysBetween, paddedEpochRange, todayIn } from '../lib/dates';
import { assertOrdered } from '../lib/http';

export const targetRoutes = new Hono<AppEnv>();

const LOG_CATEGORY_FOR: Record<string, string> = {
  study: 'study',
  job_search: 'job_search',
  interview: 'interview_prep',
};

/** Live progress for auto-tracked targets, computed from logs, applications and interviews. */
async function autoValue(c: Ctx, t: Row): Promise<number | null> {
  const DB = c.env.DB;
  const userId = c.get('userId');
  if (t.type === 'hours') {
    const cat = LOG_CATEGORY_FOR[t.category];
    const row = await DB.prepare(
      `SELECT COALESCE(SUM(duration_min), 0) AS m FROM daily_logs
       WHERE user_id = ? AND log_date BETWEEN ? AND ? ${cat ? 'AND category = ?' : ''}`,
    )
      .bind(...[userId, t.startDate, t.targetDate, ...(cat ? [cat] : [])])
      .first<{ m: number }>();
    return Math.round(((row?.m ?? 0) / 60) * 10) / 10;
  }
  if (t.category === 'job_search') {
    const row = await DB.prepare(
      `SELECT COUNT(*) AS n FROM applications WHERE user_id = ? AND status != 'wishlist' AND applied_date BETWEEN ? AND ?`,
    )
      .bind(userId, t.startDate, t.targetDate)
      .first<{ n: number }>();
    return row?.n ?? 0;
  }
  if (t.category === 'interview') {
    const [from, to] = paddedEpochRange(t.startDate, t.targetDate);
    const row = await DB.prepare(
      `SELECT COUNT(*) AS n FROM interviews WHERE user_id = ? AND status != 'cancelled' AND scheduled_at BETWEEN ? AND ?`,
    )
      .bind(userId, from, to)
      .first<{ n: number }>();
    return row?.n ?? 0;
  }
  if (t.category === 'study') {
    const row = await DB.prepare(
      `SELECT COUNT(*) AS n FROM daily_logs WHERE user_id = ? AND category = 'study' AND log_date BETWEEN ? AND ?`,
    )
      .bind(userId, t.startDate, t.targetDate)
      .first<{ n: number }>();
    return row?.n ?? 0;
  }
  return null;
}

export function deriveTargetStatus(t: Row, current: number, today: string): string {
  if (t.status === 'completed' || current >= t.targetValue) return 'completed';
  if (today > t.targetDate) return 'overdue';
  const span = daysBetween(t.startDate, t.targetDate) + 1;
  const elapsed = Math.min(1, Math.max(0, (daysBetween(t.startDate, today) + 1) / span));
  return current / t.targetValue < elapsed - 0.25 ? 'behind' : 'in_progress';
}

export async function withTargetProgress(c: Ctx, rows: Row[]): Promise<Row[]> {
  const today = todayIn(c.get('tz'));
  return Promise.all(
    rows.map(async (t) => {
      const auto = t.autoTrack ? await autoValue(c, t) : null;
      const current = auto ?? t.currentValue ?? 0;
      return { ...t, currentValue: current, storedStatus: t.status, status: deriveTargetStatus(t, current, today) };
    }),
  );
}

registerCrud(targetRoutes, {
  table: targets,
  entityType: 'target',
  noun: 'target',
  createSchema: targetSchema,
  updateSchema: targetUpdateSchema,
  filters: { category: targets.category, period: targets.period, priority: targets.priority },
  searchColumns: [targets.title, targets.description],
  dateColumn: targets.targetDate,
  sorts: { deadline: targets.targetDate, title: targets.title, created: targets.createdAt, start: targets.startDate },
  defaultSort: 'deadline',
  defaultDir: 'asc',
  taggable: true,
  hasUpdatedAt: true,
  titleOf: (r) => r.title,
  createdSummary: (r) => `Set target - ${r.title}`,
  searchBody: (r) => [r.description, r.notes].filter(Boolean).join(' '),
  prepare(_c, data, existing) {
    assertOrdered({ ...existing, ...data }, 'startDate', 'targetDate', 'Target date must be on or after the start date');
    return data;
  },
  enrich: withTargetProgress,
});
