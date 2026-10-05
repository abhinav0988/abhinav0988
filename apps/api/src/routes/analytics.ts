import { Hono } from 'hono';
import { and, eq, gte, lte } from 'drizzle-orm';
import { APPLICATION_STATUSES, isValidDate, labelOf } from '@progressstack/shared';
import { targets } from '../db/schema';
import type { AppEnv } from '../env';
import type { Ctx } from '../lib/crud';
import { addDays, daysBetween, localParts, paddedEpochRange, startOfWeek, todayIn } from '../lib/dates';
import { badRequest, notFound } from '../lib/http';
import { withTargetProgress } from './targets';

export const analyticsRoutes = new Hono<AppEnv>();

type R = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
type Range = { from: string; to: string; prevFrom: string; prevTo: string };

const FUNNEL = ['applied', 'oa', 'technical', 'hr', 'offer'] as const;
const stageRank = (s: string) => {
  if (s === 'selected') return FUNNEL.length; // selected counts as reaching every stage
  return FUNNEL.indexOf(s as (typeof FUNNEL)[number]) + 1;
};

function getRange(c: Ctx): Range {
  const today = todayIn(c.get('tz'));
  const to = c.req.query('to') ?? today;
  const from = c.req.query('from') ?? addDays(to, -29);
  if (!isValidDate(from) || !isValidDate(to) || from > to) throw badRequest('Invalid date range');
  const span = daysBetween(from, to) + 1;
  return { from, to, prevTo: addDays(from, -1), prevFrom: addDays(from, -span) };
}

const all = async (c: Ctx, query: string, ...params: unknown[]) =>
  (await c.env.DB.prepare(query).bind(...params).all<R>()).results;
const one = async (c: Ctx, query: string, ...params: unknown[]) => (await c.env.DB.prepare(query).bind(...params).first<R>()) ?? {};

async function periodKpis(c: Ctx, from: string, to: string) {
  const userId = c.get('userId');
  const [fromMs, toMs] = [Date.parse(`${from}T00:00:00Z`), Date.parse(`${addDays(to, 1)}T00:00:00Z`)];
  const [padFrom, padTo] = paddedEpochRange(from, to);
  const [apps, ints, events, study] = await Promise.all([
    one(c, `SELECT COUNT(DISTINCT company_id) AS n FROM applications WHERE user_id = ? AND status != 'wishlist' AND applied_date BETWEEN ? AND ?`, userId, from, to),
    all(c, `SELECT scheduled_at AS at FROM interviews WHERE user_id = ? AND status != 'cancelled' AND scheduled_at BETWEEN ? AND ?`, userId, padFrom, padTo),
    one(
      c,
      `SELECT COUNT(DISTINCT CASE WHEN to_status IN ('offer','selected') THEN application_id END) AS offers,
              COUNT(DISTINCT CASE WHEN to_status = 'rejected' THEN application_id END) AS rejections
       FROM application_events WHERE user_id = ? AND occurred_at BETWEEN ? AND ?`,
      userId,
      fromMs,
      toMs,
    ),
    one(c, `SELECT COALESCE(SUM(duration_min), 0) AS m FROM daily_logs WHERE user_id = ? AND category = 'study' AND log_date BETWEEN ? AND ?`, userId, from, to),
  ]);
  const tz = c.get('tz');
  const interviews = ints.filter((r) => {
    const d = localParts(r.at, tz).date;
    return d >= from && d <= to;
  }).length;

  const periodTargets = await withTargetProgress(
    c,
    await c
      .get('db')
      .select()
      .from(targets)
      .where(and(eq(targets.userId, userId), lte(targets.startDate, to), gte(targets.targetDate, from))),
  );
  const goalCompletion = periodTargets.length
    ? Math.round(
        (periodTargets.reduce((sum, t) => sum + Math.min(1, t.currentValue / t.targetValue), 0) / periodTargets.length) * 100,
      )
    : 0;

  return {
    companiesApplied: apps.n ?? 0,
    interviews,
    offers: events.offers ?? 0,
    rejections: events.rejections ?? 0,
    studyMinutes: study.m ?? 0,
    goalCompletion,
  };
}

