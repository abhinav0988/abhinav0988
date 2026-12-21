import { Hono } from 'hono';
import { and, asc, eq, inArray, sql } from 'drizzle-orm';
import { milestoneSchema, milestoneUpdateSchema, studyTopicSchema, studyTopicUpdateSchema } from '@progressstack/shared';
import { dailyLogs, studyMilestones, studyTopics } from '../db/schema';
import type { AppEnv } from '../env';
import { getOwned, registerCrud, type Ctx, type Row } from '../lib/crud';
import { addDays, startOfMonth, startOfWeek, todayIn } from '../lib/dates';
import { streakFrom } from '../lib/streak';
import { assertOrdered, chunk, defined, newId, notFound, validate } from '../lib/http';

export const studyTopicRoutes = new Hono<AppEnv>();

export async function withStudyProgress(c: Ctx, rows: Row[], includeMilestones = false): Promise<Row[]> {
  const db = c.get('db');
  const ids = rows.map((r) => r.id);
  const minutes = new Map<string, number>();
  const milestoneMap = new Map<string, Row[]>();
  for (const part of chunk(ids)) {
    if (!part.length) continue;
    const sums = await db
      .select({ topicId: dailyLogs.topicId, total: sql<number>`SUM(${dailyLogs.durationMin})` })
      .from(dailyLogs)
      .where(inArray(dailyLogs.topicId, part))
      .groupBy(dailyLogs.topicId);
    for (const s of sums) if (s.topicId) minutes.set(s.topicId, Number(s.total) || 0);
    if (includeMilestones) {
      const ms = await db
        .select()
        .from(studyMilestones)
        .where(inArray(studyMilestones.topicId, part))
        .orderBy(asc(studyMilestones.sort), asc(studyMilestones.title));
      for (const m of ms) milestoneMap.set(m.topicId, [...(milestoneMap.get(m.topicId) ?? []), m]);
    }
  }
  return rows.map((r) => ({
    ...r,
    completedMinutes: minutes.get(r.id) ?? 0,
    ...(includeMilestones ? { milestones: milestoneMap.get(r.id) ?? [] } : {}),
  }));
}

async function ownedMilestone(c: Ctx, id: string) {
  const [row] = await c
    .get('db')
    .select({ milestone: studyMilestones })
    .from(studyMilestones)
    .innerJoin(studyTopics, eq(studyTopics.id, studyMilestones.topicId))
    .where(and(eq(studyMilestones.id, id), eq(studyTopics.userId, c.get('userId'))));
  if (!row) throw notFound('Milestone');
  return row.milestone;
}

