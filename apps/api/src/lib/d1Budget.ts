/**
 * Daily D1 rows_read budget for the free-tier account cap (5M/day shared).
 * ProgressStack hard-stops API/cron before burning the shared quota.
 *
 * Soft limit → skip scheduled jobs.
 * Hard limit → 503 API responses (health stays up).
 */
export const D1_ACCOUNT_DAILY_CAP = 5_000_000;
/** Default per-project hard cap — leaves ~1M headroom when Hisaab also uses 2M. */
export const D1_DEFAULT_HARD_LIMIT = 2_000_000;
/** Cron stops earlier so interactive traffic can still use the remainder. */
export const D1_DEFAULT_SOFT_LIMIT = 1_500_000;

const COUNTER_PREFIX = 'd1:rows_read:';
const ORIG = Symbol('d1BudgetOrig');

export type D1BudgetOptions = {
  hardLimit?: number;
  softLimit?: number;
};

export type D1BudgetSession<E extends { DB: D1Database; D1_DAILY_ROWS_READ_LIMIT?: string }> = {
  env: E;
  pending: number;
  hardLimit: number;
  softLimit: number;
  flush: () => Promise<void>;
  getUsage: () => Promise<number>;
  isOverHardLimit: () => Promise<boolean>;
  isOverSoftLimit: () => Promise<boolean>;
};

const utcDay = (nowMs = Date.now()) => new Date(nowMs).toISOString().slice(0, 10);

const endOfUtcDayMs = (nowMs = Date.now()) => {
  const d = new Date(nowMs);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1);
};

const parseLimit = (raw: string | undefined, fallback: number) => {
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : fallback;
};

export function resolveLimits(env: { D1_DAILY_ROWS_READ_LIMIT?: string }, opts?: D1BudgetOptions) {
  const hardLimit = opts?.hardLimit ?? parseLimit(env.D1_DAILY_ROWS_READ_LIMIT, D1_DEFAULT_HARD_LIMIT);
  const softLimit = opts?.softLimit ?? Math.min(D1_DEFAULT_SOFT_LIMIT, Math.floor(hardLimit * 0.75));
  return { hardLimit, softLimit };
}

async function readCounter(db: D1Database, nowMs = Date.now()) {
  const row = await db
    .prepare('SELECT count FROM rate_limits WHERE key = ? AND reset_at > ?')
    .bind(`${COUNTER_PREFIX}${utcDay(nowMs)}`, nowMs)
    .first<{ count: number }>();
  return row?.count ?? 0;
}

async function addCounter(db: D1Database, delta: number, nowMs = Date.now()) {
  if (delta <= 0) return;
  const key = `${COUNTER_PREFIX}${utcDay(nowMs)}`;
  const resetAt = endOfUtcDayMs(nowMs);
  await db
    .prepare(
      `INSERT INTO rate_limits (key, count, reset_at) VALUES (?1, ?2, ?3)
       ON CONFLICT(key) DO UPDATE SET
         count = CASE WHEN rate_limits.reset_at <= ?4 THEN excluded.count ELSE rate_limits.count + excluded.count END,
         reset_at = CASE WHEN rate_limits.reset_at <= ?4 THEN excluded.reset_at ELSE rate_limits.reset_at END`,
    )
    .bind(key, delta, resetAt, nowMs)
    .run();
}

function unwrapStmt(stmt: D1PreparedStatement): D1PreparedStatement {
  const orig = (stmt as D1PreparedStatement & { [ORIG]?: D1PreparedStatement })[ORIG];
  return orig ?? stmt;
}

function trackPrepared(stmt: D1PreparedStatement, sink: { add(n: number): void }): D1PreparedStatement {
  const wrapped = {
    [ORIG]: unwrapStmt(stmt),
    bind(...values: unknown[]) {
      return trackPrepared(unwrapStmt(stmt).bind(...values), sink);
    },
    async first<T = unknown>(colName?: string) {
      const result = await unwrapStmt(stmt).all<T>();
      sink.add(result.meta?.rows_read ?? 0);
      const row = result.results?.[0];
      if (row == null) return null;
      if (colName) return (row as Record<string, unknown>)[colName] as T;
      return row as T;
    },
    async run<T = Record<string, unknown>>() {
      const result = await unwrapStmt(stmt).run<T>();
      sink.add(result.meta?.rows_read ?? 0);
      return result;
    },
    async all<T = Record<string, unknown>>() {
      const result = await unwrapStmt(stmt).all<T>();
      sink.add(result.meta?.rows_read ?? 0);
      return result;
    },
    raw<T = unknown[]>(options?: { columnNames?: boolean }) {
      return options?.columnNames ? unwrapStmt(stmt).raw<T>({ columnNames: true }) : unwrapStmt(stmt).raw<T>({ columnNames: false });
    },
  };
  return wrapped as unknown as D1PreparedStatement;
}

export function trackD1(db: D1Database, sink: { add(n: number): void }): D1Database {
  return {
    prepare(query: string) {
      return trackPrepared(db.prepare(query), sink);
    },
    async batch<T = unknown>(statements: D1PreparedStatement[]) {
      const results = await db.batch<T>(statements.map(unwrapStmt));
      for (const result of results) sink.add(result.meta?.rows_read ?? 0);
      return results;
    },
    async exec(query: string) {
      return db.exec(query);
    },
    withSession(constraintOrBookmark?: D1SessionBookmark | D1SessionConstraint) {
      return trackD1(db.withSession(constraintOrBookmark) as unknown as D1Database, sink) as unknown as D1DatabaseSession;
    },
  } as D1Database;
}

export function attachD1Budget<E extends { DB: D1Database; D1_DAILY_ROWS_READ_LIMIT?: string }>(
  env: E,
  opts?: D1BudgetOptions,
): D1BudgetSession<E> {
  const { hardLimit, softLimit } = resolveLimits(env, opts);
  const rawDb = env.DB;
  let pending = 0;
  const sink = { add(n: number) { if (n > 0) pending += n; } };
  const tracked = trackD1(rawDb, sink);
  const session: D1BudgetSession<E> = {
    env: { ...env, DB: tracked },
    get pending() {
      return pending;
    },
    hardLimit,
    softLimit,
    async flush() {
      const delta = pending;
      pending = 0;
      await addCounter(rawDb, delta);
    },
    getUsage: () => readCounter(rawDb),
    async isOverHardLimit() {
      return (await readCounter(rawDb)) >= hardLimit;
    },
    async isOverSoftLimit() {
      return (await readCounter(rawDb)) >= softLimit;
    },
  };
  return session;
}

export function d1BudgetRetryAfterSec(nowMs = Date.now()) {
  return Math.max(1, Math.ceil((endOfUtcDayMs(nowMs) - nowMs) / 1000));
}

export function isD1BudgetExemptPath(pathname: string) {
  return pathname === '/api/health' || pathname === '/health' || !pathname.startsWith('/api/');
}
