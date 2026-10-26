import type { Context, Hono } from 'hono';
import { and, asc, count, desc, eq, gte, inArray, like, lte, or, sql, type AnyColumn, type SQL } from 'drizzle-orm';
import type { ZodTypeAny } from 'zod';
import type { AppEnv } from '../env';
import { logActivity } from './activity';
import { conflict, defined, newId, notFound, now, parsePaging, validate } from './http';
import { indexEntity, removeFromIndex } from './search';
import { attachTags, clearTags, setTags } from './tags';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Row = Record<string, any> & { id: string };
export type Ctx = Context<AppEnv>;

export interface CrudOptions {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  table: any;
  entityType: string;
  noun: string;
  createSchema: ZodTypeAny;
  updateSchema: ZodTypeAny;
  /** `?key=a,b` exact / IN filters. */
  filters?: Record<string, AnyColumn>;
  /** `?key=true|false` filters. */
  boolFilters?: Record<string, AnyColumn>;
  /** Columns matched with LIKE for `?q=`. */
  searchColumns?: AnyColumn[];
  /** Column used by `?from=&to=` (YYYY-MM-DD text or epoch ms). */
  dateColumn?: AnyColumn;
  sorts: Record<string, AnyColumn>;
  defaultSort: string;
  defaultDir?: 'asc' | 'desc';
  taggable?: boolean;
  hasUpdatedAt?: boolean;
  /** Optional version compare-and-swap for contracts that accept a version field. */
  versionColumn?: AnyColumn;
  /** Set false when the router registers its own `GET /`. */
  list?: boolean;
  titleOf: (row: Row) => string;
  /** Activity feed text for creates; receives the enriched row. */
  createdSummary?: (row: Row) => string;
  /** When set, rows are kept in the FTS5 search index. */
  searchBody?: (row: Row) => string;
  prepare?: (c: Ctx, data: Row | Record<string, unknown>, existing?: Row) => Promise<Record<string, unknown>> | Record<string, unknown>;
  enrich?: (c: Ctx, rows: Row[]) => Promise<Row[]>;
  afterCreate?: (c: Ctx, row: Row, input: Record<string, unknown>) => Promise<void>;
  afterUpdate?: (c: Ctx, row: Row, existing: Row, input: Record<string, unknown>) => Promise<void>;
  /** Runs before the row is deleted (cascades have not run yet). */
  beforeDelete?: (c: Ctx, existing: Row) => Promise<void>;
  afterDelete?: (c: Ctx, existing: Row) => Promise<void>;
}

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const coerceParam = (v: string) => (/^\d{10,}$/.test(v) ? Number(v) : v);

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function getOwned(c: Ctx, table: any, id: string, noun = 'resource'): Promise<Row> {
  const [row] = await c
    .get('db')
    .select()
    .from(table)
    .where(and(eq(table.id, id), eq(table.userId, c.get('userId'))))
    .limit(1);
  if (!row) throw notFound(capitalize(noun));
  return row as Row;
}

