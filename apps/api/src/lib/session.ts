import type { Context } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { eq } from 'drizzle-orm';
import { sessions } from '../db/schema';
import type { AppEnv, DB } from '../env';
import { randomToken, sha256Hex } from './crypto';
import { now } from './http';

export const SESSION_COOKIE = 'ps_session';

/** Server-side lifetime of sessions created without "Remember me"; their cookie also ends with the browser session. */
const SHORT_SESSION_MS = 86_400_000;
/** Absolute cap on any session, however often it is refreshed. */
export const SESSION_MAX_AGE_MS = 90 * 86_400_000;
/** Accounts without a password confirm sensitive changes with a session created this recently. */
export const FRESH_AUTH_MS = 10 * 60_000;

export function sessionTtlMs(c: Context<AppEnv>): number {
  return (Number(c.env.SESSION_TTL_DAYS) || 30) * 86_400_000;
}

function isSecure(c: Context<AppEnv>): boolean {
  return new URL(c.req.url).protocol === 'https:';
}

export async function createSession(c: Context<AppEnv>, db: DB, userId: string, remember = true) {
  const token = randomToken();
  const ttl = remember ? sessionTtlMs(c) : SHORT_SESSION_MS;
  await db.insert(sessions).values({
    id: await sha256Hex(token),
    userId,
    expiresAt: now() + ttl,
    remember,
    userAgent: c.req.header('user-agent')?.slice(0, 200) ?? null,
    createdAt: now(),
  });
  setCookie(c, SESSION_COOKIE, token, {
    httpOnly: true,
    secure: isSecure(c),
    sameSite: 'Lax',
    path: '/',
    ...(remember && { maxAge: Math.floor(ttl / 1000) }),
  });
}

export async function destroySession(c: Context<AppEnv>, db: DB) {
  const token = getCookie(c, SESSION_COOKIE);
  if (token) await db.delete(sessions).where(eq(sessions.id, await sha256Hex(token)));
  deleteCookie(c, SESSION_COOKIE, { path: '/', secure: isSecure(c) });
}

/**
 * Revokes every session of the user (including the current one) and issues a fresh session
 * on this request, keeping its "Remember me" choice. Used after credential changes.
 */
export async function rotateSessions(c: Context<AppEnv>, db: DB, userId: string) {
  await db.delete(sessions).where(eq(sessions.userId, userId));
  await createSession(c, db, userId, c.get('sessionRemember') ?? true);
}

export async function refreshCookie(c: Context<AppEnv>, token: string) {
  setCookie(c, SESSION_COOKIE, token, {
    httpOnly: true,
    secure: isSecure(c),
    sameSite: 'Lax',
    path: '/',
    maxAge: Math.floor(sessionTtlMs(c) / 1000),
  });
}
