import { d1Files } from '../lib/fileStore';
import { Hono } from 'hono';
import { companySchema } from '@progressstack/shared';
import { applications, companies, interviews } from '../db/schema';
import type { AppEnv } from '../env';
import { registerCrud, type Ctx, type Row } from '../lib/crud';
import { assertOwnFileKey, parsePaging } from '../lib/http';
import { removeFromIndex } from '../lib/search';
import { clearTags } from '../lib/tags';
import { eq, inArray } from 'drizzle-orm';

export const companyRoutes = new Hono<AppEnv>();

const SORTS: Record<string, string> = {
  name: 'c.name',
  applied: "COALESCE(la.applied_date, '')",
  status: 'la.status',
  updated: 'c.updated_at',
};

/** Companies page: one row per company with its latest application and counts. */
companyRoutes.get('/', async (c) => {
  const q = c.req.query();
  const userId = c.get('userId');
  const { page, limit, offset } = parsePaging(q);
  const where: string[] = ['c.user_id = ?1'];
  const params: unknown[] = [userId];
  if (q.q) {
    params.push(`%${q.q}%`);
    where.push(`(c.name LIKE ?${params.length} OR la.role LIKE ?${params.length} OR la.location LIKE ?${params.length})`);
  }
  if (q.status) {
    const statuses = q.status.split(',');
    const placeholders = statuses.map((s) => {
      params.push(s);
      return `?${params.length}`;
    });
    where.push(`la.status IN (${placeholders.join(',')})`);
  }
  const sort = SORTS[q.sort ?? ''] ?? SORTS.applied;
  const dir = q.dir === 'asc' ? 'ASC' : 'DESC';

  const base = `
    FROM companies c
    LEFT JOIN applications la ON la.id = (
      SELECT a.id FROM applications a WHERE a.company_id = c.id
      ORDER BY COALESCE(a.applied_date, '') DESC, a.created_at DESC LIMIT 1)
    WHERE ${where.join(' AND ')}`;

  const [rows, totalRow] = await Promise.all([
    c.env.DB.prepare(
      `SELECT c.id, c.name, c.logo_key AS logoKey, c.website, c.industry, c.size, c.notes,
              c.created_at AS createdAt, c.updated_at AS updatedAt,
              la.id AS latestApplicationId, la.status AS latestStatus, la.role AS latestRole,
              la.location AS latestLocation, la.applied_date AS latestAppliedDate,
              la.next_step AS nextStep, la.next_step_date AS nextStepDate, la.progress AS progress,
              (SELECT COUNT(*) FROM applications a WHERE a.company_id = c.id) AS applicationCount,
              (SELECT COUNT(*) FROM interviews i JOIN applications a ON a.id = i.application_id WHERE a.company_id = c.id) AS interviewCount,
              (SELECT COUNT(*) FROM applications a WHERE a.company_id = c.id AND a.status IN ('offer','selected')) AS offerCount
       ${base}
       ORDER BY ${sort} ${dir}, c.created_at DESC
       LIMIT ${limit} OFFSET ${offset}`,
    )
      .bind(...params)
      .all(),
    c.env.DB.prepare(`SELECT COUNT(*) AS total ${base}`)
      .bind(...params)
      .first<{ total: number }>(),
  ]);

  return c.json({ items: rows.results, total: totalRow?.total ?? 0, page, limit });
});

/** Cleans FTS/taggings for cascaded apps/interviews and deletes the company logo from R2. */
async function cleanupCompanyCascade(c: Ctx, company: Row) {
  const db = c.get('db');
  const apps = await db.select({ id: applications.id }).from(applications).where(eq(applications.companyId, company.id));
  const appIds = apps.map((a) => a.id);
  let interviewIds: string[] = [];
  if (appIds.length) {
    const ints = await db.select({ id: interviews.id }).from(interviews).where(inArray(interviews.applicationId, appIds));
    interviewIds = ints.map((i) => i.id);
  }
  for (const id of appIds) {
    await clearTags(db, 'application', id);
    await removeFromIndex(c.env.DB, 'application', id);
  }
  for (const id of interviewIds) {
    await clearTags(db, 'interview', id);
    await removeFromIndex(c.env.DB, 'interview', id);
  }
  if (company.logoKey) {
    try {
      await d1Files(c.env.DB).delete(company.logoKey);
    } catch {
      /* best-effort */
    }
  }
}

registerCrud(companyRoutes, {
  table: companies,
  entityType: 'company',
  noun: 'company',
  createSchema: companySchema,
  updateSchema: companySchema.partial(),
  sorts: { name: companies.name, created: companies.createdAt },
  defaultSort: 'name',
  hasUpdatedAt: true,
  list: false,
  titleOf: (r) => r.name,
  searchBody: (r) => [r.industry, r.website, r.notes].filter(Boolean).join(' '),
  prepare(c, data) {
    assertOwnFileKey(c.get('userId'), data.logoKey, 'logoKey');
    return data;
  },
  beforeDelete: cleanupCompanyCascade,
});
