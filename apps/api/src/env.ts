import type { DrizzleD1Database } from 'drizzle-orm/d1';
import type * as schema from './db/schema';

export type DB = DrizzleD1Database<typeof schema>;

export type Bindings = {
  DB: D1Database;
  FILES: R2Bucket;
  ASSETS: Fetcher;
  SESSION_TTL_DAYS?: string;
  APP_URL?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  GITHUB_CLIENT_ID?: string;
  GITHUB_CLIENT_SECRET?: string;
  /** When "1", forgot-password responses include `resetUrl` (tests / trusted self-host only). */
  RETURN_RESET_TOKEN?: string;
  /** Resend API key for password-reset email delivery. */
  RESEND_API_KEY?: string;
  /** From address for Resend, e.g. `ProgressStack <noreply@yourdomain.com>`. */
  EMAIL_FROM?: string;
};

export type Variables = {
  db: DB;
  userId: string;
  tz: string;
  weekStart: 'monday' | 'sunday';
  /** SHA-256 of the session token (the `sessions.id`), never the raw token. */
  sessionId: string;
  sessionCreatedAt: number;
  sessionRemember: boolean;
};

export type AppEnv = { Bindings: Bindings; Variables: Variables };
