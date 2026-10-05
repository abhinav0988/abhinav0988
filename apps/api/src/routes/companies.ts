import { Hono } from 'hono';
import { companySchema } from '@progressstack/shared';
import { companies } from '../db/schema';
import type { AppEnv } from '../env';
import { registerCrud } from '../lib/crud';
import { assertOwnFileKey, parsePaging } from '../lib/http';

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
});
