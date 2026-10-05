import { Hono } from 'hono';
import { and, eq, gte, sql } from 'drizzle-orm';
import { targets } from '../db/schema';
import type { AppEnv } from '../env';
import { addDays, localParts, startOfMonth, startOfWeek, todayIn } from '../lib/dates';
import { streakFrom } from '../lib/streak';
import { withTargetProgress } from './targets';

export const dashboardRoutes = new Hono<AppEnv>();

type R = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const first = (res: D1Result) => (res.results[0] ?? {}) as R;

dashboardRoutes.get('/', async (c) => {
  const userId = c.get('userId');
  const today = todayIn(c.get('tz'));
  const weekStart = startOfWeek(today, c.get('weekStart'));
  const monthStart = startOfMonth(today);
  const monthStartMs = Date.parse(`${monthStart}T00:00:00Z`);
  const DB = c.env.DB;

  const results = await DB.batch([
    DB.prepare(
      `SELECT COUNT(DISTINCT company_id) AS companies,
              COUNT(DISTINCT CASE WHEN applied_date >= ?2 THEN company_id END) AS companiesThisWeek,
              SUM(CASE WHEN status IN ('offer','selected') THEN 1 ELSE 0 END) AS offers,
              SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) AS rejected
       FROM applications WHERE user_id = ?1 AND status != 'wishlist'`,
    ).bind(userId, weekStart),
    DB.prepare(
      `SELECT COUNT(*) AS total, SUM(CASE WHEN status = 'upcoming' AND scheduled_at >= ?2 THEN 1 ELSE 0 END) AS upcoming
       FROM interviews WHERE user_id = ?1`,
    ).bind(userId, Date.now()),
    DB.prepare(
      `SELECT COUNT(DISTINCT application_id) AS n FROM application_events
       WHERE user_id = ? AND to_status IN ('offer','selected') AND occurred_at >= ?`,
    ).bind(userId, monthStartMs),
    DB.prepare(
      `SELECT COALESCE(SUM(CASE WHEN log_date = ?2 AND category = 'study' THEN duration_min END), 0) AS studyToday,
              COALESCE(SUM(CASE WHEN category = 'study' THEN duration_min END), 0) AS studyMonth
       FROM daily_logs WHERE user_id = ?1 AND log_date >= ?3`,
    ).bind(userId, today, monthStart),
    DB.prepare('SELECT daily_study_goal_min AS goal FROM user_preferences WHERE user_id = ?').bind(userId),
    DB.prepare(
      `SELECT id, title, category, priority, due_time AS dueTime, duration_min AS durationMin, status, done FROM tasks
       WHERE user_id = ? AND due_date = ? AND status != 'cancel' ORDER BY COALESCE(due_time, '99:99'), created_at`,
    ).bind(userId, today),
    DB.prepare(
      `SELECT category, SUM(duration_min) AS minutes FROM daily_logs WHERE user_id = ? AND log_date = ? GROUP BY category`,
    ).bind(userId, today),
    DB.prepare(
      `SELECT a.id, a.role, a.status, a.applied_date AS appliedDate, co.name AS companyName, co.logo_key AS companyLogoKey
       FROM applications a JOIN companies co ON co.id = a.company_id
       WHERE a.user_id = ? ORDER BY COALESCE(a.applied_date, '') DESC, a.created_at DESC LIMIT 5`,
    ).bind(userId),
    DB.prepare(
      `SELECT t.id, t.name, t.category, t.status, t.estimated_hours AS estimatedHours,
              COALESCE((SELECT SUM(l.duration_min) FROM daily_logs l WHERE l.topic_id = t.id), 0) AS completedMinutes,
              (SELECT COUNT(*) FROM study_milestones m WHERE m.topic_id = t.id) AS milestonesTotal,
              (SELECT COUNT(*) FROM study_milestones m WHERE m.topic_id = t.id AND m.done = 1) AS milestonesDone
       FROM study_topics t WHERE t.user_id = ? AND t.status != 'completed'
       ORDER BY CASE t.status WHEN 'in_progress' THEN 0 ELSE 1 END, t.updated_at DESC LIMIT 6`,
    ).bind(userId),
    DB.prepare(
      `SELECT category, SUM(duration_min) AS minutes FROM daily_logs
       WHERE user_id = ? AND log_date BETWEEN ? AND ? GROUP BY category`,
    ).bind(userId, weekStart, addDays(weekStart, 6)),
    DB.prepare(
      `SELECT i.id, i.round, i.mode, i.scheduled_at AS scheduledAt, a.role, co.name AS companyName, co.logo_key AS companyLogoKey
       FROM interviews i JOIN applications a ON a.id = i.application_id JOIN companies co ON co.id = a.company_id
       WHERE i.user_id = ? AND i.status = 'upcoming' AND i.scheduled_at >= ? ORDER BY i.scheduled_at LIMIT 3`,
    ).bind(userId, Date.now() - 3_600_000),
    DB.prepare('SELECT status, COUNT(*) AS n FROM applications WHERE user_id = ? GROUP BY status').bind(userId),
    DB.prepare(
      'SELECT id, action, summary, entity_type AS entityType, entity_id AS entityId, created_at AS createdAt FROM activities WHERE user_id = ? ORDER BY created_at DESC LIMIT 6',
    ).bind(userId),
  ]);

  const [apps, ints, offersMonth, study, prefs, todayTasks, todayTime, recentApps, topics, weekTime, upcoming, statuses, recent] =
    results;

  const activeTargets = await c
    .get('db')
    .select()
    .from(targets)
    .where(and(eq(targets.userId, userId), gte(targets.targetDate, today)))
    .orderBy(sql`CASE WHEN ${targets.period} = 'weekly' THEN 0 ELSE 1 END`, targets.targetDate)
    .limit(4);

  const statusCounts: Record<string, number> = {};
  for (const r of statuses.results as R[]) statusCounts[r.status] = r.n;

  return c.json({
    today,
    kpis: {
      companiesApplied: first(apps).companies ?? 0,
      companiesThisWeek: first(apps).companiesThisWeek ?? 0,
      offers: first(apps).offers ?? 0,
      offersThisMonth: first(offersMonth).n ?? 0,
      rejected: first(apps).rejected ?? 0,
      interviews: first(ints).total ?? 0,
      upcomingInterviews: first(ints).upcoming ?? 0,
      studyTodayMin: first(study).studyToday ?? 0,
      studyMonthMin: first(study).studyMonth ?? 0,
      studyGoalMin: first(prefs).goal ?? 360,
    },
    todayTasks: (todayTasks.results as R[]).map((t) => ({ ...t, done: Boolean(t.done) })),
    todayTime: todayTime.results,
    recentApplications: recentApps.results,
    topics: topics.results,
    targets: await withTargetProgress(c, activeTargets),
    weekTime: weekTime.results,
    upcomingInterviews: upcoming.results,
    statusCounts,
    recentActivities: recent.results,
  });
});

