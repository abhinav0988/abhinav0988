import { createMiddleware } from 'hono/factory';
import { getCookie } from 'hono/cookie';
import type { AppEnv } from '../env';
import { sha256Hex } from '../lib/crypto';
import { unauthorized } from '../lib/http';
import { SESSION_COOKIE, SESSION_MAX_AGE_MS, refreshCookie, sessionTtlMs } from '../lib/session';

/**
 * Resolves the session cookie to `userId` and the user's timezone, sliding the expiry when past
 * half-life. Sliding never extends a session beyond SESSION_MAX_AGE_MS from when it was created.
 */
export const authMiddleware = createMiddleware<AppEnv>(async (c, next) => {
  const token = getCookie(c, SESSION_COOKIE);
  if (!token) throw unauthorized();

  const sessionId = await sha256Hex(token);
  const row = await c.env.DB.prepare(
    `SELECT s.user_id AS userId, s.expires_at AS expiresAt, s.remember, s.created_at AS createdAt,
            COALESCE(p.timezone, 'UTC') AS tz, COALESCE(p.week_start, 'monday') AS weekStart
     FROM sessions s LEFT JOIN user_preferences p ON p.user_id = s.user_id
     WHERE s.id = ?`,
  )
    .bind(sessionId)
    .first<{ userId: string; expiresAt: number; remember: number; createdAt: number; tz: string; weekStart: string }>();

  if (!row || row.expiresAt < Date.now() || row.createdAt + SESSION_MAX_AGE_MS < Date.now()) {
    if (row) await c.env.DB.prepare('DELETE FROM sessions WHERE id = ?').bind(sessionId).run();
    throw unauthorized('Session expired');
  }

  const ttl = sessionTtlMs(c);
  if (row.remember && row.expiresAt - Date.now() < ttl / 2) {
    await c.env.DB.prepare('UPDATE sessions SET expires_at = ? WHERE id = ?')
      .bind(Date.now() + ttl, sessionId)
      .run();
    await refreshCookie(c, token);
  }

  c.set('userId', row.userId);
  c.set('tz', row.tz);
  c.set('weekStart', row.weekStart === 'sunday' ? 'sunday' : 'monday');
  c.set('sessionId', sessionId);
  c.set('sessionCreatedAt', row.createdAt);
  c.set('sessionRemember', Boolean(row.remember));
  await next();
});
