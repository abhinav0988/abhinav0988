import { d1Files } from '../lib/fileStore';
import { Hono } from 'hono';
import { and, eq } from 'drizzle-orm';
import {
  accountDeleteSchema,
  emailChangeSchema,
  passwordChangeSchema,
  preferencesSchema,
  profileSchema,
} from '@progressstack/shared';
import { oauthAccounts, userPreferences, users } from '../db/schema';
import type { AppEnv } from '../env';
import type { Ctx } from '../lib/crud';
import { hashPassword, verifyPassword } from '../lib/crypto';
import { addDays, startOfMonth, todayIn } from '../lib/dates';
import { streakFrom } from '../lib/streak';
import { assertOwnFileKey, badRequest, defined, fieldError, notFound, now, reauthRequired, validate } from '../lib/http';
import { AUTH_LIMITS, consume, enforceNotBlocked, resetLimit } from '../lib/rateLimit';
import { FRESH_AUTH_MS, destroySession, rotateSessions } from '../lib/session';
import { hasPasswordHash, publicUser } from '../lib/users';

export const meRoutes = new Hono<AppEnv>();

meRoutes.get('/preferences', async (c) => {
  const [prefs] = await c.get('db').select().from(userPreferences).where(eq(userPreferences.userId, c.get('userId')));
  return c.json(prefs);
});

meRoutes.patch('/preferences', validate('json', preferencesSchema), async (c) => {
  const db = c.get('db');
  const userId = c.get('userId');
  const data = defined(c.req.valid('json'));
  const [prefs] = await db
    .insert(userPreferences)
    .values({ userId, ...data, updatedAt: now() })
    .onConflictDoUpdate({ target: userPreferences.userId, set: { ...data, updatedAt: now() } })
    .returning();
  return c.json(prefs);
});

async function currentUser(c: Ctx) {
  const [user] = await c.get('db').select().from(users).where(eq(users.id, c.get('userId')));
  if (!user) throw notFound('User');
  return user;
}

/**
 * Gate for credential-sensitive actions. Password accounts must supply the current password
 * (throttled per user); OAuth-only accounts must have signed in within FRESH_AUTH_MS.
 */
async function confirmIdentity(c: Ctx, user: typeof users.$inferSelect, currentPassword: string | undefined) {
  if (!hasPasswordHash(user.passwordHash)) {
    if (Date.now() - c.get('sessionCreatedAt') > FRESH_AUTH_MS) throw reauthRequired();
    return;
  }
  if (!currentPassword) throw fieldError('currentPassword', 'Current password is required');
  await enforceNotBlocked(c.env.DB, AUTH_LIMITS.reauthUser, user.id);
  if (!(await verifyPassword(currentPassword, user.passwordHash))) {
    await consume(c.env.DB, AUTH_LIMITS.reauthUser, user.id);
    throw fieldError('currentPassword', 'Current password is incorrect');
  }
  await resetLimit(c.env.DB, AUTH_LIMITS.reauthUser, user.id);
}

meRoutes.patch('/profile', validate('json', profileSchema), async (c) => {
  const db = c.get('db');
  const userId = c.get('userId');
  const { socialLinks, ...data } = defined(c.req.valid('json'));
  assertOwnFileKey(userId, data.avatarKey, 'avatarKey');
  const links = socialLinks && Object.fromEntries(Object.entries(socialLinks).filter((e): e is [string, string] => Boolean(e[1])));
  const [user] = await db
    .update(users)
    .set({ ...data, ...(links !== undefined ? { socialLinks: Object.keys(links).length ? links : null } : {}), updatedAt: now() })
    .where(eq(users.id, userId))
    .returning();
  return c.json({ user: publicUser(user) });
});

