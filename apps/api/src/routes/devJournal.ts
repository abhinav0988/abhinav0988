import { Hono } from 'hono';
import { and, eq, inArray, sql } from 'drizzle-orm';
import { z } from 'zod';
import {
  codeChangeSchema,
  codeChangeUpdateSchema,
  journalEntrySchema,
  journalEntryUpdateSchema,
  microserviceSchema,
  microserviceUpdateSchema,
  weakPointSchema,
  weakPointUpdateSchema,
} from '@progressstack/shared';
import { codeChangeFiles, codeChanges, journalEntries, journalItems, microservices, weakPoints } from '../db/schema';
import type { AppEnv } from '../env';
import { getOwned, registerCrud, type Ctx, type Row } from '../lib/crud';
import { chunk, defined, newId, notFound, validate } from '../lib/http';

// ---------- Microservices ----------
export const microserviceRoutes = new Hono<AppEnv>();
registerCrud(microserviceRoutes, {
  table: microservices,
  entityType: 'microservice',
  noun: 'microservice',
  createSchema: microserviceSchema,
  updateSchema: microserviceUpdateSchema,
  searchColumns: [microservices.name],
  sorts: { name: microservices.name },
  defaultSort: 'name',
  defaultDir: 'asc',
  titleOf: (r) => r.name,
  async enrich(c, rows) {
    const counts = new Map<string, number>();
    for (const part of chunk(rows.map((r) => r.id))) {
      if (!part.length) continue;
      const res = await c
        .get('db')
        .select({ id: codeChanges.microserviceId, n: sql<number>`COUNT(*)` })
        .from(codeChanges)
        .where(inArray(codeChanges.microserviceId, part))
        .groupBy(codeChanges.microserviceId);
      for (const r of res) counts.set(r.id, r.n);
    }
    return rows.map((r) => ({ ...r, changeCount: counts.get(r.id) ?? 0 }));
  },
});

// ---------- Code changes ----------
export async function withCodeChangeDetails(c: Ctx, rows: Row[]): Promise<Row[]> {
  const db = c.get('db');
  const files = new Map<string, Row[]>();
  const services = new Map<string, string>();
  for (const part of chunk(rows.map((r) => r.id))) {
    if (!part.length) continue;
    for (const f of await db.select().from(codeChangeFiles).where(inArray(codeChangeFiles.codeChangeId, part)))
      files.set(f.codeChangeId, [...(files.get(f.codeChangeId) ?? []), f]);
  }
  for (const part of chunk([...new Set(rows.map((r) => r.microserviceId as string))])) {
    if (!part.length) continue;
    for (const m of await db.select({ id: microservices.id, name: microservices.name }).from(microservices).where(inArray(microservices.id, part)))
      services.set(m.id, m.name);
  }
  return rows.map((r) => ({ ...r, microserviceName: services.get(r.microserviceId) ?? '', files: files.get(r.id) ?? [] }));
}

async function replaceFiles(c: Ctx, codeChangeId: string, files: z.infer<typeof codeChangeSchema>['files']) {
  const db = c.get('db');
  await db.delete(codeChangeFiles).where(eq(codeChangeFiles.codeChangeId, codeChangeId));
  if (files?.length) {
    await db.insert(codeChangeFiles).values(
      files.map((f) => ({
        id: newId(),
        codeChangeId,
        path: f.path,
        additions: f.additions ?? null,
        deletions: f.deletions ?? null,
        note: f.note ?? null,
      })),
    );
  }
}

export const codeChangeRoutes = new Hono<AppEnv>();

codeChangeRoutes.get('/stats', async (c) => {
  const userId = c.get('userId');
  const DB = c.env.DB;
  const [byService, byEnv, byStatus] = await DB.batch([
    DB.prepare(
      `SELECT ms.name, COUNT(*) AS n FROM code_changes cc JOIN microservices ms ON ms.id = cc.microservice_id
       WHERE cc.user_id = ? GROUP BY ms.id ORDER BY n DESC`,
    ).bind(userId),
    DB.prepare('SELECT environment, COUNT(*) AS n FROM code_changes WHERE user_id = ? GROUP BY environment').bind(userId),
    DB.prepare('SELECT status, COUNT(*) AS n FROM code_changes WHERE user_id = ? GROUP BY status').bind(userId),
  ]);
  return c.json({ byService: byService.results, byEnvironment: byEnv.results, byStatus: byStatus.results });
});

registerCrud(codeChangeRoutes, {
  table: codeChanges,
  entityType: 'code_change',
  noun: 'code change',
  createSchema: codeChangeSchema,
  updateSchema: codeChangeUpdateSchema,
  filters: {
    microserviceId: codeChanges.microserviceId,
    environment: codeChanges.environment,
    status: codeChanges.status,
    changeType: codeChanges.changeType,
  },
  searchColumns: [codeChanges.purpose, codeChanges.ticket, codeChanges.commitRef],
  dateColumn: codeChanges.changedAt,
  sorts: { changed: codeChanges.changedAt, status: codeChanges.status },
  defaultSort: 'changed',
  titleOf: (r) => `${r.microserviceName ?? ''}: ${r.purpose}`,
  createdSummary: (r) => `Logged code change in ${r.microserviceName} (${String(r.environment).toUpperCase()})`,
  searchBody: (r) => [r.ticket, r.commitRef, ...(r.files ?? []).map((f: Row) => f.path)].filter(Boolean).join(' '),
  async prepare(c, data) {
    const { files, ...rest } = data as { files?: Row[] } & Row;
    if (rest.microserviceId) await getOwned(c, microservices, rest.microserviceId, 'microservice');
    if (files) {
      rest.additions = files.reduce((s: number, f: Row) => s + (f.additions ?? 0), 0);
      rest.deletions = files.reduce((s: number, f: Row) => s + (f.deletions ?? 0), 0);
    }
    return rest;
  },
  async afterCreate(c, row, input) {
    await replaceFiles(c, row.id, (input as Row).files);
  },
  async afterUpdate(c, row, _existing, input) {
    if ((input as Row).files !== undefined) await replaceFiles(c, row.id, (input as Row).files);
  },
  enrich: withCodeChangeDetails,
});

