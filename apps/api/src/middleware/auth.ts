import { createMiddleware } from 'hono/factory';
import { getCookie } from 'hono/cookie';
import type { AppEnv } from '../env';
import { sha256Hex } from '../lib/crypto';
import { unauthorized } from '../lib/http';
import { SESSION_COOKIE, refreshCookie, sessionTtlMs } from '../lib/session';

/** Resolves the session cookie to `userId` and the user's timezone, sliding the expiry when past half-life. */
export const authMiddleware = createMiddleware<AppEnv>(async (c, next) => {
  const token = getCookie(c, SESSION_COOKIE);
  if (!token) throw unauthorized();

  const sessionId = await sha256Hex(token);
  const row = await c.env.DB.prepare(
    `SELECT s.user_id AS userId, s.expires_at AS expiresAt, s.remember, COALESCE(p.timezone, 'UTC') AS tz
     FROM sessions s LEFT JOIN user_preferences p ON p.user_id = s.user_id
     WHERE s.id = ?`,
  )
    .bind(sessionId)
    .first<{ userId: string; expiresAt: number; remember: number; tz: string }>();

  if (!row || row.expiresAt < Date.now()) throw unauthorized('Session expired');

  const ttl = sessionTtlMs(c);
  if (row.remember && row.expiresAt - Date.now() < ttl / 2) {
    await c.env.DB.prepare('UPDATE sessions SET expires_at = ? WHERE id = ?')
      .bind(Date.now() + ttl, sessionId)
      .run();
    await refreshCookie(c, token);
  }

  c.set('userId', row.userId);
  c.set('tz', row.tz);
  await next();
});