/** Every stat on the profile page, aggregated server-side for the session user in one batch. */
meRoutes.get('/profile-summary', async (c) => {
  const userId = c.get('userId');
  const today = todayIn(c.get('tz'));
  const monthStart = startOfMonth(today);
  const yearAgo = addDays(today, -365);
  const DB = c.env.DB;
  const [career, interviews, study, studyDays, topics, tasks, targetsRes, journal, weak, comm, commDays, code, focus, active] = await DB.batch([
    DB.prepare(
      `SELECT COUNT(*) AS total,
              SUM(CASE WHEN status IN ('offer','selected') THEN 1 ELSE 0 END) AS offers,
              SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) AS rejected
       FROM applications WHERE user_id = ? AND status != 'wishlist'`,
    ).bind(userId),
    DB.prepare('SELECT COUNT(*) AS n FROM interviews WHERE user_id = ?').bind(userId),
    DB.prepare(
      `SELECT COALESCE(SUM(duration_min), 0) AS total, COALESCE(SUM(CASE WHEN log_date >= ?2 THEN duration_min END), 0) AS month
       FROM daily_logs WHERE user_id = ?1 AND category = 'study'`,
    ).bind(userId, monthStart),
    DB.prepare(`SELECT DISTINCT log_date AS date FROM daily_logs WHERE user_id = ? AND category = 'study' AND log_date BETWEEN ? AND ?`).bind(
      userId,
      yearAgo,
      today,
    ),
    DB.prepare(`SELECT COUNT(*) AS total, SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed FROM study_topics WHERE user_id = ?`).bind(
      userId,
    ),
    DB.prepare('SELECT COUNT(*) AS done FROM tasks WHERE user_id = ? AND done = 1').bind(userId),
    DB.prepare(
      `SELECT SUM(CASE WHEN current_value >= target_value THEN 1 ELSE 0 END) AS completed,
              SUM(CASE WHEN current_value < target_value AND target_date >= ?2 THEN 1 ELSE 0 END) AS active
       FROM targets WHERE user_id = ?1`,
    ).bind(userId, today),
    DB.prepare('SELECT COUNT(*) AS n FROM journal_entries WHERE user_id = ?').bind(userId),
    DB.prepare(
      `SELECT COUNT(*) AS total, SUM(CASE WHEN status = 'resolved' THEN 1 ELSE 0 END) AS resolved, ROUND(AVG(progress)) AS avg
       FROM weak_points WHERE user_id = ?`,
    ).bind(userId),
    DB.prepare('SELECT COUNT(*) AS n FROM communication_entries WHERE user_id = ?').bind(userId),
    DB.prepare('SELECT DISTINCT entry_date AS date FROM communication_entries WHERE user_id = ? AND entry_date BETWEEN ? AND ?').bind(
      userId,
      yearAgo,
      today,
    ),
    DB.prepare('SELECT COUNT(*) AS n, COUNT(DISTINCT microservice_id) AS services FROM code_changes WHERE user_id = ?').bind(userId),
    DB.prepare(
      `SELECT name FROM study_topics WHERE user_id = ? AND status = 'in_progress' ORDER BY updated_at DESC LIMIT 8`,
    ).bind(userId),
    DB.prepare(
      `SELECT id, title, current_value AS currentValue, target_value AS targetValue, target_date AS targetDate FROM targets
       WHERE user_id = ? AND target_date >= ? AND current_value < target_value ORDER BY target_date LIMIT 3`,
    ).bind(userId, today),
  ]);
  const one = (r: D1Result) => (r.results[0] ?? {}) as Record<string, number | null>;
  const dates = (r: D1Result) => (r.results as { date: string }[]).map((x) => x.date);
  const weakTotal = one(weak).total ?? 0;
  return c.json({
    career: {
      totalApplications: one(career).total ?? 0,
      interviews: one(interviews).n ?? 0,
      offers: one(career).offers ?? 0,
      rejected: one(career).rejected ?? 0,
    },
    learning: {
      studyMinutes: one(study).total ?? 0,
      studyMinutesThisMonth: one(study).month ?? 0,
      topics: one(topics).total ?? 0,
      completedTopics: one(topics).completed ?? 0,
      studyStreak: streakFrom(dates(studyDays), today),
    },
    productivity: {
      completedTasks: one(tasks).done ?? 0,
      activeTargets: one(targetsRes).active ?? 0,
      completedTargets: one(targetsRes).completed ?? 0,
    },
    personalDevelopment: {
      journalEntries: one(journal).n ?? 0,
      weakPoints: weakTotal,
      weakPointsResolved: one(weak).resolved ?? 0,
      weakPointAvgProgress: weakTotal ? (one(weak).avg ?? 0) : null,
      communicationEntries: one(comm).n ?? 0,
      communicationStreak: streakFrom(dates(commDays), today),
    },
    development: { codeChanges: one(code).n ?? 0, microservicesTouched: one(code).services ?? 0 },
    focus: (focus.results as { name: string }[]).map((r) => r.name),
    activeTargets: active.results,
  });
});