async function applicationsInRange(c: Ctx, r: Range) {
  return all(
    c,
    `SELECT a.id, a.status, a.applied_date AS date, a.source, a.work_mode AS workMode, co.name AS company, co.id AS companyId
     FROM applications a JOIN companies co ON co.id = a.company_id
     WHERE a.user_id = ? AND a.status != 'wishlist' AND a.applied_date BETWEEN ? AND ?`,
    c.get('userId'),
    r.from,
    r.to,
  );
}

async function funnel(c: Ctx, apps: R[]) {
  const reached = new Map<string, number>();
  for (const a of apps) reached.set(a.id, Math.max(1, stageRank(a.status)));
  if (apps.length) {
    const events = await all(
      c,
      `SELECT application_id AS id, to_status AS status FROM application_events WHERE user_id = ? AND application_id IN (SELECT id FROM applications WHERE user_id = ? AND applied_date BETWEEN ? AND ?)`,
      c.get('userId'),
      c.get('userId'),
      apps.reduce((m, a) => (a.date < m ? a.date : m), apps[0].date),
      apps.reduce((m, a) => (a.date > m ? a.date : m), apps[0].date),
    );
    for (const e of events) {
      if (reached.has(e.id)) reached.set(e.id, Math.max(reached.get(e.id)!, stageRank(e.status)));
    }
  }
  const values = [...reached.values()];
  return FUNNEL.map((stage, i) => ({ stage, label: labelOf(stage), count: values.filter((v) => v >= i + 1).length }));
}

function statusCounts(apps: R[]) {
  const counts: Record<string, number> = {};
  for (const s of APPLICATION_STATUSES) counts[s] = 0;
  for (const a of apps) counts[a.status] = (counts[a.status] ?? 0) + 1;
  return counts;
}

function timeline(apps: R[]) {
  const map = new Map<string, Record<string, number>>();
  for (const a of apps) {
    const day = map.get(a.date) ?? {};
    day[a.status] = (day[a.status] ?? 0) + 1;
    map.set(a.date, day);
  }
  return [...map.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([date, counts]) => ({ date, ...counts }));
}

async function studySection(c: Ctx, r: Range) {
  const userId = c.get('userId');
  const [daily, byTopic, topicStatus] = await Promise.all([
    all(c, `SELECT log_date AS date, SUM(duration_min) AS minutes FROM daily_logs WHERE user_id = ? AND category = 'study' AND log_date BETWEEN ? AND ? GROUP BY log_date ORDER BY log_date`, userId, r.from, r.to),
    all(
      c,
      `SELECT COALESCE(t.name, 'Other') AS name, t.category, SUM(l.duration_min) AS minutes FROM daily_logs l
       LEFT JOIN study_topics t ON t.id = l.topic_id
       WHERE l.user_id = ? AND l.category = 'study' AND l.log_date BETWEEN ? AND ?
       GROUP BY COALESCE(t.name, 'Other') ORDER BY minutes DESC`,
      userId,
      r.from,
      r.to,
    ),
    all(
      c,
      `SELECT t.status, t.target_date AS targetDate, COALESCE(t.estimated_hours, 0) AS estimatedHours,
              COALESCE((SELECT SUM(l.duration_min) FROM daily_logs l WHERE l.topic_id = t.id), 0) AS minutes
       FROM study_topics t WHERE t.user_id = ?`,
      userId,
    ),
  ]);
  const today = todayIn(c.get('tz'));
  const statusHours: Record<string, number> = { completed: 0, in_progress: 0, not_started: 0, overdue: 0 };
  let plannedHours = 0;
  for (const t of topicStatus) {
    plannedHours += t.estimatedHours;
    const key = t.status !== 'completed' && t.targetDate && t.targetDate < today ? 'overdue' : t.status;
    statusHours[key] += key === 'not_started' ? t.estimatedHours : t.minutes / 60;
  }
  const weeks = new Map<string, number>();
  for (const d of daily) {
    const w = startOfWeek(d.date, c.get('weekStart'));
    weeks.set(w, (weeks.get(w) ?? 0) + d.minutes);
  }
  return {
    daily,
    byTopic,
    weekly: [...weeks.entries()].sort().map(([week, minutes]) => ({ week, minutes })),
    statusHours: Object.fromEntries(Object.entries(statusHours).map(([k, v]) => [k, Math.round(v * 10) / 10])),
    plannedHours,
    totalMinutes: daily.reduce((s, d) => s + d.minutes, 0),
  };
}

function pct(curr: number, prev: number) {
  if (!prev) return curr ? 100 : 0;
  return Math.round(((curr - prev) / prev) * 100);
}

