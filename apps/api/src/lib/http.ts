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