export function registerCrud(router: Hono<AppEnv>, o: CrudOptions) {
  const t = o.table;

  const finalize = async (c: Ctx, rows: Row[]): Promise<Row[]> => {
    let out = rows;
    if (o.taggable) out = await attachTags(c.get('db'), o.entityType, out);
    if (o.enrich) out = await o.enrich(c, out);
    return out;
  };

  const reindex = async (c: Ctx, row: Row) => {
    if (o.searchBody) await indexEntity(c.env.DB, c.get('userId'), o.entityType, row.id, o.titleOf(row), o.searchBody(row));
  };

  if (o.list !== false) {
    router.get('/', async (c) => {
      const q = c.req.query();
      const userId = c.get('userId');
      const conds: SQL[] = [eq(t.userId, userId)];

      for (const [key, col] of Object.entries(o.filters ?? {})) {
        const v = q[key];
        if (!v) continue;
        const values = v.split(',');
        conds.push(values.length > 1 ? inArray(col, values) : eq(col, v));
      }
      for (const [key, col] of Object.entries(o.boolFilters ?? {})) {
        if (q[key] === 'true' || q[key] === 'false') conds.push(eq(col, q[key] === 'true'));
      }
      if (q.q && o.searchColumns?.length) {
        conds.push(or(...o.searchColumns.map((col) => like(col, `%${q.q}%`)))!);
      }
      if (o.dateColumn) {
        if (q.from) conds.push(gte(o.dateColumn, coerceParam(q.from)));
        if (q.to) conds.push(lte(o.dateColumn, coerceParam(q.to)));
      }
      if (q.tag && o.taggable) {
        conds.push(
          sql`${t.id} IN (SELECT tg.entity_id FROM taggings tg JOIN tags ON tags.id = tg.tag_id
               WHERE tg.entity_type = ${o.entityType} AND tags.user_id = ${userId} AND tags.name = ${q.tag})`,
        );
      }

      const { page, limit, offset } = parsePaging(q);
      const sortCol = o.sorts[q.sort ?? ''] ?? o.sorts[o.defaultSort];
      const dir = (q.dir ?? o.defaultDir ?? 'desc') === 'asc' ? asc : desc;
      const where = and(...conds);
      const db = c.get('db');

      const [rows, [{ total }]] = await Promise.all([
        db.select().from(t).where(where).orderBy(dir(sortCol), desc(t.createdAt)).limit(limit).offset(offset),
        db.select({ total: count() }).from(t).where(where),
      ]);
      return c.json({ items: await finalize(c, rows as Row[]), total, page, limit });
    });
  }

  router.get('/:id', async (c) => {
    const row = await getOwned(c, t, c.req.param('id'), o.noun);
    const [out] = await finalize(c, [row]);
    return c.json(out);
  });

  router.post('/', validate('json', o.createSchema), async (c) => {
    const db = c.get('db');
    const userId = c.get('userId');
    const input = (c.req.valid as (t: 'json') => Record<string, unknown>)('json');
    const { tags: tagNames, ...rest } = input as { tags?: string[] } & Record<string, unknown>;

    const data = o.prepare ? await o.prepare(c, rest) : rest;
    const ts = now();
    const values = { ...data, id: newId(), userId, createdAt: ts, ...(o.hasUpdatedAt ? { updatedAt: ts } : {}) };
    const [row] = (await db.insert(t).values(values).returning()) as Row[];
    if (o.taggable && tagNames) await setTags(db, userId, o.entityType, row.id, tagNames);
    if (o.afterCreate) await o.afterCreate(c, row, input);
    const [out] = await finalize(c, [row]);
    const summary = o.createdSummary ? o.createdSummary(out) : `Added ${o.noun} "${o.titleOf(out)}"`;
    await logActivity(db, userId, 'created', summary, o.entityType, row.id);
    await reindex(c, out);
    return c.json(out, 201);
  });

  router.patch('/:id', validate('json', o.updateSchema), async (c) => {
    const db = c.get('db');
    const userId = c.get('userId');
    const existing = await getOwned(c, t, c.req.param('id'), o.noun);
    const input = (c.req.valid as (t: 'json') => Record<string, unknown>)('json');
    const { tags: tagNames, version, ...rest } = input as { tags?: string[]; version?: number } & Record<string, unknown>;
    if (o.versionColumn && version !== undefined && version !== existing.updatedAt) throw conflict('Record changed on another device. Refresh before retrying.');
    const data = defined(o.prepare ? await o.prepare(c, defined(rest), existing) : rest);

    let row = existing;
    if (Object.keys(data).length || o.hasUpdatedAt) {
      [row] = (await db
        .update(t)
        .set({ ...data, ...(o.hasUpdatedAt ? { updatedAt: Math.max(now(), Number(existing.updatedAt ?? 0) + 1) } : {}) })
        .where(and(eq(t.id, existing.id), eq(t.userId, userId), o.versionColumn && version !== undefined ? eq(o.versionColumn, version) : undefined))
        .returning()) as Row[];
    }
    if (!row) throw conflict('Record changed on another device. Refresh before retrying.');
    if (o.taggable && tagNames !== undefined) await setTags(db, userId, o.entityType, row.id, tagNames);
    if (o.afterUpdate) await o.afterUpdate(c, row, existing, input);
    const [out] = await finalize(c, [row]);
    await reindex(c, out);
    return c.json(out);
  });

  router.delete('/:id', async (c) => {
    const db = c.get('db');
    const userId = c.get('userId');
    const existing = await getOwned(c, t, c.req.param('id'), o.noun);
    const [full] = o.enrich ? await o.enrich(c, [existing]) : [existing];
    if (o.beforeDelete) await o.beforeDelete(c, existing);
    await db.delete(t).where(and(eq(t.id, existing.id), eq(t.userId, userId)));
    if (o.afterDelete) await o.afterDelete(c, existing);
    if (o.taggable) await clearTags(db, o.entityType, existing.id);
    if (o.searchBody) await removeFromIndex(c.env.DB, o.entityType, existing.id);
    await logActivity(db, userId, 'deleted', `Deleted ${o.noun} "${o.titleOf(full)}"`, o.entityType, existing.id);
    return c.json({ ok: true });
  });
}
