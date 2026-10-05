import type { Context } from 'hono';
import type { AppEnv } from '../env';
import { sha256Hex } from './crypto';
import { tooManyRequests } from './http';

/**
 * D1-backed fixed-window rate limiter. Counters live in `rate_limits`, so limits hold across
 * isolates and colos (no in-memory state). Subjects (emails, IPs, user ids) are hashed before
 * storage. Expired rows are swept by the hourly cron.
 */
export interface RateRule {
  /** Bucket prefix, e.g. `login:email`. */
  name: string;
  limit: number;
  windowSec: number;
}

export const AUTH_LIMITS = {
  /** Every login attempt from one IP, successful or not. */
  loginIp: { name: 'login:ip', limit: 20, windowSec: 15 * 60 },
  /** Failed logins for one email; cleared on a successful login. */
  loginEmail: { name: 'login:email', limit: 5, windowSec: 15 * 60 },
  signupIp: { name: 'signup:ip', limit: 5, windowSec: 60 * 60 },
  signupEmail: { name: 'signup:email', limit: 3, windowSec: 60 * 60 },
  /** Wrong current-password confirmations on account-security endpoints, per user. */
  reauthUser: { name: 'reauth:user', limit: 5, windowSec: 15 * 60 },
  /** Forgot-password requests per IP. */
  forgotIp: { name: 'forgot:ip', limit: 10, windowSec: 15 * 60 },
  /** Forgot-password requests per email (whether or not the account exists). */
  forgotEmail: { name: 'forgot:email', limit: 3, windowSec: 60 * 60 },
} satisfies Record<string, RateRule>;

export type RateResult = { allowed: boolean; count: number; retryAfterSec: number };

const bucketKey = async (rule: RateRule, subject: string) => `${rule.name}:${await sha256Hex(subject.toLowerCase())}`;

/** Counts one hit and reports whether the caller is still within the limit. */
export async function consume(db: D1Database, rule: RateRule, subject: string, nowMs = Date.now()): Promise<RateResult> {
  const resetAt = nowMs + rule.windowSec * 1000;
  const row = await db
    .prepare(
      `INSERT INTO rate_limits (key, count, reset_at) VALUES (?1, 1, ?2)
       ON CONFLICT(key) DO UPDATE SET
         count = CASE WHEN reset_at <= ?3 THEN 1 ELSE count + 1 END,
         reset_at = CASE WHEN reset_at <= ?3 THEN ?2 ELSE reset_at END
       RETURNING count, reset_at AS resetAt`,
    )
    .bind(await bucketKey(rule, subject), resetAt, nowMs)
    .first<{ count: number; resetAt: number }>();
  const count = row?.count ?? 1;
  const retryAfterSec = Math.max(1, Math.ceil(((row?.resetAt ?? resetAt) - nowMs) / 1000));
  return { allowed: count <= rule.limit, count, retryAfterSec };
}

/** Reports whether the subject is currently blocked, without counting a hit. */
export async function peek(db: D1Database, rule: RateRule, subject: string, nowMs = Date.now()): Promise<RateResult> {
  const row = await db
    .prepare('SELECT count, reset_at AS resetAt FROM rate_limits WHERE key = ? AND reset_at > ?')
    .bind(await bucketKey(rule, subject), nowMs)
    .first<{ count: number; resetAt: number }>();
  if (!row) return { allowed: true, count: 0, retryAfterSec: 0 };
  return {
    allowed: row.count < rule.limit,
    count: row.count,
    retryAfterSec: Math.max(1, Math.ceil((row.resetAt - nowMs) / 1000)),
  };
}

export async function resetLimit(db: D1Database, rule: RateRule, subject: string) {
  await db.prepare('DELETE FROM rate_limits WHERE key = ?').bind(await bucketKey(rule, subject)).run();
}

/** Counts a hit and throws 429 (with Retry-After) once the limit is exceeded. */
export async function enforce(db: D1Database, rule: RateRule, subject: string) {
  const r = await consume(db, rule, subject);
  if (!r.allowed) throw tooManyRequests(r.retryAfterSec);
}

/** Throws 429 if the subject is already over the limit; use with `consume` on failure only. */
export async function enforceNotBlocked(db: D1Database, rule: RateRule, subject: string) {
  const r = await peek(db, rule, subject);
  if (!r.allowed) throw tooManyRequests(r.retryAfterSec);
}

/** Cloudflare sets CF-Connecting-IP on every request at the edge; clients cannot override it. */
export const clientIp = (c: Context<AppEnv>) => c.req.header('cf-connecting-ip') ?? 'unknown';