// ---------- Journal ----------
async function withJournalDetails(c: Ctx, rows: Row[]): Promise<Row[]> {
  const db = c.get('db');
  const items = new Map<string, Row[]>();
  for (const part of chunk(rows.map((r) => r.id))) {
    if (!part.length) continue;
    for (const i of await db.select().from(journalItems).where(inArray(journalItems.entryId, part)))
      items.set(i.entryId, [...(items.get(i.entryId) ?? []), i]);
  }
  const changeIds = [...new Set(rows.map((r) => r.codeChangeId).filter(Boolean))] as string[];
  const changes = new Map<string, Row>();
  for (const part of chunk(changeIds)) {
    const found = await db.select().from(codeChanges).where(inArray(codeChanges.id, part));
    for (const cc of await withCodeChangeDetails(c, found as Row[])) changes.set(cc.id, cc);
  }
  return rows.map((r) => ({
    ...r,
    items: items.get(r.id) ?? [],
    codeChange: r.codeChangeId ? (changes.get(r.codeChangeId) ?? null) : null,
  }));
}

async function replaceItems(c: Ctx, entryId: string, list: z.infer<typeof journalEntrySchema>['items']) {
  const db = c.get('db');
  await db.delete(journalItems).where(eq(journalItems.entryId, entryId));
  if (list?.length) {
    await db.insert(journalItems).values(
      list.map((i) => ({ id: newId(), entryId, kind: i.kind, text: i.text, done: i.done ?? false, dueDate: i.dueDate ?? null })),
    );
  }
}

export const journalRoutes = new Hono<AppEnv>();

journalRoutes.get('/stats', async (c) => {
  const from = c.req.query('from');
  const to = c.req.query('to');
  if (!from || !to) return c.json({ daily: [], byCategory: [] });
  const userId = c.get('userId');
  const DB = c.env.DB;
  const [daily, byCategory] = await DB.batch([
    DB.prepare(
      'SELECT entry_date AS date, category, COUNT(*) AS n FROM journal_entries WHERE user_id = ? AND entry_date BETWEEN ? AND ? GROUP BY entry_date, category',
    ).bind(userId, from, to),
    DB.prepare(
      'SELECT category, COUNT(*) AS n FROM journal_entries WHERE user_id = ? AND entry_date BETWEEN ? AND ? GROUP BY category',
    ).bind(userId, from, to),
  ]);
  return c.json({ daily: daily.results, byCategory: byCategory.results });
});

journalRoutes.patch(
  '/items/:iid',
  validate('json', z.object({ done: z.boolean().optional(), text: z.string().trim().min(1).max(500).optional() })),
  async (c) => {
    const db = c.get('db');
    const [found] = await db
      .select({ item: journalItems })
      .from(journalItems)
      .innerJoin(journalEntries, eq(journalEntries.id, journalItems.entryId))
      .where(and(eq(journalItems.id, c.req.param('iid')), eq(journalEntries.userId, c.get('userId'))));
    if (!found) throw notFound('Journal item');
    const data = defined(c.req.valid('json'));
    if (!Object.keys(data).length) return c.json(found.item);
    const [row] = await db.update(journalItems).set(data).where(eq(journalItems.id, found.item.id)).returning();
    return c.json(row);
  },
);

registerCrud(journalRoutes, {
  table: journalEntries,
  entityType: 'journal_entry',
  noun: 'journal entry',
  createSchema: journalEntrySchema,
  updateSchema: journalEntryUpdateSchema,
  filters: { category: journalEntries.category, entryDate: journalEntries.entryDate, mood: journalEntries.mood },
  searchColumns: [journalEntries.title, journalEntries.body],
  dateColumn: journalEntries.entryDate,
  sorts: { date: journalEntries.entryDate, created: journalEntries.createdAt },
  defaultSort: 'date',
  taggable: true,
  titleOf: (r) => r.title,
  createdSummary: (r) => `Wrote journal - ${r.title}`,
  searchBody: (r) => [r.body, ...(r.items ?? []).map((i: Row) => i.text)].filter(Boolean).join(' '),
  async prepare(c, data) {
    const { items: _items, ...rest } = data as { items?: Row[] } & Row;
    if (rest.codeChangeId) await getOwned(c, codeChanges, rest.codeChangeId, 'code change');
    return rest;
  },
  async afterCreate(c, row, input) {
    await replaceItems(c, row.id, (input as Row).items);
  },
  async afterUpdate(c, row, _existing, input) {
    if ((input as Row).items !== undefined) await replaceItems(c, row.id, (input as Row).items);
  },
  enrich: withJournalDetails,
});

// ---------- Weak points ----------
export const weakPointRoutes = new Hono<AppEnv>();
registerCrud(weakPointRoutes, {
  table: weakPoints,
  entityType: 'weak_point',
  noun: 'weak point',
  createSchema: weakPointSchema,
  updateSchema: weakPointUpdateSchema,
  filters: { status: weakPoints.status },
  searchColumns: [weakPoints.title, weakPoints.description],
  sorts: { created: weakPoints.createdAt, progress: weakPoints.progress },
  defaultSort: 'created',
  defaultDir: 'asc',
  titleOf: (r) => r.title,
});
