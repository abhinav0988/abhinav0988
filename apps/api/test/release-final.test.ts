import { env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import { compareAttempts, evaluateNegotiation, languageFeedback, marketRolesOf, parseMarketRoles, type CoachContext } from '@progressstack/shared';
import { addDays, zonedTimeToUtc } from '../src/lib/dates';
import { localNow, proposeRecovery, type ScheduleSettings, type TaskRow } from '../src/lib/schedule';
import { isHourlyTick, runScheduled } from '../src/scheduled';
import { signup, type Client } from './helpers';

/** Final release coverage: cross-midnight conflicts, timezones, task reminders, market role filter and language coaching. */

const IST = 'Asia/Kolkata';
const L = (lpa: number) => Math.round(lpa * 100_000);
const MIN = 60_000;
type Json = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

async function task(client: Client, body: Record<string, unknown>) {
  const res = await client.post('/tasks', { category: 'study', status: 'pending', ...body });
  expect(res.status, JSON.stringify(res.json)).toBe(201);
  return res.json as Json;
}
const taskConflicts = async (client: Client, body: Record<string, unknown>) => {
  const res = await client.post('/schedule/check', body);
  expect(res.status, JSON.stringify(res.json)).toBe(200);
  return (res.json.conflicts as { kind: string; label: string }[]).filter((c) => c.kind === 'task').map((c) => c.label);
};
const startReminders = async (userId: string) =>
  (
    await env.DB.prepare(`SELECT title, dedupe_key AS k, created_at AS at FROM notifications WHERE user_id = ? AND kind = 'task_start' ORDER BY created_at`)
      .bind(userId)
      .all<{ title: string; k: string; at: number }>()
  ).results;
const tick = (ms: number) => runScheduled(env, ms, { hourly: false });

describe('zonedTimeToUtc', () => {
  it('converts wall time in IST, UTC and US zones, including DST gaps and overlaps', () => {
    expect(new Date(zonedTimeToUtc('2026-10-10', '00:30', IST)).toISOString()).toBe('2026-10-09T19:00:00.000Z');
    expect(new Date(zonedTimeToUtc('2026-10-10', '23:59', 'UTC')).toISOString()).toBe('2026-10-10T23:59:00.000Z');
    expect(new Date(zonedTimeToUtc('2026-07-01', '10:00', 'America/New_York')).toISOString()).toBe('2026-07-01T14:00:00.000Z');
    expect(new Date(zonedTimeToUtc('2026-12-01', '10:00', 'America/New_York')).toISOString()).toBe('2026-12-01T15:00:00.000Z');
    // 01:30 happens twice on the fall-back night; the first (EDT) instant is used.
    expect(new Date(zonedTimeToUtc('2026-11-01', '01:30', 'America/New_York')).toISOString()).toBe('2026-11-01T05:30:00.000Z');
    // 02:30 does not exist on the spring-forward night; it resolves with the pre-transition offset.
    expect(new Date(zonedTimeToUtc('2026-03-08', '02:30', 'America/New_York')).toISOString()).toBe('2026-03-08T07:30:00.000Z');
  });
});

describe('cross-midnight overlap detection', () => {
  it('detects overlaps across midnight in both directions and allows adjacent blocks', async () => {
    const { client } = await signup();
    const d = addDays(localNow(IST).date, 3);
    const d1 = addDays(d, 1);
    await task(client, { title: 'Late revision', dueDate: d, dueTime: '23:30', durationMin: 60 });
    expect(await taskConflicts(client, { date: d1, time: '00:10', durationMin: 40 })).toEqual(['Late revision']);
    expect(await taskConflicts(client, { date: d1, time: '00:30', durationMin: 30 })).toEqual([]);
    expect(await taskConflicts(client, { date: d, time: '23:00', durationMin: 30 })).toEqual([]);
    expect(await taskConflicts(client, { date: d, time: '22:45', durationMin: 60 })).toEqual(['Late revision']);

    const { client: other } = await signup();
    await task(other, { title: 'Early mock', dueDate: d1, dueTime: '00:10', durationMin: 40 });
    expect(await taskConflicts(other, { date: d, time: '23:30', durationMin: 60 })).toEqual(['Early mock']);
    expect(await taskConflicts(other, { date: d, time: '23:00', durationMin: 70 })).toEqual([]);
  });

  it('handles multi-hour blocks spanning midnight and excludes the task being edited', async () => {
    const { client } = await signup();
    const d = addDays(localNow(IST).date, 4);
    const t = await task(client, { title: 'Overnight project', dueDate: d, dueTime: '22:00', durationMin: 240 });
    expect(await taskConflicts(client, { date: addDays(d, 1), time: '01:00', durationMin: 30 })).toEqual(['Overnight project']);
    expect(await taskConflicts(client, { date: addDays(d, 1), time: '02:00', durationMin: 30 })).toEqual([]);
    expect(await taskConflicts(client, { date: d, time: '22:00', durationMin: 240, excludeTaskId: t.id })).toEqual([]);
  });

  it('recovery never places a task inside the previous evening block that runs past midnight', async () => {
    const { client, user } = await signup();
    const prev = addDays(localNow(IST).date, 4);
    const d = addDays(prev, 1);
    await task(client, { title: 'Late block', dueDate: prev, dueTime: '23:00', durationMin: 120 });
    const missed = await task(client, { title: 'Missed reading', dueDate: addDays(prev, -2), dueTime: '21:00', durationMin: 30 });
    const night = { workStart: null, workEnd: null, commuteMin: 0, studyStart: '00:00', studyEnd: '06:00', maxTasks: 5, studyTargetMin: 60, blocks: [] };
    const settings: ScheduleSettings = {
      autoRecover: false,
      templates: { weekday: night, saturday: night, sunday: night, leave: night, interview: night, busy: night, recovery: night },
      dayMap: ['sunday', 'weekday', 'weekday', 'weekday', 'weekday', 'weekday', 'saturday'],
      overrides: {},
    };
    const row = { ...missed, dueDate: addDays(prev, -2), dueTime: '21:00', durationMin: 30, priority: null, category: 'study' } as unknown as TaskRow;
    const [p] = await proposeRecovery(env.DB, user.id, IST, settings, [row], { nowMs: zonedTimeToUtc(prev, '23:50', IST) });
    expect(p).toMatchObject({ date: d, time: '01:00' });
  });

  it('uses real instants across a DST change', async () => {
    const { client } = await signup();
    expect((await client.patch('/me/preferences', { timezone: 'America/New_York' })).status).toBe(200);
    // 00:30 + 120 min on the fall-back night ends at 01:30 EST (06:30Z), i.e. after both 01:00–01:59 periods begin.
    await task(client, { title: 'DST block', dueDate: '2026-11-01', dueTime: '00:30', durationMin: 120 });
    expect(await taskConflicts(client, { date: '2026-11-01', time: '01:45', durationMin: 15 })).toEqual(['DST block']);
    expect(await taskConflicts(client, { date: '2026-11-01', time: '02:00', durationMin: 30 })).toEqual([]);
  });
});

describe('task start reminders', () => {
  it('rejects offsets outside 5/10/15/30/60 and stores valid ones', async () => {
    const { client } = await signup();
    const d = addDays(localNow(IST).date, 2);
    expect((await client.post('/tasks', { title: 'Bad', category: 'study', dueDate: d, dueTime: '10:00', reminderMin: 7 })).status).toBe(400);
    expect((await client.post('/tasks', { title: 'Bad', category: 'study', dueDate: d, dueTime: '10:00', reminderMin: -5 })).status).toBe(400);
    const ok = await task(client, { title: 'Good', dueDate: d, dueTime: '10:00', reminderMin: '30' });
    expect(ok.reminderMin).toBe(30);
    const off = await client.patch(`/tasks/${ok.id}`, { reminderMin: null });
    expect(off.json.reminderMin).toBeNull();
  });

  it('fires once inside the window, in the account timezone, and never early', async () => {
    const { client, user } = await signup();
    const d = addDays(localNow(IST).date, 2);
    await task(client, { title: 'Mock interview prep', dueDate: d, dueTime: '10:00', durationMin: 45, reminderMin: 15 });
    const start = zonedTimeToUtc(d, '10:00', IST);
    expect(start).toBe(Date.parse(`${d}T04:30:00Z`));

    await tick(start - 16 * MIN);
    expect(await startReminders(user.id)).toHaveLength(0);
    await tick(start - 14 * MIN);
    await tick(start - 9 * MIN);
    await tick(start - 4 * MIN);
    const sent = await startReminders(user.id);
    expect(sent).toHaveLength(1);
    expect(sent[0].title).toBe('Starts in 14 min (10:00): Mock interview prep');
    await tick(start + 11 * MIN);
    expect(await startReminders(user.id)).toHaveLength(1);
  });

  it('follows the account timezone (UTC vs IST)', async () => {
    const { client, user } = await signup();
    expect((await client.patch('/me/preferences', { timezone: 'UTC' })).status).toBe(200);
    const d = addDays(localNow('UTC').date, 2);
    await task(client, { title: 'UTC task', dueDate: d, dueTime: '10:00', reminderMin: 10 });
    await tick(Date.parse(`${d}T04:25:00Z`)); // 10:00 IST minus 5 min — wrong zone
    expect(await startReminders(user.id)).toHaveLength(0);
    await tick(Date.parse(`${d}T09:52:00Z`));
    expect((await startReminders(user.id)).map((r) => r.title)).toEqual(['Starts in 8 min (10:00): UTC task']);
  });

  it('moves with a reschedule and disappears on complete, cancel, start or delete', async () => {
    const { client, user } = await signup();
    const d = addDays(localNow(IST).date, 2);
    const t = await task(client, { title: 'Movable', dueDate: d, dueTime: '10:00', reminderMin: 5 });
    const start = zonedTimeToUtc(d, '10:00', IST);
    await tick(start - 3 * MIN);
    expect(await startReminders(user.id)).toHaveLength(1);

    expect((await client.post(`/schedule/tasks/${t.id}/action`, { action: 'reschedule', date: d, time: '11:00' })).status).toBe(200);
    expect(await startReminders(user.id)).toHaveLength(0);
    await tick(start - 3 * MIN);
    expect(await startReminders(user.id)).toHaveLength(0);
    await tick(start + 57 * MIN);
    const moved = await startReminders(user.id);
    expect(moved).toHaveLength(1);
    expect(moved[0].title).toContain('(11:00)');

    expect((await client.post(`/schedule/tasks/${t.id}/action`, { action: 'complete' })).status).toBe(200);
    expect(await startReminders(user.id)).toHaveLength(0);
    await tick(start + 58 * MIN);
    expect(await startReminders(user.id)).toHaveLength(0);

    for (const action of ['cancel', 'start'] as const) {
      const x = await task(client, { title: `To ${action}`, dueDate: d, dueTime: '12:00', reminderMin: 10 });
      await tick(zonedTimeToUtc(d, '12:00', IST) - 5 * MIN);
      expect((await startReminders(user.id)).some((r) => r.title.endsWith(`To ${action}`))).toBe(true);
      expect((await client.post(`/schedule/tasks/${x.id}/action`, { action })).status).toBe(200);
      expect((await startReminders(user.id)).some((r) => r.title.endsWith(`To ${action}`))).toBe(false);
    }

    const del = await task(client, { title: 'To delete', dueDate: d, dueTime: '13:00', reminderMin: 10 });
    await tick(zonedTimeToUtc(d, '13:00', IST) - 5 * MIN);
    expect((await startReminders(user.id)).some((r) => r.title.endsWith('To delete'))).toBe(true);
    expect((await client.del(`/tasks/${del.id}`)).status).toBe(200);
    expect((await startReminders(user.id)).some((r) => r.title.endsWith('To delete'))).toBe(false);
  });

  it('changes when the offset changes and stops when the reminder is switched off', async () => {
    const { client, user } = await signup();
    const d = addDays(localNow(IST).date, 2);
    const t = await task(client, { title: 'Offset change', dueDate: d, dueTime: '10:00', reminderMin: 60 });
    const start = zonedTimeToUtc(d, '10:00', IST);
    await tick(start - 50 * MIN);
    expect(await startReminders(user.id)).toHaveLength(1);
    await client.patch(`/tasks/${t.id}`, { reminderMin: 15 });
    expect(await startReminders(user.id)).toHaveLength(0);
    await tick(start - 40 * MIN);
    expect(await startReminders(user.id)).toHaveLength(0);
    await tick(start - 10 * MIN);
    expect(await startReminders(user.id)).toHaveLength(1);
    await client.patch(`/tasks/${t.id}`, { reminderMin: null });
    expect(await startReminders(user.id)).toHaveLength(0);
  });

  it('respects the task-reminder preference', async () => {
    const { client, user } = await signup();
    await client.patch('/me/preferences', { notificationSettings: { taskReminders: false } });
    const d = addDays(localNow(IST).date, 2);
    await task(client, { title: 'Muted', dueDate: d, dueTime: '10:00', reminderMin: 10 });
    await tick(zonedTimeToUtc(d, '10:00', IST) - 5 * MIN);
    expect(await startReminders(user.id)).toHaveLength(0);
  });

  it('gives each recurring occurrence its own reminder', async () => {
    const { client, user } = await signup();
    const startDate = addDays(localNow(IST).date, 1);
    const rec = await client.post('/schedule/recurrences', {
      title: 'Daily DSA',
      category: 'dsa',
      daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
      startTime: '07:00',
      durationMin: 60,
      startDate,
      reminderMin: 30,
    });
    expect(rec.status, JSON.stringify(rec.json)).toBe(201);
    expect(rec.json.reminderMin).toBe(30);
    const rows = await env.DB.prepare('SELECT id, due_date AS d, reminder_min AS r FROM tasks WHERE recurrence_id = ? ORDER BY due_date').bind(rec.json.id).all<{ id: string; d: string; r: number }>();
    expect(rows.results.length).toBeGreaterThan(1);
    expect(rows.results.every((r) => r.r === 30)).toBe(true);

    const [first, second] = rows.results;
    await tick(zonedTimeToUtc(first.d, '07:00', IST) - 20 * MIN);
    await tick(zonedTimeToUtc(second.d, '07:00', IST) - 20 * MIN);
    const keys = (await startReminders(user.id)).map((r) => r.k);
    expect(keys).toEqual([`task-start:${first.id}:${first.d}T07:00:30`, `task-start:${second.id}:${second.d}T07:00:30`]);

    const patched = await client.patch(`/schedule/recurrences/${rec.json.id}`, { reminderMin: 10 });
    expect(patched.status).toBe(200);
    const after = await env.DB.prepare(`SELECT reminder_min AS r FROM tasks WHERE recurrence_id = ? AND due_date > ? AND status = 'pending'`).bind(rec.json.id, second.d).all<{ r: number }>();
    expect(after.results.length).toBeGreaterThan(0);
    expect(after.results.every((r) => r.r === 10)).toBe(true);
  });

  it('runs hourly jobs only on the first five-minute tick of each hour', () => {
    expect(isHourlyTick(Date.parse('2026-10-10T05:00:00Z'))).toBe(true);
    expect(isHourlyTick(Date.parse('2026-10-10T05:04:59Z'))).toBe(true);
    expect(isHourlyTick(Date.parse('2026-10-10T05:05:00Z'))).toBe(false);
    expect(isHourlyTick(Date.parse('2026-10-10T05:55:00Z'))).toBe(false);
  });
});

describe('market role filter', () => {
  it('classifies free-text roles and levels into the supported families', () => {
    expect(marketRolesOf('Node.js Developer')).toEqual(['nodejs_developer']);
    expect(marketRolesOf('NodeJS Backend Developer')).toEqual(['nodejs_developer', 'backend_developer']);
    expect(marketRolesOf('Backend Engineer', 'SDE-2')).toEqual(['backend_engineer', 'sde_backend', 'sde2']);
    expect(marketRolesOf('Backend Engineer')).toEqual(['backend_engineer']);
    expect(marketRolesOf('Software Engineer - Backend')).toEqual(['sde_backend']);
    expect(marketRolesOf('SDE 1')).toEqual(['sde1']);
    expect(marketRolesOf('Software Development Engineer II')).toEqual(['sde2']);
    expect(marketRolesOf('Java Developer')).toEqual([]);
    expect(parseMarketRoles('sde2,bogus, nodejs_developer')).toEqual(['sde2', 'nodejs_developer']);
    expect(parseMarketRoles(undefined)).toEqual([]);
  });

  it('feeds only the selected roles into the estimate and explains exclusions', async () => {
    const { client } = await signup();
    const today = localNow(IST).date;
    await client.put('/salary/profile', { currentTitle: 'Node.js Developer', experienceYears: 3.5, currentCtc: L(5.5), fixedAnnual: L(5), currentLocation: 'Hyderabad', confirmed: true });
    const body = (role: string, level: string | null, lpa: number) => ({
      source: 'recruiter',
      retrievedDate: today,
      salaryType: 'total_cash',
      role,
      level,
      location: 'Hyderabad',
      experienceMin: 3,
      experienceMax: 5,
      minAnnual: L(lpa),
      medianAnnual: L(lpa + 2),
      maxAnnual: L(lpa + 4),
      confidence: 'medium',
    });
    expect((await client.post('/salary/benchmarks', body('Node.js Developer', null, 8))).status).toBe(201);
    expect((await client.post('/salary/benchmarks', body('Backend Engineer', 'SDE-2', 12))).status).toBe(201);
    expect((await client.post('/salary/benchmarks', body('Java Developer', null, 30))).status).toBe(201);

    const all = (await client.get('/salary/summary')).json.engine;
    expect(all.status).toBe('ok');
    expect(all.used).toHaveLength(3);
    expect(all.roles).toEqual([]);

    const two = (await client.get('/salary/summary?roles=nodejs_developer,sde2')).json.engine;
    expect(two.status).toBe('ok');
    expect(two.roles).toEqual(['nodejs_developer', 'sde2']);
    expect(two.used).toHaveLength(2);
    expect(two.excluded.map((e: Json) => e.reason)).toContain('Role is outside the selected roles');

    const one = (await client.get('/salary/summary?roles=sde2')).json.engine;
    expect(one.status).toBe('insufficient');
    expect(one.scenarios).toEqual([]);
    expect(one.market).toBeNull();
    expect(one.reasons.join(' ')).toMatch(/SDE-2/);

    const none = (await client.get('/salary/summary?roles=sde1')).json.engine;
    expect(none.status).toBe('insufficient');
    expect(none.used).toEqual([]);
  });
});

const coach: CoachContext = {
  currentCtc: L(5.5),
  fixedAnnual: L(5),
  variableAnnual: L(0.5),
  targetCtc: null,
  minAcceptable: null,
  experienceYears: 3,
  role: 'Node.js Developer',
  location: 'Hyderabad',
  noticeDays: 60,
  activeOffers: 0,
  bestOfferAnnual: null,
  resumeSkills: null,
  resumeText: null,
  topSkills: [],
  benchmarkCount: 0,
  marketMid: null,
};

describe('negotiation language coaching', () => {
  const SAMPLE = 'I am doing backend work and I have experience so I want more package.';

  it('corrects the sample answer without inventing facts', () => {
    const l = languageFeedback(SAMPLE, { experienceYears: 3, targetCtc: null, needsFigure: true });
    expect(l.corrections.map((c) => [c.original, c.corrected])).toEqual([
      ['I am doing backend work', 'I work on backend development'],
      ['I have experience', 'I have 3 years of experience'],
      ['so I want', 'That is why I am looking for'],
      ['more package', 'a higher package'],
    ]);
    expect(l.corrections.every((c) => c.why.length > 10)).toBe(true);
    expect(l.clarity.join(' ')).toMatch(/and…so/);
    expect(l.clarity.join(' ')).toMatch(/specific figure/);
    expect(l.structure.missing).toEqual(['acknowledge', 'close']);
    expect(l.vocabulary.map((v) => v.instead)).toContain('package');
    expect(l.improved).toBe(
      'Thank you for asking. I work on backend development and I have 3 years of experience. That is why I am looking for a higher package. Specifically, I am looking for [your target range in LPA]. I am open to discussing how we can get there.',
    );
    // Only the profile's own figure appears; unknown values stay as placeholders.
    expect(l.improved.match(/\d+(?:\.\d+)?/g)).toEqual(['3']);
  });

  it('uses placeholders when the profile lacks the fact, and fixes casing, hedges and run-ons', () => {
    const l = languageFeedback('i think maybe i have experience so i need more salary', { experienceYears: null, targetCtc: null, needsFigure: false });
    expect(l.corrections.map((c) => c.rule)).toEqual(['lowercase-i', 'vague-exp', 'so-want', 'more-noun', 'end-punctuation']);
    expect(l.confidence.join(' ')).toMatch(/i think maybe/);
    expect(l.improved).toBe('Thank you for asking. I have [N] years of experience. That is why I am looking for a higher salary. I am open to discussing how we can get there.');
  });

  it('leaves a well-formed answer alone', () => {
    const good =
      'Thank you for asking. I have 3 years of experience building Node.js APIs. Based on my research, I am looking for 12 to 14 LPA, and I am open to discussing the overall structure.';
    const l = languageFeedback(good, { experienceYears: 3, targetCtc: null, needsFigure: true });
    expect(l.corrections).toEqual([]);
    expect(l.clarity).toEqual([]);
    expect(l.confidence).toEqual([]);
    expect(l.structure.missing).toEqual([]);
    expect(l.improved).toBe(good);
  });

  it('keeps language feedback separate from the negotiation scores', () => {
    const e = evaluateNegotiation('expected_ctc', 0, SAMPLE, coach);
    expect(e.language.corrections.length).toBeGreaterThan(0);
    expect(e.scores).toEqual(evaluateNegotiation('expected_ctc', 0, SAMPLE, coach).scores);
    expect(e.suggested).toBeTruthy();
    expect(e.improvements.length).toBeGreaterThan(0);
  });

  it('compares attempts using recorded rule ids and scores only', () => {
    const before = languageFeedback(SAMPLE, { experienceYears: 3, targetCtc: null, needsFigure: true });
    const after = languageFeedback('Thank you. I have 3 years of experience, so I want more package.', { experienceYears: 3, targetCtc: null, needsFigure: true });
    const c = compareAttempts({ createdAt: 1, overall: 40, language: before }, { overall: 55, language: after });
    expect(c.overallDelta).toBe(15);
    expect(c.fixed).toEqual(['I am doing backend work', 'I have experience']);
    expect(c.repeated).toEqual(['so I want', 'more package']);
    expect(c.issuesDelta).toBeLessThan(0);
    expect(compareAttempts({ createdAt: 1, overall: 40, language: null }, { overall: 55, language: after }).issuesDelta).toBeNull();
  });

  it('returns language feedback and a comparison with the previous attempt from the API', async () => {
    const { client } = await signup();
    const first = await client.post('/salary/practice', { scenario: 'expected_ctc', turn: 0, answer: SAMPLE, track: false });
    expect(first.status).toBe(201);
    expect(first.json.language.corrections.length).toBe(4);
    expect(first.json.comparison).toBeNull();

    const second = await client.post('/salary/practice', { scenario: 'expected_ctc', turn: 0, answer: first.json.language.improved, track: false });
    expect(second.status).toBe(201);
    expect(second.json.comparison).toMatchObject({ previousOverall: first.json.scores.overall, fixed: expect.arrayContaining(['so I want', 'more package']) });
    expect(second.json.comparison.overallDelta).toBe(second.json.scores.overall - first.json.scores.overall);

    const other = await client.post('/salary/practice', { scenario: 'expected_ctc', turn: 1, answer: SAMPLE, track: false });
    expect(other.json.comparison).toBeNull();

    const history = (await client.get('/salary/practice')).json;
    expect(history.items[0].feedback.language.improved).toBeTruthy();
  });
});