async function overview(c: Ctx, r: Range) {
  const [curr, prev, apps, study] = await Promise.all([
    periodKpis(c, r.from, r.to),
    periodKpis(c, r.prevFrom, r.prevTo),
    applicationsInRange(c, r),
    studySection(c, r),
  ]);
  const topCompanyRows = await all(
    c,
    `SELECT co.name, COUNT(DISTINCT a.id) AS applications,
            (SELECT COUNT(*) FROM interviews i JOIN applications a2 ON a2.id = i.application_id WHERE a2.company_id = co.id) AS interviews,
            SUM(CASE WHEN a.status IN ('offer','selected') THEN 1 ELSE 0 END) AS offers,
            (SELECT a3.status FROM applications a3 WHERE a3.company_id = co.id ORDER BY a3.updated_at DESC LIMIT 1) AS latestStatus
     FROM applications a JOIN companies co ON co.id = a.company_id
     WHERE a.user_id = ? AND a.applied_date BETWEEN ? AND ?
     GROUP BY co.id ORDER BY applications DESC, interviews DESC LIMIT 5`,
    c.get('userId'),
    r.from,
    r.to,
  );

  const insights: { kind: 'highlight' | 'recommendation'; text: string }[] = [];
  const d = (k: keyof typeof curr) => pct(curr[k], prev[k]);
  if (curr.companiesApplied) insights.push({ kind: 'highlight', text: `You applied to ${curr.companiesApplied} companies (${d('companiesApplied') >= 0 ? '+' : ''}${d('companiesApplied')}% vs previous period).` });
  if (curr.interviews) insights.push({ kind: 'highlight', text: `You attended ${curr.interviews} interviews (${d('interviews') >= 0 ? '+' : ''}${d('interviews')}%).` });
  if (curr.studyMinutes) insights.push({ kind: 'highlight', text: `You studied ${(curr.studyMinutes / 60).toFixed(1)} hours (${d('studyMinutes') >= 0 ? '+' : ''}${d('studyMinutes')}%).` });
  if (curr.offers) insights.push({ kind: 'highlight', text: `You received ${curr.offers} offer${curr.offers > 1 ? 's' : ''}. Keep going!` });
  insights.push({ kind: 'highlight', text: `Your goal completion is ${curr.goalCompletion}%.` });
  const f = await funnel(c, apps);
  if (f[0].count && f[1].count / f[0].count < 0.3) insights.push({ kind: 'recommendation', text: 'Less than 30% of applications reach the OA stage. Tailor your resume to each role.' });
  if (curr.studyMinutes < prev.studyMinutes) insights.push({ kind: 'recommendation', text: 'Study time dropped compared to the previous period. Schedule fixed daily study blocks.' });
  if (!curr.interviews && curr.companiesApplied > 5) insights.push({ kind: 'recommendation', text: 'Many applications but no interviews yet. Ask for referrals to improve response rates.' });
  if (study.byTopic.length === 1) insights.push({ kind: 'recommendation', text: 'All study time went to one topic. Balance DSA, system design and your core stack.' });

  return {
    range: r,
    kpis: Object.fromEntries(Object.entries(curr).map(([k, v]) => [k, { value: v, previous: prev[k as keyof typeof prev], change: pct(v, prev[k as keyof typeof prev]) }])),
    statusCounts: statusCounts(apps),
    timeline: timeline(apps),
    funnel: f,
    study,
    topCompanies: topCompanyRows,
    insights,
  };
}

async function applicationsSection(c: Ctx, r: Range) {
  const apps = await applicationsInRange(c, r);
  const responded = (s: string) => !['applied', 'rejected', 'withdrawn'].includes(s);
  const group = (key: 'source' | 'workMode') => {
    const m = new Map<string, { total: number; responded: number }>();
    for (const a of apps) {
      const k = a[key] ?? 'unknown';
      const g = m.get(k) ?? { total: 0, responded: 0 };
      g.total++;
      if (responded(a.status)) g.responded++;
      m.set(k, g);
    }
    return [...m.entries()].map(([name, g]) => ({ name, label: labelOf(name), ...g, rate: g.total ? Math.round((g.responded / g.total) * 100) : 0 }));
  };
  return {
    range: r,
    total: apps.length,
    statusCounts: statusCounts(apps),
    timeline: timeline(apps),
    bySource: group('source'),
    byWorkMode: group('workMode'),
    funnel: await funnel(c, apps),
  };
}