/** Dark "developer" dashboard: aggregate-only view from real D1 data. */
dashboardRoutes.get('/dev', async (c) => {
  const userId = c.get('userId');
  const tz = c.get('tz');
  const today = todayIn(tz);
  const weekStart = startOfWeek(today, c.get('weekStart'));
  const weekStartMs = Date.parse(`${weekStart}T00:00:00Z`) - 86_400_000;
  const todayStartMs = Date.parse(`${today}T00:00:00Z`) - 86_400_000;
  const todayEndMs = Date.parse(`${today}T23:59:59Z`) + 86_400_000;
  const streakFromDate = addDays(today, -365);
  const DB = c.env.DB;

  const [
    codeToday,
    studyToday,
    tasksToday,
    journalToday,
    weakPracticeToday,
    commToday,
    codeWeek,
    filesWeek,
    studyWeek,
    tasksWeekDone,
    journalWeek,
    commWeek,
    recentChanges,
    byService,
    byEnv,
    recentJournal,
    weak,
    upcomingTasks,
    overdueTasks,
    dueTodayTasks,
    weakDue,
    commDue,
    codeAts,
    studyDays,
    journalDays,
    commDays,
    taskDays,
    weeklyActivity,
    prefs,
    envCount,
  ] = await DB.batch([
    DB.prepare('SELECT COUNT(*) AS n FROM code_changes WHERE user_id = ? AND changed_at BETWEEN ? AND ?').bind(
      userId,
      todayStartMs,
      todayEndMs,
    ),
    DB.prepare(
      "SELECT COALESCE(SUM(duration_min), 0) AS m FROM daily_logs WHERE user_id = ? AND log_date = ? AND category = 'study'",
    ).bind(userId, today),
    DB.prepare(
      "SELECT COUNT(*) AS total, COALESCE(SUM(done), 0) AS done FROM tasks WHERE user_id = ? AND due_date = ? AND status != 'cancel'",
    ).bind(userId, today),
    DB.prepare('SELECT COUNT(*) AS n FROM journal_entries WHERE user_id = ? AND entry_date = ?').bind(userId, today),
    DB.prepare(
      `SELECT COUNT(*) AS n FROM weak_point_logs WHERE user_id = ? AND created_at BETWEEN ? AND ?`,
    ).bind(userId, todayStartMs, todayEndMs),
    DB.prepare('SELECT COUNT(*) AS n FROM communication_entries WHERE user_id = ? AND entry_date = ?').bind(userId, today),
    DB.prepare('SELECT COUNT(*) AS n FROM code_changes WHERE user_id = ? AND changed_at >= ?').bind(userId, weekStartMs),
    DB.prepare(
      `SELECT COALESCE(SUM((SELECT COUNT(*) FROM code_change_files f WHERE f.code_change_id = cc.id)), 0) AS n
       FROM code_changes cc WHERE cc.user_id = ? AND cc.changed_at >= ?`,
    ).bind(userId, weekStartMs),
    DB.prepare(
      "SELECT COALESCE(SUM(duration_min), 0) AS m FROM daily_logs WHERE user_id = ? AND log_date BETWEEN ? AND ? AND category = 'study'",
    ).bind(userId, weekStart, today),
    DB.prepare(
      "SELECT COALESCE(SUM(CASE WHEN status = 'complete' THEN 1 ELSE 0 END), 0) AS n FROM tasks WHERE user_id = ? AND due_date BETWEEN ? AND ? AND status != 'cancel'",
    ).bind(userId, weekStart, today),
    DB.prepare('SELECT COUNT(*) AS n FROM journal_entries WHERE user_id = ? AND entry_date BETWEEN ? AND ?').bind(
      userId,
      weekStart,
      today,
    ),
    DB.prepare('SELECT COUNT(*) AS n FROM communication_entries WHERE user_id = ? AND entry_date BETWEEN ? AND ?').bind(
      userId,
      weekStart,
      today,
    ),
    DB.prepare(
      `SELECT cc.id, cc.environment, cc.title, cc.purpose, cc.ticket, cc.change_type AS changeType, cc.status, cc.additions, cc.deletions,
              cc.changed_at AS changedAt, ms.name AS microserviceName,
              (SELECT COUNT(*) FROM code_change_files f WHERE f.code_change_id = cc.id) AS fileCount
       FROM code_changes cc JOIN microservices ms ON ms.id = cc.microservice_id
       WHERE cc.user_id = ? ORDER BY cc.changed_at DESC LIMIT 5`,
    ).bind(userId),
    DB.prepare(
      `SELECT ms.name, COUNT(*) AS n FROM code_changes cc JOIN microservices ms ON ms.id = cc.microservice_id
       WHERE cc.user_id = ? AND cc.changed_at >= ? GROUP BY ms.id ORDER BY n DESC`,
    ).bind(userId, weekStartMs),
    DB.prepare('SELECT environment, COUNT(*) AS n FROM code_changes WHERE user_id = ? GROUP BY environment').bind(userId),
    DB.prepare(
      'SELECT id, entry_date AS entryDate, title, body, category, created_at AS createdAt FROM journal_entries WHERE user_id = ? ORDER BY entry_date DESC, created_at DESC LIMIT 5',
    ).bind(userId),
    DB.prepare(
      `SELECT id, title, description, progress, status, priority, next_review_date AS nextReviewDate, category
       FROM weak_points WHERE user_id = ? AND status != 'resolved'
       ORDER BY CASE priority WHEN 'high' THEN 0 WHEN 'medium' THEN 1 ELSE 2 END,
                COALESCE(next_review_date, '9999'), created_at LIMIT 5`,
    ).bind(userId),
    DB.prepare(
      "SELECT id, title, priority, due_date AS dueDate, status, done FROM tasks WHERE user_id = ? AND status = 'pending' AND (due_date IS NULL OR due_date >= ?) ORDER BY COALESCE(due_date, '9999') LIMIT 5",
    ).bind(userId, today),
    DB.prepare(
      "SELECT id, title, priority, due_date AS dueDate, status FROM tasks WHERE user_id = ? AND status = 'pending' AND due_date IS NOT NULL AND due_date < ? ORDER BY due_date LIMIT 5",
    ).bind(userId, today),
    DB.prepare(
      "SELECT id, title, priority, due_date AS dueDate, status FROM tasks WHERE user_id = ? AND status = 'pending' AND due_date = ? ORDER BY COALESCE(due_time, '99:99') LIMIT 5",
    ).bind(userId, today),
    DB.prepare(
      `SELECT id, title, next_review_date AS nextReviewDate, progress FROM weak_points
       WHERE user_id = ? AND status != 'resolved' AND next_review_date IS NOT NULL AND next_review_date <= ?
       ORDER BY next_review_date LIMIT 5`,
    ).bind(userId, today),
    DB.prepare(
      `SELECT id, title, kind, next_review_date AS nextReviewDate FROM communication_entries
       WHERE user_id = ? AND next_review_date IS NOT NULL AND next_review_date <= ? AND done = 0
       ORDER BY next_review_date LIMIT 5`,
    ).bind(userId, today),
    DB.prepare(
      `SELECT changed_at AS at FROM code_changes WHERE user_id = ? AND changed_at >= ?`,
    ).bind(userId, Date.parse(`${streakFromDate}T00:00:00Z`) - 86_400_000),
    DB.prepare(
      "SELECT DISTINCT log_date AS date FROM daily_logs WHERE user_id = ? AND category = 'study' AND log_date BETWEEN ? AND ?",
    ).bind(userId, streakFromDate, today),
    DB.prepare('SELECT DISTINCT entry_date AS date FROM journal_entries WHERE user_id = ? AND entry_date BETWEEN ? AND ?').bind(
      userId,
      streakFromDate,
      today,
    ),
    DB.prepare('SELECT DISTINCT entry_date AS date FROM communication_entries WHERE user_id = ? AND entry_date BETWEEN ? AND ?').bind(
      userId,
      streakFromDate,
      today,
    ),
    DB.prepare(
      "SELECT DISTINCT due_date AS date FROM tasks WHERE user_id = ? AND status = 'complete' AND due_date IS NOT NULL AND due_date BETWEEN ? AND ?",
    ).bind(userId, streakFromDate, today),
    DB.prepare(
      `SELECT cc.changed_at AS at,
              (SELECT COUNT(*) FROM code_change_files f WHERE f.code_change_id = cc.id) AS files
       FROM code_changes cc WHERE cc.user_id = ? AND cc.changed_at >= ?`,
    ).bind(userId, weekStartMs),
    DB.prepare('SELECT daily_study_goal_min AS goal FROM user_preferences WHERE user_id = ?').bind(userId),
    DB.prepare('SELECT COUNT(DISTINCT environment) AS n FROM code_changes WHERE user_id = ?').bind(userId),
  ]);

  const datesOf = (res: D1Result) => (res.results as { date: string }[]).map((r) => r.date).filter(Boolean);
  const codeDates = [...new Set((codeAts.results as { at: number }[]).map((r) => localParts(r.at, tz).date))];

  const studyGoalMin = first(prefs).goal ?? 360;
  const studyTodayMin = first(studyToday).m ?? 0;
  const focus: { id: string; kind: string; title: string; href: string; priority: number }[] = [];
  for (const t of overdueTasks.results as R[]) {
    focus.push({ id: `task-${t.id}`, kind: 'overdue_task', title: `Overdue: ${t.title}`, href: '/tasks', priority: 0 });
  }
  for (const t of dueTodayTasks.results as R[]) {
    focus.push({ id: `today-${t.id}`, kind: 'due_today', title: `Due today: ${t.title}`, href: '/tasks', priority: 1 });
  }
  for (const w of weakDue.results as R[]) {
    focus.push({
      id: `weak-${w.id}`,
      kind: 'weak_review',
      title: `Review weak point: ${w.title}`,
      href: '/weak-points',
      priority: 2,
    });
  }
  for (const e of commDue.results as R[]) {
    focus.push({
      id: `comm-${e.id}`,
      kind: 'comm_review',
      title: `Communication review: ${e.title}`,
      href: '/communication',
      priority: 3,
    });
  }
  if (studyTodayMin < studyGoalMin) {
    focus.push({
      id: 'study-gap',
      kind: 'study_gap',
      title: `Study goal gap: ${studyTodayMin}m / ${studyGoalMin}m`,
      href: '/study-plan',
      priority: 4,
    });
  }
  if ((first(journalToday).n ?? 0) === 0) {
    focus.push({
      id: 'missing-journal',
      kind: 'missing_journal',
      title: 'Write today’s journal entry',
      href: '/journal?new=1',
      priority: 5,
    });
  }
  focus.sort((a, b) => a.priority - b.priority);

  const dayMap = new Map<string, { date: string; codeChanges: number; filesChanged: number }>();
  for (let i = 0; i < 7; i++) {
    const d = addDays(weekStart, i);
    if (d > today) break;
    dayMap.set(d, { date: d, codeChanges: 0, filesChanged: 0 });
  }
  for (const row of weeklyActivity.results as { at: number; files: number }[]) {
    const d = localParts(row.at, tz).date;
    const bucket = dayMap.get(d);
    if (bucket) {
      bucket.codeChanges += 1;
      bucket.filesChanged += row.files ?? 0;
    }
  }

  const goals = await c
    .get('db')
    .select()
    .from(targets)
    .where(and(eq(targets.userId, userId), gte(targets.targetDate, today)))
    .orderBy(targets.targetDate)
    .limit(8);

  const glance = {
    codeChangesToday: first(codeToday).n ?? 0,
    studyTodayMin,
    tasksCompletedToday: first(tasksToday).done ?? 0,
    tasksTotalToday: first(tasksToday).total ?? 0,
    journalToday: first(journalToday).n ?? 0,
    weakPointPracticeToday: first(weakPracticeToday).n ?? 0,
    communicationToday: first(commToday).n ?? 0,
  };

  return c.json({
    today,
    kpis: {
      codeChangesThisWeek: first(codeWeek).n ?? 0,
      microservicesThisWeek: (byService.results as R[]).length,
      environments: first(envCount).n ?? 0,
      tasksDone: first(tasksToday).done ?? 0,
      tasksTotal: first(tasksToday).total ?? 0,
      studyTodayMin,
      journalToday: first(journalToday).n ?? 0,
      communicationToday: first(commToday).n ?? 0,
      weakPointPracticeToday: first(weakPracticeToday).n ?? 0,
    },
    todayGlance: glance,
    todayFocus: focus.slice(0, 8),
    weekStats: {
      codeChanges: first(codeWeek).n ?? 0,
      filesChanged: first(filesWeek).n ?? 0,
      studyMin: first(studyWeek).m ?? 0,
      tasksCompleted: first(tasksWeekDone).n ?? 0,
      journalEntries: first(journalWeek).n ?? 0,
      communication: first(commWeek).n ?? 0,
    },
    streaks: {
      coding: streakFrom(codeDates, today),
      study: streakFrom(datesOf(studyDays), today),
      journaling: streakFrom(datesOf(journalDays), today),
      communication: streakFrom(datesOf(commDays), today),
      taskCompletion: streakFrom(datesOf(taskDays), today),
    },
    weeklyActivity: [...dayMap.values()],
    studyProgress: {
      todayMin: studyTodayMin,
      weekMin: first(studyWeek).m ?? 0,
      goalMin: studyGoalMin,
      streak: streakFrom(datesOf(studyDays), today),
    },
    communicationPractice: {
      today: first(commToday).n ?? 0,
      week: first(commWeek).n ?? 0,
      streak: streakFrom(datesOf(commDays), today),
      dueReview: (commDue.results as R[]).length,
    },
    recentChanges: recentChanges.results,
    byService: byService.results,
    byEnvironment: byEnv.results,
    recentJournal: recentJournal.results,
    goals: await withTargetProgress(c, goals),
    weakPoints: weak.results,
    upcomingTasks: (upcomingTasks.results as R[]).map((t) => ({ ...t, done: Boolean(t.done) })),
  });
});
