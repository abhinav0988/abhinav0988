import { Hono } from 'hono';
import { inArray } from 'drizzle-orm';
import { dailyLogSchema, dailyLogUpdateSchema, labelOf } from '@progressstack/shared';
import { companies, dailyLogs, studyTopics } from '../db/schema';
import type { AppEnv } from '../env';
import { getOwned, registerCrud, type Ctx, type Row } from '../lib/crud';
import { minutesBetween } from '../lib/dates';
import { badRequest, chunk } from '../lib/http';

export const dailyLogRoutes = new Hono<AppEnv>();

async function withNames(c: Ctx, rows: Row[]): Promise<Row[]> {
  const db = c.get('db');
  const topicIds = [...new Set(rows.map((r) => r.topicId).filter(Boolean))] as string[];
  const companyIds = [...new Set(rows.map((r) => r.companyId).filter(Boolean))] as string[];
  const topicNames = new Map<string, string>();
  const companyNames = new Map<string, string>();
  for (const part of chunk(topicIds)) {
    for (const t of await db.select({ id: studyTopics.id, name: studyTopics.name }).from(studyTopics).where(inArray(studyTopics.id, part)))
      topicNames.set(t.id, t.name);
  }
  for (const part of chunk(companyIds)) {
    for (const co of await db.select({ id: companies.id, name: companies.name }).from(companies).where(inArray(companies.id, part)))
      companyNames.set(co.id, co.name);
  }
  return rows.map((r) => ({
    ...r,
    topicName: r.topicId ? (topicNames.get(r.topicId) ?? null) : null,
    companyName: r.companyId ? (companyNames.get(r.companyId) ?? null) : null,
  }));
}

registerCrud(dailyLogRoutes, {
  table: dailyLogs,
  entityType: 'daily_log',
  noun: 'log',
  createSchema: dailyLogSchema,
  updateSchema: dailyLogUpdateSchema,
  filters: { logDate: dailyLogs.logDate, category: dailyLogs.category, topicId: dailyLogs.topicId },
  boolFilters: { important: dailyLogs.important },
  searchColumns: [dailyLogs.description],
  dateColumn: dailyLogs.logDate,
  sorts: { date: dailyLogs.logDate, start: dailyLogs.startTime },
  defaultSort: 'date',
  taggable: true,
  titleOf: (r) => `${labelOf(r.category)}: ${r.description.slice(0, 60)}`,
  createdSummary: (r) =>
    r.category === 'study'
      ? `Study session completed - ${Math.round(r.durationMin)} min${r.topicName ? ` (${r.topicName})` : ''}`
      : `Logged ${labelOf(r.category)} - ${r.durationMin} min`,
  searchBody: (r) => r.description,
  async prepare(c, data, existing) {
    const d = data as Row;
    if (d.topicId) await getOwned(c, studyTopics, d.topicId, 'study topic');
    if (d.companyId) await getOwned(c, companies, d.companyId, 'company');
    const start = d.startTime ?? existing?.startTime;
    const end = d.endTime ?? existing?.endTime;
    const out: Record<string, unknown> = { ...d };
    if (d.startTime || d.endTime || !existing) {
      const duration = minutesBetween(start, end);
      if (duration <= 0) throw badRequest('End time must be after start time');
      out.durationMin = duration;
    }
    return out;
  },
  enrich: withNames,
});