async function interviewsSection(c: Ctx, r: Range) {
  const [padFrom, padTo] = paddedEpochRange(r.from, r.to);
  const tz = c.get('tz');
  const rows = (
    await all(c, `SELECT round, mode, status, scheduled_at AS at FROM interviews WHERE user_id = ? AND scheduled_at BETWEEN ? AND ?`, c.get('userId'), padFrom, padTo)
  )
    .map((i): R => ({ ...i, date: localParts(i.at, tz).date }))
    .filter((i) => i.date >= r.from && i.date <= r.to);
  const count = (key: string) => {
    const m: Record<string, number> = {};
    for (const i of rows) m[i[key]] = (m[i[key]] ?? 0) + 1;
    return m;
  };
  const weeks = new Map<string, number>();
  const ws = c.get('weekStart');
  for (const i of rows) weeks.set(startOfWeek(i.date, ws), (weeks.get(startOfWeek(i.date, ws)) ?? 0) + 1);
  const decided = rows.filter((i) => ['selected', 'rejected'].includes(i.status));
  return {
    range: r,
    total: rows.length,
    byRound: count('round'),
    byStatus: count('status'),
    byMode: count('mode'),
    weekly: [...weeks.entries()].sort().map(([week, n]) => ({ week, count: n })),
    successRate: decided.length ? Math.round((decided.filter((i) => i.status === 'selected').length / decided.length) * 100) : 0,
  };
}

async function activitySection(c: Ctx, r: Range) {
  const rows = await all(
    c,
    `SELECT log_date AS date, category, SUM(duration_min) AS minutes FROM daily_logs
     WHERE user_id = ? AND log_date BETWEEN ? AND ? GROUP BY log_date, category ORDER BY log_date`,
    c.get('userId'),
    r.from,
    r.to,
  );
  const map = new Map<string, Record<string, number>>();
  for (const row of rows) {
    const d = map.get(row.date) ?? {};
    d[row.category] = row.minutes;
    map.set(row.date, d);
  }
  const activeDays = map.size;
  const totalMinutes = rows.reduce((s, x) => s + x.minutes, 0);
  return {
    range: r,
    daily: [...map.entries()].map(([date, v]) => ({ date, ...v })),
    activeDays,
    totalMinutes,
    avgMinutesPerActiveDay: activeDays ? Math.round(totalMinutes / activeDays) : 0,
  };
}

async function targetsSection(c: Ctx, r: Range) {
  const rows = await withTargetProgress(
    c,
    await c
      .get('db')
      .select()
      .from(targets)
      .where(and(eq(targets.userId, c.get('userId')), lte(targets.startDate, r.to), gte(targets.targetDate, r.from))),
  );
  const byCategory: Record<string, { count: number; progress: number }> = {};
  const byStatus: Record<string, number> = {};
  const monthly = new Map<string, { total: number; progress: number }>();
  for (const t of rows) {
    const p = Math.min(1, t.currentValue / t.targetValue);
    const cat = (byCategory[t.category] ??= { count: 0, progress: 0 });
    cat.count++;
    cat.progress += p;
    byStatus[t.status] = (byStatus[t.status] ?? 0) + 1;
    const m = monthly.get(t.targetDate.slice(0, 7)) ?? { total: 0, progress: 0 };
    m.total++;
    m.progress += p;
    monthly.set(t.targetDate.slice(0, 7), m);
  }
  return {
    range: r,
    total: rows.length,
    byStatus,
    byCategory: Object.entries(byCategory).map(([category, v]) => ({ category, count: v.count, progress: Math.round((v.progress / v.count) * 100) })),
    monthly: [...monthly.entries()].sort().map(([month, v]) => ({ month, progress: Math.round((v.progress / v.total) * 100) })),
  };
}

async function timeSection(c: Ctx, r: Range) {
  const rows = await all(
    c,
    `SELECT log_date AS date, start_time AS start, category, duration_min AS minutes FROM daily_logs
     WHERE user_id = ? AND log_date BETWEEN ? AND ?`,
    c.get('userId'),
    r.from,
    r.to,
  );
  const hours = Array.from({ length: 24 }, (_, h) => ({ hour: h, minutes: 0 }));
  const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => ({ day, minutes: 0 }));
  const byCategory: Record<string, number> = {};
  for (const x of rows) {
    hours[Number(x.start.slice(0, 2))].minutes += x.minutes;
    weekdays[new Date(`${x.date}T00:00:00Z`).getUTCDay()].minutes += x.minutes;
    byCategory[x.category] = (byCategory[x.category] ?? 0) + x.minutes;
  }
  return { range: r, hours, weekdays, byCategory, totalMinutes: rows.reduce((s, x) => s + x.minutes, 0) };
}

