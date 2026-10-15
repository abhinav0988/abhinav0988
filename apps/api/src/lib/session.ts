import type { Context } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { eq } from 'drizzle-orm';
import { sessions } from '../db/schema';
import type { AppEnv, DB } from '../env';
import { randomToken, sha256Hex } from './crypto';
import { now } from './http';

export const SESSION_COOKIE = 'ps_session';
/** Native clients (mobile) send this header to receive the session token in the body instead of a cookie. */
export const AUTH_MODE_HEADER = 'x-auth-mode';

/** Server-side lifetime of sessions created without "Remember me"; their cookie also ends with the browser session. */
const SHORT_SESSION_MS = 86_400_000;
/** Absolute cap on any session, however often it is refreshed. */
export const SESSION_MAX_AGE_MS = 90 * 86_400_000;
/** Accounts without a password confirm sensitive changes with a session created this recently. */
export const FRESH_AUTH_MS = 10 * 60_000;

const BEARER_RE = /^Bearer ([A-Za-z0-9_-]{20,200})$/;

export function sessionTtlMs(c: Context<AppEnv>): number {
  return (Number(c.env.SESSION_TTL_DAYS) || 30) * 86_400_000;
}

function isSecure(c: Context<AppEnv>): boolean {
  return new URL(c.req.url).protocol === 'https:';
}

function bearerToken(c: Context<AppEnv>): string | null {
  return c.req.header('authorization')?.match(BEARER_RE)?.[1] ?? null;
}

/** True when the client authenticates with a bearer token rather than the session cookie. */
export function usesTokenAuth(c: Context<AppEnv>): boolean {
  return c.req.header(AUTH_MODE_HEADER) === 'token' || bearerToken(c) !== null;
}

/** The raw session token: the bearer token for native clients, otherwise the cookie. */
export function sessionToken(c: Context<AppEnv>): string | null {
  return bearerToken(c) ?? getCookie(c, SESSION_COOKIE) ?? null;
}

/**
 * Creates a session. Browsers get it as an httpOnly cookie; token-mode clients get the raw
 * token returned so the route can put it in the response body (never both).
 */
export async function createSession(c: Context<AppEnv>, db: DB, userId: string, remember = true): Promise<string | undefined> {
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
  if (usesTokenAuth(c)) return token;
  setCookie(c, SESSION_COOKIE, token, {
    httpOnly: true,
    secure: isSecure(c),
    sameSite: 'Lax',
    path: '/',
    ...(remember && { maxAge: Math.floor(ttl / 1000) }),
  });
  return undefined;
}

export async function destroySession(c: Context<AppEnv>, db: DB) {
  const token = sessionToken(c);
  if (token) await db.delete(sessions).where(eq(sessions.id, await sha256Hex(token)));
  if (!usesTokenAuth(c)) deleteCookie(c, SESSION_COOKIE, { path: '/', secure: isSecure(c) });
}

/**
 * Revokes every session of the user (including the current one) and issues a fresh session
 * on this request, keeping its "Remember me" choice. Used after credential changes.
 * Returns the new token for token-mode clients.
 */
export async function rotateSessions(c: Context<AppEnv>, db: DB, userId: string) {
  await db.delete(sessions).where(eq(sessions.userId, userId));
  return createSession(c, db, userId, c.get('sessionRemember') ?? true);
}

export async function refreshCookie(c: Context<AppEnv>, token: string) {
  if (usesTokenAuth(c)) return;
  setCookie(c, SESSION_COOKIE, token, {
    httpOnly: true,
    secure: isSecure(c),
    sameSite: 'Lax',
    path: '/',
    maxAge: Math.floor(sessionTtlMs(c) / 1000),
  });
}