// Email is the password-login identifier, so changing it needs the same confirmation as a
// password change. A verification step for the new address would slot in before the update.
meRoutes.patch('/email', validate('json', emailChangeSchema), async (c) => {
  const db = c.get('db');
  const user = await currentUser(c);
  const { email, currentPassword } = c.req.valid('json');
  await confirmIdentity(c, user, currentPassword);
  if (email === user.email) return c.json({ user: publicUser(user) });
  const [taken] = await db.select({ id: users.id }).from(users).where(eq(users.email, email));
  if (taken) throw fieldError('email', 'Email is already in use', 409);
  const [updated] = await db.update(users).set({ email, updatedAt: now() }).where(eq(users.id, user.id)).returning();
  const token = await rotateSessions(c, db, user.id);
  return c.json({ user: publicUser(updated), ...(token && { token }) });
});

meRoutes.patch('/password', validate('json', passwordChangeSchema), async (c) => {
  const db = c.get('db');
  const user = await currentUser(c);
  const { currentPassword, newPassword } = c.req.valid('json');
  await confirmIdentity(c, user, currentPassword);
  const [updated] = await db
    .update(users)
    .set({ passwordHash: await hashPassword(newPassword), updatedAt: now() })
    .where(eq(users.id, user.id))
    .returning();
  const token = await rotateSessions(c, db, user.id);
  return c.json({ user: publicUser(updated), ...(token && { token }) });
});

meRoutes.get('/connections', async (c) => {
  const rows = await c
    .get('db')
    .select({ provider: oauthAccounts.provider, createdAt: oauthAccounts.createdAt })
    .from(oauthAccounts)
    .where(eq(oauthAccounts.userId, c.get('userId')));
  return c.json({ items: rows });
});

meRoutes.delete('/connections/:provider', async (c) => {
  const userId = c.get('userId');
  const provider = c.req.param('provider');
  const [existing] = await c
    .get('db')
    .select({ provider: oauthAccounts.provider })
    .from(oauthAccounts)
    .where(and(eq(oauthAccounts.userId, userId), eq(oauthAccounts.provider, provider)));
  if (!existing) throw notFound('Connection');
  // Single conditional statement so two concurrent disconnects can't remove the last login method.
  const result = await c.env.DB.prepare(
    `DELETE FROM oauth_accounts WHERE user_id = ?1 AND provider = ?2 AND (
       EXISTS (SELECT 1 FROM users WHERE id = ?1 AND password_hash LIKE 'pbkdf2$%')
       OR (SELECT COUNT(*) FROM oauth_accounts WHERE user_id = ?1) > 1)`,
  )
    .bind(userId, provider)
    .run();
  if (!result.meta.changes) {
    throw badRequest('This is your only way to sign in. Set a password or connect another account before disconnecting it.');
  }
  return c.json({ ok: true });
});

const EXPORTABLE: Record<string, string> = {
  companies: 'companies',
  applications: 'applications',
  interviews: 'interviews',
  study_topics: 'study_topics',
  daily_logs: 'daily_logs',
  targets: 'targets',
  tasks: 'tasks',
  notes: 'notes',
  resources: 'resources',
  calendar_events: 'calendar_events',
  code_changes: 'code_changes',
  journal_entries: 'journal_entries',
  self_care: 'care_entries',
  self_care_audit: 'care_audit_events',
  self_care_reminders: 'care_reminders',
  self_care_goals: 'care_goals',
  weak_points: 'weak_points',
  learning_curricula: 'learning_curricula',
  learning_drill_drafts: 'learning_drill_drafts',
  learning_reviews: 'learning_reviews',
  revision_events: 'revision_events',
  revision_preferences: 'revision_preferences',
  career_plans: 'career_plans',
  coding_attempts: 'coding_attempts',
  interview_practice_sessions: 'interview_practice_sessions',
  interview_coach_sessions: 'interview_coach_sessions',
  interview_coach_usage: 'interview_coach_usage',
  interview_ai_feedback: 'interview_ai_feedback',
  application_events: 'application_events',
  assessment_attempts: 'assessment_attempts',
  study_tests: 'study_tests',
  study_test_attempts: 'study_test_attempts',
  salary_profiles: 'salary_profiles',
  salary_benchmarks: 'salary_benchmarks',
  salary_job_posts: 'salary_job_posts',
  salary_negotiations: 'salary_negotiations',
  salary_offers: 'salary_offers',
  salary_practice_attempts: 'salary_practice_attempts',
  salary_resumes: 'salary_resumes',
  schedule_recurrences: 'schedule_recurrences',
  schedule_settings: 'schedule_settings',
  user_preferences: 'user_preferences',
  activities: 'activities',
  communication_entries: 'communication_entries',
  documents: 'documents',
  microservices: 'microservices',
  notifications: 'notifications',
  tags: 'tags',
  weak_point_actions: 'weak_point_actions',
  weak_point_links: 'weak_point_links',
  weak_point_logs: 'weak_point_logs',
  weak_point_milestones: 'weak_point_milestones',
};