/** Communication practice, journal entries and code changes per local day. */
async function personalSection(c: Ctx, r: Range) {
  const userId = c.get('userId');
  const tz = c.get('tz');
  const [padFrom, padTo] = paddedEpochRange(r.from, r.to);
  const [comm, journal, code, commKinds, moods] = await Promise.all([
    all(c, `SELECT entry_date AS date, COUNT(*) AS n FROM communication_entries WHERE user_id = ? AND entry_date BETWEEN ? AND ? GROUP BY entry_date`, userId, r.from, r.to),
    all(c, `SELECT entry_date AS date, COUNT(*) AS n FROM journal_entries WHERE user_id = ? AND entry_date BETWEEN ? AND ? GROUP BY entry_date`, userId, r.from, r.to),
    all(c, `SELECT changed_at AS at, environment FROM code_changes WHERE user_id = ? AND changed_at BETWEEN ? AND ?`, userId, padFrom, padTo),
    all(c, `SELECT kind, COUNT(*) AS n FROM communication_entries WHERE user_id = ? AND entry_date BETWEEN ? AND ? GROUP BY kind`, userId, r.from, r.to),
    all(c, `SELECT mood, COUNT(*) AS n FROM journal_entries WHERE user_id = ? AND mood IS NOT NULL AND entry_date BETWEEN ? AND ? GROUP BY mood`, userId, r.from, r.to),
  ]);
  const days = new Map<string, { communication: number; journal: number; codeChanges: number }>();
  const day = (d: string) => days.get(d) ?? (days.set(d, { communication: 0, journal: 0, codeChanges: 0 }), days.get(d)!);
  for (const x of comm) day(x.date).communication = x.n;
  for (const x of journal) day(x.date).journal = x.n;
  const byEnvironment: Record<string, number> = {};
  for (const x of code) {
    const d = localParts(x.at, tz).date;
    if (d < r.from || d > r.to) continue;
    day(d).codeChanges++;
    byEnvironment[x.environment] = (byEnvironment[x.environment] ?? 0) + 1;
  }
  const daily = [...days.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([date, v]) => ({ date, ...v }));
  return {
    range: r,
    daily,
    totals: {
      communication: daily.reduce((s, d) => s + d.communication, 0),
      journal: daily.reduce((s, d) => s + d.journal, 0),
      codeChanges: daily.reduce((s, d) => s + d.codeChanges, 0),
    },
    communicationByKind: Object.fromEntries(commKinds.map((x) => [x.kind, x.n])),
    journalMoods: Object.fromEntries(moods.map((x) => [x.mood, x.n])),
    codeByEnvironment: byEnvironment,
  };
}

const SECTIONS: Record<string, (c: Ctx, r: Range) => Promise<unknown>> = {
  overview,
  applications: applicationsSection,
  interviews: interviewsSection,
  study: async (c, r) => ({ range: r, ...(await studySection(c, r)) }),
  activity: activitySection,
  targets: targetsSection,
  time: timeSection,
  personal: personalSection,
};

function csvEscape(v: unknown): string {
  const s = v == null ? '' : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

analyticsRoutes.get('/export.csv', async (c) => {
  const r = getRange(c);
  const [ov, apps] = await Promise.all([overview(c, r), applicationsInRange(c, r)]);
  const lines = [
    ['section', 'metric', 'value'].map(csvEscape).join(','),
    ...Object.entries(ov.kpis).map(([k, v]) => ['kpi', k, (v as { value: number }).value].map(csvEscape).join(',')),
    ...apps.map((a) => ['application', a.company, a.status].map(csvEscape).join(',')),
  ];
  return new Response(lines.join('\n') + '\n', {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="analytics-${r.from}_${r.to}.csv"`,
    },
  });
});

analyticsRoutes.get('/:section', async (c) => {
  const fn = SECTIONS[c.req.param('section')];
  if (!fn) throw notFound('Analytics section');
  return c.json(await fn(c, getRange(c)));
});
