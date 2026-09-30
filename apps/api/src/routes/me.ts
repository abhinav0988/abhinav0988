import { Hono } from 'hono';
import { and, eq } from 'drizzle-orm';
import { passwordChangeSchema, preferencesSchema, profileSchema } from '@progressstack/shared';
import { oauthAccounts, userPreferences, users } from '../db/schema';
import type { AppEnv } from '../env';
import { hashPassword, verifyPassword } from '../lib/crypto';
import { badRequest, conflict, defined, notFound, now, validate } from '../lib/http';
import { destroySession } from '../lib/session';
import { publicUser } from '../lib/users';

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

meRoutes.patch('/profile', validate('json', profileSchema), async (c) => {
  const db = c.get('db');
  const userId = c.get('userId');
  const data = defined(c.req.valid('json'));
  if (data.email) {
    const [taken] = await db.select({ id: users.id }).from(users).where(eq(users.email, data.email));
    if (taken && taken.id !== userId) throw conflict('Email is already in use');
  }
  const [user] = await db
    .update(users)
    .set({ ...data, updatedAt: now() })
    .where(eq(users.id, userId))
    .returning();
  return c.json({ user: publicUser(user) });
});

meRoutes.patch('/password', validate('json', passwordChangeSchema), async (c) => {
  const db = c.get('db');
  const userId = c.get('userId');
  const { currentPassword, newPassword } = c.req.valid('json');
  const [user] = await db.select().from(users).where(eq(users.id, userId));
  const hasPassword = user.passwordHash.startsWith('pbkdf2$');
  if (hasPassword && !(await verifyPassword(currentPassword, user.passwordHash))) {
    throw badRequest('Current password is incorrect');
  }
  await db
    .update(users)
    .set({ passwordHash: await hashPassword(newPassword), updatedAt: now() })
    .where(eq(users.id, userId));
  return c.json({ ok: true });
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
  await c
    .get('db')
    .delete(oauthAccounts)
    .where(and(eq(oauthAccounts.userId, c.get('userId')), eq(oauthAccounts.provider, c.req.param('provider'))));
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
  weak_points: 'weak_points',
};

function toCsv(rows: Record<string, unknown>[]): string {
  if (!rows.length) return '';
  const cols = Object.keys(rows[0]).filter((k) => k !== 'user_id');
  const esc = (v: unknown) => {
    if (v === null || v === undefined) return '';
    const s = String(v);
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [cols.join(','), ...rows.map((r) => cols.map((col) => esc(r[col])).join(','))].join('\n');
}

meRoutes.get('/export', async (c) => {
  const entity = c.req.query('entity') ?? '';
  const format = c.req.query('format') ?? 'csv';
  const userId = c.get('userId');

  if (format === 'json') {
    const dump: Record<string, unknown[]> = {};
    for (const [key, table] of Object.entries(EXPORTABLE)) {
      const { results } = await c.env.DB.prepare(`SELECT * FROM ${table} WHERE user_id = ?`).bind(userId).all();
      dump[key] = results;
    }
    c.header('Content-Disposition', 'attachment; filename="progressstack-export.json"');
    return c.json(dump);
  }

  const table = EXPORTABLE[entity];
  if (!table) throw notFound('Export entity');
  const { results } = await c.env.DB.prepare(`SELECT * FROM ${table} WHERE user_id = ? ORDER BY created_at DESC`)
    .bind(userId)
    .all<Record<string, unknown>>();
  return c.body(toCsv(results), 200, {
    'Content-Type': 'text/csv; charset=utf-8',
    'Content-Disposition': `attachment; filename="${entity}.csv"`,
  });
});

meRoutes.delete('/', async (c) => {
  const db = c.get('db');
  const userId = c.get('userId');
  let cursor: string | undefined;
  do {
    const listed = await c.env.FILES.list({ prefix: `${userId}/`, cursor });
    if (listed.objects.length) await c.env.FILES.delete(listed.objects.map((o) => o.key));
    cursor = listed.truncated ? listed.cursor : undefined;
  } while (cursor);
  await c.env.DB.prepare('DELETE FROM search_index WHERE user_id = ?').bind(userId).run();
  await destroySession(c, db);
  await db.delete(users).where(eq(users.id, userId));
  return c.json({ ok: true });
});