function toCsv(rows: Record<string, unknown>[]): string {
  if (!rows.length) return '';
  const cols = Object.keys(rows[0]).filter((k) => k !== 'user_id');
  const esc = (v: unknown) => {
    if (v === null || v === undefined) return '';
    // Prevent spreadsheet apps interpreting untrusted string cells as formulas. JSON remains exact.
    const s = typeof v === 'string' && /^[\s]*[=+@-]/.test(v) ? "'" + v : String(v);
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [cols.join(','), ...rows.map((r) => cols.map((col) => esc(r[col])).join(','))].join('\n');
}

meRoutes.get('/export', async (c) => {
  const entity = c.req.query('entity') ?? '';
  const format = c.req.query('format') ?? 'csv';
  const userId = c.get('userId');

  const EXPORT_ROW_CAP = 10_000;
  // Resume text can be up to 60 KB per row. Limit this newly exported large entity.
  const rowCap = (key:string) => key === 'salary_resumes' ? 100 : EXPORT_ROW_CAP;
  const orderColumn = (key:string) => key === 'application_events' ? 'occurred_at' : key === 'tags' ? 'name' : ['self_care_goals','salary_profiles','schedule_settings','user_preferences'].includes(key) || key.startsWith('learning_') ? 'updated_at' : 'created_at';
  const additional = new Set(['user_preferences','activities','communication_entries','documents','microservices','notifications','tags','weak_point_actions','weak_point_links','weak_point_logs','weak_point_milestones']);
  if (format === 'json') {
    const group=c.req.query('group') ?? 'core';
    if(group!=='core'&&group!=='additional')throw badRequest('Choose core or additional export group');
    const dump: Record<string, unknown[]> = {};
    for (const [key, table] of Object.entries(EXPORTABLE)) {
      if(additional.has(key)!==(group==='additional'))continue;
      const { results } = await c.env.DB.prepare(`SELECT * FROM ${table} WHERE user_id = ? ORDER BY ${orderColumn(key)} DESC LIMIT ?`)
        .bind(userId, rowCap(key))
        .all();
      dump[key] = results;
    }
    c.header('Content-Disposition', group==='additional'?'attachment; filename="progressstack-export-additional.json"':'attachment; filename="progressstack-export.json"');
    return c.json(dump);
  }

  if (!Object.hasOwn(EXPORTABLE,entity)) throw notFound('Export entity');
  const table = EXPORTABLE[entity];
  const { results } = await c.env.DB.prepare(
    `SELECT * FROM ${table} WHERE user_id = ? ORDER BY ${orderColumn(entity)} DESC LIMIT ?`,
  )
    .bind(userId, rowCap(entity))
    .all<Record<string, unknown>>();
  return c.body(toCsv(results), 200, {
    'Content-Type': 'text/csv; charset=utf-8',
    'Content-Disposition': `attachment; filename="${entity}.csv"`,
  });
});

meRoutes.delete('/', validate('json', accountDeleteSchema), async (c) => {
  const db = c.get('db');
  const user = await currentUser(c);
  await confirmIdentity(c, user, c.req.valid('json').currentPassword);
  const userId = user.id;
  let cursor: string | undefined;
  do {
    const listed = await d1Files(c.env.DB).list({ prefix: `${userId}/`, cursor });
    if (listed.objects.length) await d1Files(c.env.DB).delete(listed.objects.map((o) => o.key));
    cursor = listed.truncated ? listed.cursor : undefined;
  } while (cursor);
  await c.env.DB.prepare('DELETE FROM search_index WHERE user_id = ?').bind(userId).run();
  await destroySession(c, db);
  await db.delete(users).where(eq(users.id, userId));
  return c.json({ ok: true });
});