studyTopicRoutes.get('/stats', async (c) => {
  const userId = c.get('userId');
  const days = Math.min(365, Math.max(7, Number(c.req.query('days')) || 30));
  const today = todayIn(c.get('tz'));
  const from = addDays(today, -(days - 1));
  const DB = c.env.DB;
  const [daily, byTopic, totals] = await DB.batch([
    DB.prepare(
      `SELECT log_date AS date, SUM(duration_min) AS minutes FROM daily_logs
       WHERE user_id = ? AND category = 'study' AND log_date BETWEEN ? AND ? GROUP BY log_date ORDER BY log_date`,
    ).bind(userId, from, today),
    DB.prepare(
      `SELECT COALESCE(t.name, 'Other') AS name, SUM(l.duration_min) AS minutes FROM daily_logs l
       LEFT JOIN study_topics t ON t.id = l.topic_id
       WHERE l.user_id = ? AND l.category = 'study' AND l.log_date BETWEEN ? AND ?
       GROUP BY COALESCE(t.name, 'Other') ORDER BY minutes DESC`,
    ).bind(userId, from, today),
    DB.prepare(
      `SELECT COUNT(*) AS topics,
              SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed,
              SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) AS inProgress,
              COALESCE(SUM(CASE WHEN planning_role IN ('standalone','day') THEN estimated_hours ELSE 0 END), 0) AS plannedHours,
              COALESCE(SUM(CASE WHEN planning_role = 'reference' THEN estimated_hours ELSE 0 END), 0) AS referenceHours
       FROM study_topics WHERE user_id = ?`,
    ).bind(userId),
  ]);
  const weekStart = startOfWeek(today, c.get('weekStart'));
  const monthStart = startOfMonth(today);
  const streakWindowStart = addDays(today, -365);
  const [doneRes, weekRes, periodRes, prefRes, activeRes, upcomingRes] = await DB.batch([
    DB.prepare(`SELECT COALESCE(SUM(duration_min), 0) AS minutes FROM daily_logs WHERE user_id = ? AND topic_id IS NOT NULL`).bind(userId),
    DB.prepare(
      `SELECT log_date AS date, SUM(duration_min) AS minutes FROM daily_logs
       WHERE user_id = ? AND category = 'study' AND log_date BETWEEN ? AND ? GROUP BY log_date`,
    ).bind(userId, weekStart, addDays(weekStart, 6)),
    DB.prepare(
      `SELECT COALESCE(SUM(CASE WHEN log_date = ?2 THEN duration_min END), 0) AS today,
              COALESCE(SUM(CASE WHEN log_date >= ?3 THEN duration_min END), 0) AS month
       FROM daily_logs WHERE user_id = ?1 AND category = 'study' AND log_date >= ?3`,
    ).bind(userId, today, monthStart),
    DB.prepare('SELECT daily_study_goal_min AS goal FROM user_preferences WHERE user_id = ?').bind(userId),
    DB.prepare(
      `SELECT DISTINCT log_date AS date FROM daily_logs WHERE user_id = ? AND category = 'study' AND log_date BETWEEN ? AND ?`,
    ).bind(userId, streakWindowStart, today),
    DB.prepare(
      `SELECT id, title, priority, due_date AS dueDate, due_time AS dueTime, duration_min AS durationMin, status FROM tasks
       WHERE user_id = ? AND category = 'study' AND status = 'pending' AND (due_date IS NULL OR due_date >= ?)
       ORDER BY COALESCE(due_date, '9999'), COALESCE(due_time, '99:99') LIMIT 5`,
    ).bind(userId, today),
  ]);
  const byDate = new Map((weekRes.results as { date: string; minutes: number }[]).map((r) => [r.date, r.minutes]));
  const week = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(weekStart, i);
    const day = new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' });
    return { date, day, minutes: byDate.get(date) ?? 0 };
  });
  const period = (periodRes.results[0] ?? {}) as { today?: number; month?: number };
  const goalMin = (prefRes.results[0] as { goal?: number } | undefined)?.goal ?? 0;
  const todayMinutes = period.today ?? 0;
  return c.json({
    daily: daily.results,
    byTopic: byTopic.results,
    totals: { ...(totals.results[0] as object), completedMinutes: (doneRes.results[0] as { minutes?: number })?.minutes ?? 0 },
    from,
    to: today,
    today,
    week,
    weekMinutes: week.reduce((s, d) => s + d.minutes, 0),
    monthMinutes: period.month ?? 0,
    todayMinutes,
    goalMin,
    goalPct: goalMin > 0 ? Math.min(100, Math.round((todayMinutes / goalMin) * 100)) : null,
    streak: streakFrom((activeRes.results as { date: string }[]).map((r) => r.date), today),
    upcomingTasks: upcomingRes.results,
  });
});

studyTopicRoutes.post('/:id/milestones', validate('json', milestoneSchema), async (c) => {
  const topic = await getOwned(c, studyTopics, c.req.param('id'), 'study topic');
  const data = c.req.valid('json');
  const [row] = await c
    .get('db')
    .insert(studyMilestones)
    .values({ id: newId(), topicId: topic.id, title: data.title, done: data.done ?? false, dueDate: data.dueDate ?? null, sort: data.sort ?? null })
    .returning();
  return c.json(row, 201);
});

studyTopicRoutes.patch('/milestones/:mid', validate('json', milestoneUpdateSchema), async (c) => {
  const m = await ownedMilestone(c, c.req.param('mid'));
  const data = defined(c.req.valid('json'));
  if (!Object.keys(data).length) return c.json(m);
  const [row] = await c.get('db').update(studyMilestones).set(data).where(eq(studyMilestones.id, m.id)).returning();
  return c.json(row);
});

studyTopicRoutes.delete('/milestones/:mid', async (c) => {
  const m = await ownedMilestone(c, c.req.param('mid'));
  await c.get('db').delete(studyMilestones).where(eq(studyMilestones.id, m.id));
  return c.json({ ok: true });
});

registerCrud(studyTopicRoutes, {
  table: studyTopics,
  entityType: 'study_topic',
  noun: 'study topic',
  createSchema: studyTopicSchema,
  updateSchema: studyTopicUpdateSchema,
  filters: { status: studyTopics.status, category: studyTopics.category, priority: studyTopics.priority, planningRole:studyTopics.planningRole },
  searchColumns: [studyTopics.name, studyTopics.description],
  sorts: { name: studyTopics.name, created: studyTopics.createdAt, target: studyTopics.targetDate },
  defaultSort: 'created',
  defaultDir: 'asc',
  taggable: true,
  hasUpdatedAt: true,
  versionColumn: studyTopics.updatedAt,
  titleOf: (r) => r.name,
  searchBody: (r) => [r.description, r.notes, r.category].filter(Boolean).join(' '),
  prepare(_c, data, existing) {
    assertOrdered({ ...existing, ...data }, 'startDate', 'targetDate', 'Target date must be on or after the start date');
    return data;
  },
  enrich: (c, rows) => withStudyProgress(c, rows, true),
});
