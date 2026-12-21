import type { DrizzleD1Database } from 'drizzle-orm/d1';
import type * as schema from './db/schema';

export type DB = DrizzleD1Database<typeof schema>;

export type Bindings = {
  DB: D1Database;
  ASSETS: Fetcher;
  /** Optional Workers AI binding. Only explicit submitted-answer requests use it. */
  AI?: {run(model:string,input:Record<string,unknown>):Promise<unknown>};
  INTERVIEW_AI_MODEL?: string;
  INTERVIEW_ASR_MODEL?: string;
  SESSION_TTL_DAYS?: string;
  /** Daily D1 rows_read hard cap for this Worker (account free tier is 5M shared). */
  D1_DAILY_ROWS_READ_LIMIT?: string;
  APP_URL?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  GITHUB_CLIENT_ID?: string;
  GITHUB_CLIENT_SECRET?: string;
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
