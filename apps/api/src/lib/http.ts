import { zValidator } from '@hono/zod-validator';
import { HTTPException } from 'hono/http-exception';
import type { ValidationTargets } from 'hono';
import type { ZodTypeAny } from 'zod';

export const newId = () => crypto.randomUUID();
export const now = () => Date.now();

export const notFound = (what = 'Resource') => new HTTPException(404, { message: `${what} not found` });
export const badRequest = (message: string) => new HTTPException(400, { message });
export const conflict = (message: string) => new HTTPException(409, { message });
export const unauthorized = (message = 'Not authenticated') => new HTTPException(401, { message });

/** 400 shaped like `validate()` output so forms can show the message next to the field. */
export function fieldError(field: string, message: string, status: 400 | 409 = 400) {
  const body = JSON.stringify({ error: message, fields: { [field]: [message] }, formErrors: [] });
  return new HTTPException(status, {
    message,
    res: new Response(body, { status, headers: { 'Content-Type': 'application/json' } }),
  });
}

/** 403 telling a password-less (OAuth-only) account to sign in again before a sensitive change. */
export function reauthRequired() {
  const message = 'For your security, sign in again with your connected account, then retry within 10 minutes.';
  return new HTTPException(403, {
    message,
    res: new Response(JSON.stringify({ error: message, code: 'reauth_required' }), {
      status: 403,
      headers: { 'Content-Type': 'application/json' },
    }),
  });
}

export function tooManyRequests(retryAfterSec: number) {
  const minutes = Math.ceil(retryAfterSec / 60);
  const message = `Too many attempts. Try again in ${minutes} minute${minutes === 1 ? '' : 's'}.`;
  return new HTTPException(429, {
    message,
    res: new Response(JSON.stringify({ error: message, retryAfter: retryAfterSec }), {
      status: 429,
      headers: { 'Content-Type': 'application/json', 'Retry-After': String(retryAfterSec) },
    }),
  });
}

/**
 * Re-checks a start/end pair after merging a partial update with the stored row,
 * since the shared schema can only compare fields present in the same payload.
 */
export function assertOrdered(
  merged: Record<string, unknown>,
  startKey: string,
  endKey: string,
  message: string,
) {
  const start = merged[startKey];
  const end = merged[endKey];
  if (start == null || end == null) return;
  if ((start as string | number) > (end as string | number)) throw fieldError(endKey, message);
}

/** Uploaded file keys are namespaced `${userId}/...`; reject references to anyone else's objects. */
export function assertOwnFileKey(userId: string, key: unknown, field: string) {
  if (typeof key === 'string' && key && !key.startsWith(`${userId}/`)) throw fieldError(field, 'Invalid file reference');
}

/** zValidator that returns a consistent `{ error, fields }` 400 payload. */
export const validate = <T extends ZodTypeAny, Target extends keyof ValidationTargets>(target: Target, schema: T) =>
  zValidator(target, schema, (result, c) => {
    if (!result.success) {
      const flat = result.error.flatten();
      return c.json({ error: 'Validation failed', fields: flat.fieldErrors, formErrors: flat.formErrors }, 400);
    }
  });

export function parsePaging(query: Record<string, string | undefined>) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(500, Math.max(1, Number(query.limit) || 50));
  return { page, limit, offset: (page - 1) * limit };
}

/** Drops keys whose value is undefined so partial updates never overwrite columns. */
export function defined<T extends Record<string, unknown>>(obj: T): Partial<T> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) if (v !== undefined) out[k] = v;
  return out as Partial<T>;
}

export function chunk<T>(arr: T[], size = 90): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}
