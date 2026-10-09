import { env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import { analyzeResume, compensationMath, fmtInr, fmtLpa, NEGOTIATION_SCENARIO_KEYS, pctIncrease } from '@progressstack/shared';
import { app } from '../src/index';
import { addDays } from '../src/lib/dates';
import { deriveState, localNow, type TaskRow } from '../src/lib/schedule';
import { runScheduled } from '../src/scheduled';
import { signup, type Client } from './helpers';

/**
 * QA coverage for My Schedule and Salary Intelligence (QA master prompt, phases 2–4 and 6).
 * Every test signs up fresh, isolated accounts against the local test D1/R2.
 */

const TZ = 'Asia/Kolkata';
const today = () => localNow(TZ).date;
const L = (lpa: number) => Math.round(lpa * 100_000);
type Json = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

async function task(client: Client, body: Record<string, unknown>) {
  const res = await client.post('/tasks', { category: 'study', status: 'pending', ...body });
  expect(res.status, JSON.stringify(res.json)).toBe(201);
  return res.json as { id: string };
}
const act = (client: Client, id: string, body: Record<string, unknown>) => client.post(`/schedule/tasks/${id}/action`, body);
async function itemsOn(client: Client, from: string, to = from, query = '') {
  const res = await client.get(`/schedule/items?from=${from}&to=${to}${query}`);
  expect(res.status).toBe(200);
  return res.json as Json;
}
const goal = (client: Client, over: Record<string, unknown> = {}) =>
  client.post('/targets', {
    title: 'QA goal',
    category: 'study',
    type: 'count',
    targetValue: 5,
    startDate: today(),
    targetDate: addDays(today(), 29),
    autoTrack: false,
    ...over,
  });
const nextDow = (dow: number) => {
  let d = addDays(today(), 1);
  while (new Date(`${d}T00:00:00Z`).getUTCDay() !== dow) d = addDays(d, 1);
  return d;
};
async function upload(client: Client, form: FormData) {
  const res = await app.request('http://localhost/api/salary/resume', { method: 'POST', headers: { Cookie: client.cookie, 'CF-Connecting-IP': client.ip }, body: form }, env);
  return { status: res.status, json: (await res.json()) as Json };
}

const RESUME = `QA Candidate
Node.js Backend Developer with 3 years of experience
WORK EXPERIENCE
Backend Developer, Acme Corp — Jan 2023 – Present
Built REST APIs in Node.js, Express and TypeScript used in production by 20k users.
Optimised MongoDB queries and added indexes; wrote Jest unit tests; implemented JWT auth.
PROJECTS
Chat app (personal project): Socket.IO with Redis pub/sub and RabbitMQ workers.
SKILLS
AWS (basics), Docker (basics), PostgreSQL, Git
EDUCATION
B.Tech, 2022`;

// ---------------------------------------------------------------- My Schedule
describe('QA 2.1 daily schedule', () => {
  it('runs the full task lifecycle and every change persists on re-read', async () => {
    const { client, user } = await signup();
    const g = await goal(client, { title: 'JavaScript study goal' });
    const day = addDays(today(), 1);
    const t = await task(client, { title: 'Closures deep dive', dueDate: day, dueTime: '21:00', durationMin: 60, targetId: g.json.id });

    const edited = await client.patch(`/tasks/${t.id}`, { title: 'Closures and scope', dueTime: '21:30', notes: 'MDN chapter' });
    expect(edited.status).toBe(200);
    expect((await act(client, t.id, { action: 'notes', notes: 'Practise counter examples' })).json.notes).toBe('Practise counter examples');

    expect((await act(client, t.id, { action: 'start' })).json.state).toBe('in_progress');
    await env.DB.prepare('UPDATE tasks SET started_at = ? WHERE id = ?').bind(Date.now() - 12 * 60_000, t.id).run();
    const paused = await act(client, t.id, { action: 'pause' });
    expect(paused.json.state).toBe('paused');
    expect(paused.json.actualMin).toBe(12);
    expect((await act(client, t.id, { action: 'resume' })).json.state).toBe('in_progress');
    const done = await act(client, t.id, { action: 'complete' });
    expect(done.json).toMatchObject({ state: 'completed', status: 'complete', done: true });
    expect(done.json.actualMin).toBeGreaterThanOrEqual(12);
    expect((await client.get(`/targets/${g.json.id}`)).json.currentValue).toBe(1);

    const persisted = (await itemsOn(client, day)).items.find((i: Json) => i.id === t.id);
    expect(persisted).toMatchObject({ title: 'Closures and scope', dueTime: '21:30', notes: 'Practise counter examples', state: 'completed', targetId: g.json.id });

    // Reopening keeps the 12 logged minutes, so the block resumes as partially done.
    expect((await act(client, t.id, { action: 'reopen' })).json).toMatchObject({ state: 'paused', actualMin: 12 });
    expect((await client.get(`/targets/${g.json.id}`)).json.currentValue).toBe(0);
    const moved = await act(client, t.id, { action: 'reschedule', date: addDays(today(), 3), time: '20:00' });
    expect(moved.json).toMatchObject({ dueDate: addDays(today(), 3), dueTime: '20:00', missCount: 0 });
    expect((await act(client, t.id, { action: 'reschedule' })).status).toBe(400);
    expect((await act(client, t.id, { action: 'skip', reason: 'Team release' })).json).toMatchObject({ state: 'skipped', skipReason: 'Team release' });
    expect((await act(client, t.id, { action: 'reschedule', date: addDays(today(), 4) })).status).toBe(409);

    expect((await client.del(`/tasks/${t.id}`)).status).toBe(200);
    expect((await client.get(`/tasks/${t.id}`)).status).toBe(404);
    const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM tasks WHERE user_id = ?').bind(user.id).first<{ n: number }>();
    expect(n?.n).toBe(0);
  });

  it('filters by category, status and goal', async () => {
    const { client } = await signup();
    const g = await goal(client);
    const day = addDays(today(), 1);
    const dsa = await task(client, { title: '[DSA] Sliding window', category: 'dsa', dueDate: day, dueTime: '20:00', targetId: g.json.id });
    const comm = await task(client, { title: 'English speaking', category: 'communication', dueDate: day, dueTime: '22:00' });
    await act(client, comm.id, { action: 'complete' });
    const ids = async (q: string) => (await itemsOn(client, day, day, q)).items.map((i: Json) => i.id);
    expect(await ids('&kind=dsa')).toEqual([dsa.id]);
    expect(await ids('&kind=communication')).toEqual([comm.id]);
    expect(await ids('&state=completed')).toEqual([comm.id]);
    expect(await ids(`&targetId=${g.json.id}`)).toEqual([dsa.id]);
    expect(await ids('&kind=dsa&state=completed')).toEqual([]);
  });

  it('rejects linking a task to another user\'s goal', async () => {
    const owner = await signup();
    const other = await signup();
    const g = await goal(owner.client);
    const res = await other.client.post('/tasks', { title: 'x', category: 'study', status: 'pending', targetId: g.json.id });
    expect([400, 404]).toContain(res.status);
  });
});

describe('QA 2.2 calendar', () => {
  it('serves day, week and month ranges and validates them', async () => {
    const { client } = await signup();
    expect((await itemsOn(client, today())).days).toHaveLength(1);
    expect((await itemsOn(client, today(), addDays(today(), 6))).days).toHaveLength(7);
    expect((await itemsOn(client, today(), addDays(today(), 30))).days).toHaveLength(31);
    expect((await client.get(`/schedule/items?from=${addDays(today(), 1)}&to=${today()}`)).status).toBe(400);
    expect((await client.get(`/schedule/items?from=${today()}&to=${addDays(today(), 93)}`)).status).toBe(400);
    expect((await client.get('/schedule/items?from=2026-02-30&to=2026-03-01')).status).toBe(400);
  });

  it('uses working-day and weekend templates', async () => {
    const { client } = await signup();
    const mon = nextDow(1);
    const sat = nextDow(6);
    const sun = nextDow(0);
    const days = (await itemsOn(client, [mon, sat, sun].sort()[0], [mon, sat, sun].sort()[2])).days as Json[];
    const by = (d: string) => days.find((x) => x.date === d)!;
    expect(by(mon).template).toBe('weekday');
    expect(by(mon).workStart).not.toBeNull();
    expect(by(sat).template).toBe('saturday');
    expect(by(sat).workStart).toBeNull();
    expect(by(sun).template).toBe('sunday');
  });

  it('follows the user\'s timezone for "today"', async () => {
    const { client } = await signup();
    for (const tz of ['Pacific/Kiritimati', 'Pacific/Pago_Pago', 'Asia/Kolkata']) {
      expect((await client.patch('/me/preferences', { timezone: tz })).status).toBe(200);
      const res = await itemsOn(client, today());
      expect(res.timezone).toBe(tz);
      expect(res.today).toBe(localNow(tz).date);
    }
  });

  it('keeps a block that crosses midnight open until it actually ends', () => {
    const row = { dueDate: '2026-10-12', dueTime: '23:30', durationMin: 60, status: 'pending', startedAt: null, actualMin: 0, skipReason: null } as unknown as TaskRow;
    expect(deriveState(row, { date: '2026-10-12', minutes: 23 * 60 + 50 })).toEqual({ state: 'pending', overdue: false });
    expect(deriveState(row, { date: '2026-10-13', minutes: 15 })).toEqual({ state: 'pending', overdue: false });
    expect(deriveState(row, { date: '2026-10-13', minutes: 31 })).toEqual({ state: 'missed', overdue: true });
    expect(deriveState({ ...row, dueTime: '21:00' }, { date: '2026-10-13', minutes: 15 })).toEqual({ state: 'missed', overdue: true });
  });

  it('flags overlapping tasks but not back-to-back ones', async () => {
    const { client } = await signup();
    const sat = nextDow(6);
    await task(client, { title: 'Weekend DSA', dueDate: sat, dueTime: '10:00', durationMin: 90 });
    expect((await client.post('/schedule/check', { date: sat, time: '11:00', durationMin: 30 })).json.conflicts).toEqual([{ kind: 'task', label: 'Weekend DSA' }]);
    expect((await client.post('/schedule/check', { date: sat, time: '11:30', durationMin: 30 })).json.conflicts).toEqual([]);
  });

  it('creates recurring weekday/weekend schedules only on the chosen days', async () => {
    const { client, user } = await signup();
    const rec = await client.post('/schedule/recurrences', { title: 'Weekend system design', category: 'system_design', daysOfWeek: [0, 6], startTime: '10:00', durationMin: 120, startDate: today() });
    expect(rec.status).toBe(201);
    const rows = await env.DB.prepare('SELECT due_date AS d FROM tasks WHERE user_id = ? AND recurrence_id = ?').bind(user.id, rec.json.id).all<{ d: string }>();
    expect(rows.results.length).toBeGreaterThan(0);
    expect(rows.results.every((r) => [0, 6].includes(new Date(`${r.d}T00:00:00Z`).getUTCDay()))).toBe(true);
    expect((await client.post('/schedule/recurrences', { title: 'Bad', category: 'study', daysOfWeek: [], startTime: '10:00', durationMin: 30, startDate: today() })).status).toBe(400);
  });

  it('sends due-today and repeated-miss reminders once, honouring the reminder setting', async () => {
    const { client, user } = await signup();
    await task(client, { title: 'Due today reminder', dueDate: today() });
    const missed = await task(client, { title: 'Chronic miss', dueDate: addDays(today(), -1), dueTime: '06:00' });
    await env.DB.prepare('UPDATE tasks SET miss_count = 3 WHERE id = ?').bind(missed.id).run();
    await runScheduled(env);
    await runScheduled(env);
    const kinds = await env.DB.prepare('SELECT kind, COUNT(*) AS n FROM notifications WHERE user_id = ? GROUP BY kind').bind(user.id).all<{ kind: string; n: number }>();
    const by = Object.fromEntries(kinds.results.map((k) => [k.kind, k.n]));
    expect(by.task_repeated_miss).toBe(1);
    expect(by.task_due).toBe(1);

    const quiet = await signup();
    await quiet.client.patch('/me/preferences', { notificationSettings: { taskReminders: false } });
    const q = await task(quiet.client, { title: 'Quiet miss', dueDate: addDays(today(), -1) });
    await env.DB.prepare('UPDATE tasks SET miss_count = 4 WHERE id = ?').bind(q.id).run();
    await runScheduled(env);
    const none = await env.DB.prepare(`SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND kind = 'task_repeated_miss'`).bind(quiet.user.id).first<{ n: number }>();
    expect(none?.n).toBe(0);
  });
});

describe('QA 2.3 study plan', () => {
  it('tracks a 30-day plan from real task states and never completes tasks because time passed', async () => {
    const { client } = await signup();
    const g = await goal(client, { title: '30-day backend plan', targetValue: 30, startDate: addDays(today(), -2), targetDate: addDays(today(), 27) });
    const topic = await client.post('/study-topics', { name: 'Node internals', category: 'backend', startDate: addDays(today(), -2), targetDate: addDays(today(), 27) });
    const d1 = await task(client, { title: '[Study D01] Event loop', dueDate: addDays(today(), -2), durationMin: 60, targetId: g.json.id });
    await task(client, { title: '[Study D02] Streams', dueDate: addDays(today(), -1), durationMin: 60, targetId: g.json.id });
    await task(client, { title: '[Study D03] Buffers', dueDate: addDays(today(), 1), durationMin: 60, targetId: g.json.id });
    await task(client, { title: '[Review] Event loop', dueDate: addDays(today(), 2), durationMin: 30, targetId: g.json.id });

    await act(client, d1.id, { action: 'start' });
    await env.DB.prepare('UPDATE tasks SET started_at = ? WHERE id = ?').bind(Date.now() - 45 * 60_000, d1.id).run();
    await act(client, d1.id, { action: 'complete' });

    await runScheduled(env);
    const plan = (await client.get('/schedule/plans')).json.goals.find((x: Json) => x.id === g.json.id);
    expect(plan).toMatchObject({ totalTasks: 4, completed: 1, missed: 1, pending: 2, dayIndex: 3, totalDays: 30, completedDays: 1, missedDays: 1, revisionSessions: 1, completionPct: 25 });
    expect(plan.actualMin).toBe(45);
    expect((await client.get(`/targets/${g.json.id}`)).json.currentValue).toBe(1);

    const linked = await client.post(`/schedule/plans/topics/${topic.json.id}/link-range`);
    // Only study/project/system-design blocks attach to a topic; the [Review] block stays on the goal.
    expect(linked.json.linked).toBe(3);
    const tp = (await client.get('/schedule/plans')).json.topics.find((x: Json) => x.id === topic.json.id);
    expect(tp).toMatchObject({ totalTasks: 3, completed: 1 });
    const statuses = await env.DB.prepare(`SELECT status, COUNT(*) AS n FROM tasks WHERE target_id = ? GROUP BY status`).bind(g.json.id).all<{ status: string; n: number }>();
    expect(Object.fromEntries(statuses.results.map((r) => [r.status, r.n]))).toEqual({ complete: 1, pending: 3 });
  });
});

describe('QA 2.4 missed and overdue', () => {
  it('detects, counts repeats, proposes weekend recovery and never duplicates', async () => {
    const { client, user } = await signup();
    const t = await task(client, { title: '[DSA] Graphs', category: 'dsa', dueDate: addDays(today(), -3), dueTime: '21:00', durationMin: 60 });
    const missed = (await client.get('/schedule/missed')).json;
    expect(missed.items.find((i: Json) => i.id === t.id)).toMatchObject({ state: 'missed', overdue: true });
    expect(missed.report.currentlyMissed).toBe(1);

    const weekend = (await client.get('/schedule/missed?weekendOnly=1')).json.proposals.find((p: Json) => p.taskId === t.id);
    expect([0, 6]).toContain(new Date(`${weekend.date}T00:00:00Z`).getUTCDay());

    await act(client, t.id, { action: 'reschedule', date: addDays(today(), -1) });
    await act(client, t.id, { action: 'reschedule', date: weekend.date, time: weekend.time });
    const moved = (await client.get(`/tasks/${t.id}`)).json;
    expect(moved).toMatchObject({ dueDate: weekend.date, missCount: 2, originalDueDate: addDays(today(), -3) });
    await env.DB.prepare('UPDATE tasks SET due_date = ? WHERE id = ?').bind(addDays(today(), -1), t.id).run();
    expect((await client.get('/schedule/missed')).json.report.repeated).toBe(1);

    const count = await env.DB.prepare('SELECT COUNT(*) AS n FROM tasks WHERE user_id = ?').bind(user.id).first<{ n: number }>();
    expect(count?.n).toBe(1);
    expect((await act(client, t.id, { action: 'skip', reason: 'Sick day' })).json.state).toBe('skipped');
    expect((await client.get('/schedule/missed')).json.items).toEqual([]);
  });
});

describe('QA 2.5 communication integration', () => {
  it('schedules practice, tracks completion and misses, and links weak points from real scores only', async () => {
    const { client } = await signup();
    const rec = await client.post('/schedule/recurrences', { title: 'English speaking practice', category: 'communication', daysOfWeek: [0, 1, 2, 3, 4, 5, 6], startTime: '23:50', durationMin: 5, startDate: today() });
    const todays = (await itemsOn(client, today(), today(), '&kind=communication')).items as Json[];
    expect(todays).toHaveLength(1);
    expect(todays[0].recurrenceId).toBe(rec.json.id);
    await act(client, todays[0].id, { action: 'complete' });
    await task(client, { title: 'Grammar drill', category: 'communication', dueDate: addDays(today(), -1) });

    const before = (await client.get('/schedule/insights')).json.communication;
    expect(before.completed).toBeGreaterThanOrEqual(1);
    expect(before.recentAssessments).toEqual([]);
    expect(before.trend).toBeNull();

    const low = await client.post('/assessments', { kind: 'communication', question: 'Explain your project', concept: 'Spoken English: project explanation', score: 35 });
    expect(low.status).toBe(201);
    const ins = (await client.get('/schedule/insights')).json;
    expect(ins.communication.recentAssessments).toEqual([expect.objectContaining({ score: 35 })]);
    expect(ins.weakPoints.total).toBe(1);
  });
});

describe('QA 2.6 interview → weak point → revision → reassessment', () => {
  it('runs the 10-step chain without duplicates or side effects', async () => {
    const { client, user } = await signup();
    const js = await goal(client, { title: 'JavaScript mastery' });
    const unrelated = await goal(client, { title: 'Read 5 books', category: 'personal' });
    const closure = await task(client, { title: '[Study] Closures', dueDate: addDays(today(), 1), targetId: js.json.id });

    const wrong = await client.post('/assessments', { kind: 'interview', question: 'Explain closures', concept: 'JavaScript closures', score: 25, targetId: js.json.id, myAnswer: 'A closure is a loop', dedupeKey: 'qa-closure-1' });
    expect(wrong.status).toBe(201);
    expect(wrong.json.weakPointId).toBeTruthy();
    expect(wrong.json.revisionTaskId).toBeTruthy();
    const revision = (await client.get(`/tasks/${wrong.json.revisionTaskId}`)).json;
    expect(revision).toMatchObject({ status: 'pending', targetId: js.json.id });
    expect(revision.dueDate >= today()).toBe(true);

    await act(client, closure.id, { action: 'complete' });
    await act(client, wrong.json.revisionTaskId, { action: 'complete' });
    expect((await client.get(`/targets/${js.json.id}`)).json.currentValue).toBe(2);

    const pass1 = await client.post('/assessments', { kind: 'interview', question: 'Explain closures', concept: 'JavaScript closures', score: 88, targetId: js.json.id });
    const pass2 = await client.post('/assessments', { kind: 'interview', question: 'Explain closures', concept: 'JavaScript closures', score: 93, targetId: js.json.id });
    expect(pass1.json.weakPointId).toBe(wrong.json.weakPointId);
    expect(pass2.json).toMatchObject({ weakPointId: wrong.json.weakPointId, status: 'resolved' });

    const wps = await env.DB.prepare('SELECT COUNT(*) AS n FROM weak_points WHERE user_id = ?').bind(user.id).first<{ n: number }>();
    expect(wps?.n).toBe(1);
    expect((await client.get(`/targets/${unrelated.json.id}`)).json.currentValue).toBe(0);
    const readiness = (await client.get('/schedule/insights')).json.interview.readiness;
    expect(readiness).toMatchObject({ attempts: 3, avgScore: 69, passRate: 67 });
  });
});

// ---------------------------------------------------------------- Salary Intelligence
describe('QA 3.2 salary calculator', () => {
  it.each([
    [5.5, 11, 100],
    [5.5, 14, 154.55],
    [5.5, 16, 190.91],
    [10, 12, 20],
    [12, 12, 0],
    [12, 10, -16.67],
  ])('₹%s LPA → ₹%s LPA = %s%%', (cur, exp, pct) => {
    expect(pctIncrease(L(cur), L(exp))).toBe(pct);
    const m = compensationMath({ current: L(cur), expected: L(exp) });
    expect(m.pct).toBe(pct);
    expect(m.annualDiff).toBe(L(exp) - L(cur));
    expect(m.monthlyGross).toBe(Math.round(L(exp) / 12));
    expect(m.takeHome).toBeNull();
  });

  it('handles zero, negative, empty, decimal and large inputs and labels take-home honestly', () => {
    expect(pctIncrease(0, L(10))).toBeNull();
    expect(pctIncrease(-L(5), L(10))).toBeNull();
    expect(pctIncrease(L(5), -L(1))).toBeNull();
    expect(pctIncrease(null, L(10))).toBeNull();
    expect(pctIncrease(L(5.55), L(7.77))).toBe(40);
    expect(pctIncrease(L(10000), L(12000))).toBe(20);
    expect(compensationMath({ current: L(5.5), expected: 0 }).error).toBeTruthy();
    expect(compensationMath({ current: L(5.5), expected: L(12), variablePct: 120 }).error).toBeTruthy();
    const split = compensationMath({ current: L(5.5), expected: L(12), variablePct: 25, monthlyDeductions: 10_000 });
    expect(split).toMatchObject({ fixed: L(9), variable: L(3), monthlyGross: 75_000, takeHome: 65_000 });
    expect(fmtLpa(L(5.5))).toBe('₹5.5 LPA');
    expect(fmtLpa(L(12))).toBe('₹12 LPA');
    expect(fmtInr(75_000)).toBe('₹75,000');
  });
});

describe('QA 3.1 salary profile', () => {
  it('saves, edits and reloads every field, and rejects invalid values', async () => {
    const { client } = await signup();
    const body = {
      currentCompany: 'Acme',
      currentTitle: 'Node.js Backend Developer',
      experienceYears: 3,
      currentCtc: L(5.5),
      fixedAnnual: L(5),
      variableAnnual: L(0.5),
      annualBonus: 0,
      otherBenefits: 'Health insurance',
      noticePeriodDays: 60,
      currentLocation: 'Hyderabad',
      preferredLocations: ['Bengaluru', 'Remote'],
      preferredRoles: ['Backend Engineer', 'SDE-2'],
      minAcceptable: L(10),
      targetCtc: L(14),
      aspirationalCtc: L(16),
      lastIncrementPct: 8,
      lastIncrementDate: '2026-04-01',
      expectedJoiningDate: addDays(today(), 60),
      confirmed: true,
    };
    expect((await client.put('/salary/profile', body)).status).toBe(200);
    expect((await client.put('/salary/profile', { ...body, currentCtc: L(6), fixedAnnual: L(5.4) })).status).toBe(200);
    const reloaded = (await client.get('/salary/profile')).json.profile;
    expect(reloaded).toMatchObject({ ...body, currentCtc: L(6), fixedAnnual: L(5.4) });

    for (const bad of [
      { currentCtc: -1 },
      { currentCtc: L(5), fixedAnnual: L(7) },
      { minAcceptable: L(15), targetCtc: L(10) },
      { noticePeriodDays: -5 },
      { experienceYears: 99 },
      { currentCtc: 'abc' },
    ]) {
      expect((await client.put('/salary/profile', bad)).status, JSON.stringify(bad)).toBe(400);
    }
    expect((await client.get('/salary/profile')).json.profile.currentCtc).toBe(L(6));
  });
});

describe('QA 3.3 resume analysis', () => {
  it('accepts a valid PDF and rejects wrong types, corrupt and oversized files', async () => {
    const { client, user } = await signup();
    const ok = new FormData();
    ok.append('file', new File(['%PDF-1.7\n1 0 obj<<>>endobj\n%%EOF'], '../../etc/passwd resume.pdf', { type: 'application/pdf' }));
    ok.append('text', RESUME);
    const res = await upload(client, ok);
    expect(res.status).toBe(201);
    const key = (await env.DB.prepare('SELECT file_key AS k FROM salary_resumes WHERE id = ?').bind(res.json.id).first<{ k: string }>())!.k;
    expect(key.startsWith(`${user.id}/salary/`)).toBe(true);
    expect(key).not.toContain('/../');

    const cases: [string, File][] = [
      ['wrong type', new File(['hello'], 'resume.docx', { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' })],
      ['corrupt pdf', new File(['not really a pdf'], 'resume.pdf', { type: 'application/pdf' })],
      ['oversized', new File([new Uint8Array(10 * 1024 * 1024 + 1).fill(37)], 'big.pdf', { type: 'application/pdf' })],
    ];
    for (const [label, file] of cases) {
      const form = new FormData();
      form.append('file', file);
      form.append('text', RESUME);
      expect((await upload(client, form)).status, label).toBe(400);
    }
    const stored = await env.DB.prepare('SELECT COUNT(*) AS n FROM salary_resumes WHERE user_id = ?').bind(user.id).first<{ n: number }>();
    expect(stored?.n).toBe(1);
  });

  it('never upgrades project, listed or basic skills to employer experience', () => {
    const a = analyzeResume(RESUME, '2026-10-09');
    const ev = Object.fromEntries(a.skills.map((s) => [s.key, s.evidence]));
    expect(ev.nodejs).toBe('employer');
    expect(ev.mongodb).toBe('employer');
    expect(ev.socketio).toBe('project');
    expect(ev.rabbitmq).toBe('project');
    expect(ev.aws).toBe('listed');
    expect(ev.docker).toBe('listed');
    expect(a.skills.map((s) => s.key)).not.toContain('kubernetes');
    expect(a.missingCore.length).toBeGreaterThan(0);
    expect(a.experience.statedYears).toBe(3);
    expect(a.experience.rangeYears).toBeGreaterThan(3);
    expect(a.experience.rangeYears).toBeLessThan(4);
    expect(JSON.stringify(a)).not.toMatch(/ats|confidence score/i);
  });
});

describe('QA 3.4 market research', () => {
  it('enforces attribution and freshness, filters by experience/location/type and refuses thin data', async () => {
    const { client } = await signup();
    await client.put('/salary/profile', { currentCtc: L(5.5), fixedAnnual: L(5), experienceYears: 3, currentLocation: 'Hyderabad', confirmed: true });
    const base = { source: 'levels_fyi', sourceUrl: 'https://www.levels.fyi/example', retrievedDate: addDays(today(), -10), salaryType: 'total_cash', role: 'Backend Engineer', location: 'Hyderabad', experienceMin: 2, experienceMax: 4, minAnnual: L(9), medianAnnual: L(12), maxAnnual: L(15), confidence: 'medium' };
    expect((await client.post('/salary/benchmarks', { ...base, sourceUrl: null })).status).toBe(400);
    expect((await client.post('/salary/benchmarks', { ...base, retrievedDate: addDays(today(), 2) })).status).toBe(400);
    expect((await client.post('/salary/benchmarks', { ...base, minAnnual: L(20), maxAnnual: L(10) })).status).toBe(400);
    expect((await client.post('/salary/benchmarks', { ...base, minAnnual: null, medianAnnual: null, maxAnnual: null })).status).toBe(400);

    const one = await client.post('/salary/benchmarks', base);
    expect(one.status).toBe(201);
    expect(one.json.freshness).toBe('fresh');
    let s = (await client.get('/salary/summary')).json;
    expect(s.engine.status).toBe('insufficient');
    expect(s.engine.market).toBeNull();

    await client.post('/salary/benchmarks', { ...base, source: 'recruiter', sourceUrl: null, minAnnual: L(10), medianAnnual: L(13), maxAnnual: L(16) });
    await client.post('/salary/benchmarks', { ...base, retrievedDate: addDays(today(), -400) });
    await client.post('/salary/benchmarks', { ...base, location: 'Pune' });
    await client.post('/salary/benchmarks', { ...base, experienceMin: 8, experienceMax: 12 });
    await client.post('/salary/benchmarks', { ...base, salaryType: 'fixed' });
    s = (await client.get('/salary/summary')).json;
    expect(s.engine.status).toBe('ok');
    expect(s.engine.used).toHaveLength(2);
    expect(s.engine.market).toEqual({ low: L(9.5), mid: L(12.5), high: L(15.5), count: 2 });
    expect(s.engine.excluded.map((e: Json) => e.reason).join(' | ')).toMatch(/older|location|experience/i);
    expect((await client.get('/salary/summary?type=fixed')).json.engine.status).toBe('insufficient');
    const page = (await client.get('/salary/benchmarks?limit=2&page=2')).json;
    expect(page).toMatchObject({ total: 6, page: 2, limit: 2 });
    expect(page.items).toHaveLength(2);
  });
});

describe('QA 3.5 HR negotiation practice', () => {
  it('evaluates all 10 scenarios one question at a time and stores history', async () => {
    const { client } = await signup();
    await client.put('/salary/profile', { currentCtc: L(5.5), fixedAnnual: L(5), variableAnnual: L(0.5), experienceYears: 3, targetCtc: L(12), minAcceptable: L(10), noticePeriodDays: 60, confirmed: true });
    await client.post('/salary/resume', { text: RESUME });
    const list = (await client.get('/salary/scenarios')).json.items as Json[];
    expect(list.map((s) => s.key)).toEqual([...NEGOTIATION_SCENARIO_KEYS]);
    expect(list).toHaveLength(10);

    const answer = 'Thank you. Based on my three years building Node.js APIs in production and current market research for backend roles, I am looking for 12 LPA. I am open to discussing the structure.';
    for (const s of list) {
      for (const turn of [0, 1]) {
        const r = await client.post('/salary/practice', { scenario: s.key, turn, answer, track: false });
        expect(r.status, `${s.key}/${turn}`).toBe(201);
        expect(r.json.question).toBe(s.questions[turn]);
        for (const v of Object.values(r.json.scores as Record<string, number>)) expect(v).toBeGreaterThanOrEqual(0);
        expect(r.json.suggested).toBeTruthy();
        expect(r.json.suggested).not.toMatch(/\b(5|6|7|8|10) years\b/);
        expect(r.json.honesty).toEqual([]);
      }
    }
    expect((await client.get('/salary/practice')).json.items.length).toBe(20);

    const lie = await client.post('/salary/practice', { scenario: 'other_offers', turn: 0, answer: 'I have 7 years of experience and an offer of 20 LPA from Google, so please match it.', track: false });
    expect(lie.json.honesty.length).toBeGreaterThanOrEqual(2);
    expect(lie.json.scores.overall).toBeLessThan(60);
    expect((await client.post('/salary/practice', { scenario: 'expected_ctc', turn: 0, answer: '' })).status).toBe(400);
  });
});

describe('QA 3.6 offer comparison', () => {
  it('stores offers A/B/C with separate fixed, variable and guaranteed pay and no automatic "best" label', async () => {
    const { client } = await signup();
    const mk = (company: string, fixed: number, variable: number, extra: Record<string, unknown> = {}) =>
      client.post('/salary/offers', { company, role: 'Backend Engineer', fixedAnnual: L(fixed), variableAnnual: L(variable), status: 'received', ...extra });
    const a = await mk('Offer A', 9, 3, { benefits: 'Health cover' });
    const b = await mk('Offer B', 11, 3, { joiningBonus: L(1), expiryDate: addDays(today(), 1) });
    const c = await mk('Offer C', 12, 4, { equityAnnualValue: L(2), equityNotes: 'RSUs, 4-year vest', joiningBonus: L(1), joiningBonusClawback: 'Repay if leaving within 12 months' });
    for (const o of [a, b, c]) expect(o.status).toBe(201);
    expect(a.json.yearOne).toMatchObject({ guaranteed: L(9), conditional: L(3), quotedCtc: L(12) });
    expect(b.json.yearOne).toMatchObject({ guaranteed: L(12), conditional: L(3), quotedCtc: L(14) });
    expect(c.json.yearOne).toMatchObject({ guaranteed: L(13), conditional: L(4), equity: L(2), quotedCtc: L(16) });
    expect(b.json.flags.cons.join(' ')).toMatch(/expires|clawback/i);
    expect(JSON.stringify([a.json, b.json, c.json])).not.toMatch(/"best"|recommended/i);

    expect((await client.patch(`/salary/offers/${a.json.id}`, { status: 'negotiating', fixedAnnual: L(9.5) })).json).toMatchObject({ status: 'negotiating', fixedAnnual: L(9.5) });
    expect((await client.patch(`/salary/offers/${a.json.id}`, { status: 'bogus' })).status).toBe(400);
    expect((await client.del(`/salary/offers/${c.json.id}`)).status).toBe(200);
    const list = (await client.get('/salary/offers')).json;
    expect(list.items.map((o: Json) => o.company).sort()).toEqual(['Offer A', 'Offer B']);
    expect((await client.get('/salary/summary')).json.offers).toEqual({ active: 2, total: 2 });
  });
});

// ---------------------------------------------------------------- Cross-module & security
describe('QA 4 cross-module flows', () => {
  it('career goal → plan → study task → assessment → weak point → revision → reassessment → readiness', async () => {
    const { client, user } = await signup();
    await client.post('/salary/resume', { text: RESUME });
    const plan = await client.post('/salary/roadmap/plan', { skill: 'postgresql', startDate: today(), createGoal: true });
    expect(plan.status).toBe(201);
    const study = plan.json.tasks.find((t: Json) => t.title.startsWith('[Study]'));
    await act(client, study.id, { action: 'complete' });
    expect((await client.get(`/targets/${plan.json.targetId}`)).json.currentValue).toBe(1);

    const concept = 'PostgreSQL transactions and concurrency';
    const low = await client.post('/assessments', { kind: 'interview', question: 'How do you prevent double booking?', concept, score: 30, targetId: plan.json.targetId });
    expect(low.json.weakPointId).toBe(plan.json.weakPointId);
    const hi1 = await client.post('/assessments', { kind: 'interview', question: 'How do you prevent double booking?', concept, score: 90, targetId: plan.json.targetId });
    const hi2 = await client.post('/assessments', { kind: 'interview', question: 'How do you prevent double booking?', concept, score: 95, targetId: plan.json.targetId });
    expect(hi1.json.weakPointId).toBe(plan.json.weakPointId);
    expect(hi2.json.status).toBe('resolved');
    const wps = await env.DB.prepare('SELECT COUNT(*) AS n FROM weak_points WHERE user_id = ?').bind(user.id).first<{ n: number }>();
    expect(wps?.n).toBe(1);
    expect((await client.get('/schedule/insights')).json.interview.readiness).toMatchObject({ attempts: 3 });
    const roadmap = (await client.get('/salary/roadmap')).json.items.find((i: Json) => i.key === 'postgresql');
    expect(roadmap.weakPoint.status).toBe('resolved');
  });

  it('application → interview → negotiation → offer → comparison stay linked and owned', async () => {
    const { client } = await signup();
    const other = await signup();
    const company = await client.post('/companies', { name: 'QA Corp' });
    const application = await client.post('/applications', { companyId: company.json.id, role: 'Backend Engineer', status: 'applied' });
    const interview = await client.post('/interviews', { applicationId: application.json.id, round: 'hr', scheduledAt: Date.now() + 2 * 86_400_000, durationMin: 30 });
    expect(interview.status).toBe(201);
    const offer = await client.post('/salary/offers', { company: 'QA Corp', role: 'Backend Engineer', fixedAnnual: L(11), variableAnnual: L(1), applicationId: application.json.id });
    expect(offer.json.application).toMatchObject({ company: 'QA Corp', role: 'Backend Engineer' });
    const neg = await client.post('/salary/negotiations', { company: 'QA Corp', discussionDate: today(), applicationId: application.json.id, offerId: offer.json.id, initialExpectation: L(14), firstOffer: L(12) });
    expect(neg.status).toBe(201);
    expect(neg.json.application).toMatchObject({ company: 'QA Corp' });

    expect((await other.client.post('/salary/negotiations', { company: 'x', discussionDate: today(), offerId: offer.json.id })).status).toBe(404);
    expect((await other.client.post('/salary/offers', { company: 'x', role: 'y', fixedAnnual: L(1), applicationId: application.json.id })).status).toBe(404);
    expect((await client.del(`/applications/${application.json.id}`)).status).toBe(200);
    const kept = (await client.get(`/salary/offers/${offer.json.id}`)).json;
    expect(kept).toMatchObject({ applicationId: null, application: null, fixedAnnual: L(11) });
  });
});

describe('QA 6 security and reliability', () => {
  it('keeps every salary record private to its owner', async () => {
    const owner = await signup();
    const intruder = await signup();
    const c = owner.client;
    await c.put('/salary/profile', { currentCtc: L(5.5), confirmed: true });
    const bench = await c.post('/salary/benchmarks', { source: 'recruiter', retrievedDate: today(), salaryType: 'total_cash', role: 'Backend', location: 'Hyderabad', medianAnnual: L(12), confidence: 'low' });
    const offer = await c.post('/salary/offers', { company: 'Secret Co', role: 'SDE', fixedAnnual: L(20) });
    const neg = await c.post('/salary/negotiations', { company: 'Secret Co', discussionDate: today() });
    const post = await c.post('/salary/job-posts', { role: 'Backend', retrievedDate: today(), description: 'Node.js PostgreSQL Redis backend engineer role with production ownership and on-call.' });
    const form = new FormData();
    form.append('file', new File(['%PDF-1.4 secret'], 'mine.pdf', { type: 'application/pdf' }));
    form.append('text', RESUME);
    const resume = await upload(c, form);
    const key = (await env.DB.prepare('SELECT file_key AS k FROM salary_resumes WHERE id = ?').bind(resume.json.id).first<{ k: string }>())!.k;

    const i = intruder.client;
    expect((await i.get('/salary/profile')).json.profile).toBeNull();
    for (const [path, id] of [['benchmarks', bench.json.id], ['offers', offer.json.id], ['negotiations', neg.json.id], ['job-posts', post.json.id]] as const) {
      expect((await i.get(`/salary/${path}/${id}`)).status, path).toBe(404);
      expect((await i.patch(`/salary/${path}/${id}`, { notes: 'x' })).status, path).toBe(404);
      expect((await i.del(`/salary/${path}/${id}`)).status, path).toBe(404);
      expect((await i.get(`/salary/${path}`)).json.items, path).toEqual([]);
    }
    expect((await i.del(`/salary/resume/${resume.json.id}`)).status).toBe(404);
    expect((await i.get('/salary/resume')).json.resume).toBeNull();
    expect((await i.get(`/files/${key}`)).status).toBe(404);
    expect((await c.get(`/files/${key}`)).status).toBe(200);
    expect((await i.post(`/salary/negotiations/${neg.json.id}/follow-up-task`)).status).toBe(404);
    const summary = (await i.get('/salary/summary')).json;
    expect(summary).toMatchObject({ profile: null, benchmarkCount: 0, offers: { active: 0, total: 0 } });

    const activity = await env.DB.prepare('SELECT summary FROM activities WHERE user_id = ?').bind(owner.user.id).all<{ summary: string }>();
    expect(activity.results.map((a) => a.summary).join(' ')).not.toMatch(/LPA|₹|20000|550000|2000000/);
    const search = await c.get('/search?q=Secret');
    expect(JSON.stringify(search.json)).not.toContain('Secret Co');
  });

  it('stores markup as plain data and rejects malformed payloads', async () => {
    const { client } = await signup();
    const xss = '<img src=x onerror=alert(1)><script>alert(1)</script>';
    const o = await client.post('/salary/offers', { company: xss, role: xss, fixedAnnual: L(10) });
    expect(o.status).toBe(201);
    expect((await client.get(`/salary/offers/${o.json.id}`)).json.company).toBe(xss);
    const raw = await app.request('http://localhost/api/salary/offers', { method: 'POST', headers: { Cookie: client.cookie, 'CF-Connecting-IP': client.ip, 'Content-Type': 'application/json' }, body: '{"company":' }, env);
    expect(raw.status).toBe(400);
    expect((await client.post('/salary/offers', { company: 'x'.repeat(500), role: 'y', fixedAnnual: L(1) })).status).toBe(400);
    expect((await client.post('/schedule/recovery/apply', { items: [] })).status).toBe(400);
    expect((await act(client, 'missing-id', { action: 'complete' })).status).toBe(404);
  });

  it('refuses unauthenticated access to every new endpoint', async () => {
    for (const [method, path] of [
      ['GET', '/api/schedule/items?from=2026-10-09&to=2026-10-09'],
      ['GET', '/api/schedule/missed'],
      ['POST', '/api/schedule/recovery/apply'],
      ['GET', '/api/schedule/plans'],
      ['GET', '/api/salary/profile'],
      ['PUT', '/api/salary/profile'],
      ['GET', '/api/salary/offers'],
      ['POST', '/api/salary/resume'],
      ['POST', '/api/salary/practice'],
      ['GET', '/api/salary/roadmap'],
    ]) {
      const res = await app.request(`http://localhost${path}`, { method }, env);
      expect(res.status, `${method} ${path}`).toBe(401);
    }
  });
});
