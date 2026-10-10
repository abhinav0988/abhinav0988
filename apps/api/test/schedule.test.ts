import { env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import { addDays } from '../src/lib/dates';
import { deriveState, localNow, proposeRecovery, defaultSettings, type TaskRow } from '../src/lib/schedule';
import { runScheduled } from '../src/scheduled';
import { signup, type Client } from './helpers';

const TZ = 'Asia/Kolkata';
const today = () => localNow(TZ).date;

const row = (over: Partial<TaskRow>): TaskRow => ({
  id: 't',
  title: 'Task',
  category: 'study',
  priority: null,
  dueDate: '2026-10-12',
  dueTime: null,
  durationMin: null,
  status: 'pending',
  done: 0,
  targetId: null,
  studyTopicId: null,
  startedAt: null,
  actualMin: 0,
  completedAt: null,
  skipReason: null,
  missCount: 0,
  notes: null,
  recurrenceId: null,
  originalDueDate: null,
  createdAt: 0,
  ...over,
});

async function task(client: Client, body: Record<string, unknown>) {
  const res = await client.post('/tasks', { category: 'study', status: 'pending', ...body });
  expect(res.status).toBe(201);
  return res.json as { id: string };
}

async function item(client: Client, id: string, date: string) {
  const res = await client.get(`/schedule/items?from=${date}&to=${date}`);
  expect(res.status).toBe(200);
  return (res.json.items as { id: string }[]).find((i) => i.id === id) as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
}

describe('schedule state rules', () => {
  const now = { date: '2026-10-12', minutes: 21 * 60 };

  it('marks a task missed only after its window ends and never in the future', () => {
    expect(deriveState(row({ dueTime: '20:00', durationMin: 60 }), now)).toEqual({ state: 'missed', overdue: false });
    expect(deriveState(row({ dueTime: '20:30', durationMin: 60 }), now)).toEqual({ state: 'pending', overdue: false });
    expect(deriveState(row({ dueTime: null }), now).state).toBe('pending');
    expect(deriveState(row({ dueDate: '2026-10-13', dueTime: '06:00' }), now).state).toBe('pending');
    expect(deriveState(row({ dueDate: '2026-10-11' }), now)).toEqual({ state: 'missed', overdue: true });
  });

  it('keeps started, completed, skipped and cancelled tasks out of missed', () => {
    expect(deriveState(row({ dueDate: '2026-10-11', startedAt: 1 }), now)).toEqual({ state: 'in_progress', overdue: true });
    expect(deriveState(row({ dueDate: '2026-10-11', actualMin: 10 }), now).state).toBe('paused');
    expect(deriveState(row({ dueDate: '2026-10-11', status: 'complete' }), now).state).toBe('completed');
    expect(deriveState(row({ status: 'cancel', skipReason: 'Sick' }), now).state).toBe('skipped');
    expect(deriveState(row({ status: 'cancel' }), now).state).toBe('cancelled');
  });
});

describe('schedule API', () => {
  it('derives missed and overdue for real tasks without changing them', async () => {
    const { client } = await signup();
    const yesterday = addDays(today(), -1);
    const past = await task(client, { title: 'Old study', dueDate: yesterday, dueTime: '06:00', durationMin: 30 });
    const future = await task(client, { title: 'Future study', dueDate: addDays(today(), 1), dueTime: '00:15' });
    const res = await client.get(`/schedule/items?from=${yesterday}&to=${addDays(today(), 1)}`);
    const items = res.json.items as Record<string, unknown>[];
    expect(items.find((i) => i.id === past.id)).toMatchObject({ state: 'missed', overdue: true, status: 'pending' });
    expect(items.find((i) => i.id === future.id)).toMatchObject({ state: 'pending', overdue: false });
    expect(res.json.overdueTotal).toBe(1);
    expect(res.json.days).toHaveLength(3);
  });

  it('runs start, pause, complete, skip and reopen with timestamps and validation', async () => {
    const { client } = await signup();
    const date = addDays(today(), 1);
    const a = await task(client, { title: 'DSA block', dueDate: date, dueTime: '21:00', durationMin: 60 });
    const b = await task(client, { title: 'Reading', dueDate: date, dueTime: '22:00', durationMin: 30 });

    const started = await client.post(`/schedule/tasks/${a.id}/action`, { action: 'start' });
    expect(started.status).toBe(200);
    expect(started.json.state).toBe('in_progress');
    expect(started.json.startedAt).toBeTypeOf('number');

    await client.post(`/schedule/tasks/${b.id}/action`, { action: 'start' });
    expect((await item(client, a.id, date)).startedAt).toBeNull();
    expect((await item(client, b.id, date)).state).toBe('in_progress');

    const done = await client.post(`/schedule/tasks/${b.id}/action`, { action: 'complete' });
    expect(done.json).toMatchObject({ state: 'completed', status: 'complete', done: true, startedAt: null });
    expect(done.json.completedAt).toBeTypeOf('number');

    expect((await client.post(`/schedule/tasks/${a.id}/action`, { action: 'skip' })).status).toBe(400);
    const skipped = await client.post(`/schedule/tasks/${a.id}/action`, { action: 'skip', reason: 'Office ran late' });
    expect(skipped.json).toMatchObject({ state: 'skipped', skipReason: 'Office ran late' });
    expect((await client.post(`/schedule/tasks/${a.id}/action`, { action: 'start' })).status).toBe(409);

    const reopened = await client.post(`/schedule/tasks/${a.id}/action`, { action: 'reopen' });
    expect(reopened.json).toMatchObject({ state: 'pending', skipReason: null });

    const noted = await client.post(`/schedule/tasks/${a.id}/action`, { action: 'notes', notes: 'Focus on sliding window' });
    expect(noted.json.notes).toBe('Focus on sliding window');
  });

  it('updates the linked goal once when a task is completed from the schedule', async () => {
    const { client } = await signup();
    const goal = await client.post('/targets', {
      title: 'Study hours',
      category: 'study',
      type: 'hours',
      targetValue: 10,
      startDate: today(),
      targetDate: addDays(today(), 30),
      autoTrack: false,
    });
    const t = await task(client, { title: 'Plan', dueDate: today(), durationMin: 90, targetId: goal.json.id });
    await client.post(`/schedule/tasks/${t.id}/action`, { action: 'complete' });
    await client.post(`/schedule/tasks/${t.id}/action`, { action: 'complete' });
    expect((await client.get(`/targets/${goal.json.id}`)).json.currentValue).toBe(1.5);
    await client.post(`/schedule/tasks/${t.id}/action`, { action: 'reopen' });
    expect((await client.get(`/targets/${goal.json.id}`)).json.currentValue).toBe(0);
  });

  it('proposes recovery slots, applies them once, and counts the miss', async () => {
    const { client } = await signup();
    const yesterday = addDays(today(), -1);
    const missed = await task(client, { title: '[DSA D02] Two pointers', dueDate: yesterday, dueTime: '21:00', durationMin: 60, priority: 'high' });
    const meal = await task(client, { title: 'Dinner and refresh', category: 'personal', dueDate: yesterday, dueTime: '20:30' });

    const res = await client.get('/schedule/missed');
    expect(res.status).toBe(200);
    expect(res.json.items.map((i: { id: string }) => i.id).sort()).toEqual([missed.id, meal.id].sort());
    const proposal = res.json.proposals.find((p: { taskId: string }) => p.taskId === missed.id);
    expect(res.json.proposals.some((p: { taskId: string }) => p.taskId === meal.id)).toBe(false);
    expect(proposal.date >= today()).toBe(true);
    expect(proposal.time).toMatch(/^\d{2}:\d{2}$/);

    const body = { items: [{ taskId: missed.id, date: proposal.date, time: proposal.time }] };
    expect((await client.post('/schedule/recovery/apply', body)).json.applied).toBe(1);
    expect((await client.post('/schedule/recovery/apply', body)).json.applied).toBe(0);

    const moved = await client.get(`/tasks/${missed.id}`);
    expect(moved.json).toMatchObject({ dueDate: proposal.date, dueTime: proposal.time, originalDueDate: yesterday, missCount: 1 });
    const count = await env.DB.prepare('SELECT COUNT(*) AS n FROM tasks WHERE title = ?').bind('[DSA D02] Two pointers').first<{ n: number }>();
    expect(count?.n).toBe(1);
  });

  it('does not place recovery inside office hours or over existing tasks', async () => {
    const settings = defaultSettings();
    settings.dayMap = Array(7).fill('weekday');
    const { user, client } = await signup();
    const day = addDays(today(), 1);
    await task(client, { title: 'Booked', dueDate: day, dueTime: '21:00', durationMin: 120 });
    const lateTonight = Date.parse(`${today()}T18:29:00Z`);
    const [p] = await proposeRecovery(env.DB, user.id, TZ, settings, [row({ id: 'x', dueDate: addDays(today(), -1), durationMin: 30 })], {
      nowMs: lateTonight,
    });
    expect(p).toMatchObject({ date: day, time: '23:00', template: 'weekday' });
  });

  it('flags office and task conflicts', async () => {
    const { client } = await signup();
    let monday = addDays(today(), 1);
    while (new Date(`${monday}T00:00:00Z`).getUTCDay() !== 1) monday = addDays(monday, 1);
    await task(client, { title: 'Evening study', dueDate: monday, dueTime: '21:00', durationMin: 60 });
    const office = await client.post('/schedule/check', { date: monday, time: '10:00', durationMin: 30 });
    expect(office.json.template).toBe('weekday');
    expect(office.json.conflicts.map((c: { kind: string }) => c.kind)).toEqual(['office']);
    const overlap = await client.post('/schedule/check', { date: monday, time: '21:30', durationMin: 30 });
    expect(overlap.json.conflicts).toEqual([{ kind: 'task', label: 'Evening study' }]);
  });

  it('generates recurring occurrences idempotently and never recreates deleted ones', async () => {
    const { client, user } = await signup();
    const rec = await client.post('/schedule/recurrences', {
      title: 'Daily English speaking',
      category: 'communication',
      daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
      startTime: '22:00',
      durationMin: 20,
      startDate: today(),
    });
    expect(rec.status).toBe(201);
    expect(rec.json.generated).toBe(29);
    const count = async () =>
      (await env.DB.prepare('SELECT COUNT(*) AS n FROM tasks WHERE user_id = ? AND recurrence_id = ?').bind(user.id, rec.json.id).first<{ n: number }>())!.n;
    expect(await count()).toBe(29);

    await runScheduled(env);
    await runScheduled(env);
    expect(await count()).toBe(29);

    const one = await env.DB.prepare('SELECT id FROM tasks WHERE recurrence_id = ? AND due_date = ?').bind(rec.json.id, addDays(today(), 3)).first<{ id: string }>();
    expect((await client.del(`/tasks/${one!.id}`)).status).toBe(200);
    await runScheduled(env);
    expect(await count()).toBe(28);

    const patched = await client.patch(`/schedule/recurrences/${rec.json.id}`, { startTime: '06:30', daysOfWeek: [1] });
    expect(patched.status).toBe(200);
    const times = await env.DB.prepare('SELECT DISTINCT due_time AS t FROM tasks WHERE recurrence_id = ? AND due_date >= ?').bind(rec.json.id, today()).all<{ t: string }>();
    expect(times.results.map((r) => r.t)).toEqual(['06:30']);

    expect((await client.del(`/schedule/recurrences/${rec.json.id}?removeFuture=1`)).status).toBe(200);
    expect(await count()).toBe(0);
  });

  it('keeps schedule data private between users', async () => {
    const owner = await signup();
    const other = await signup();
    const t = await task(owner.client, { title: 'Mine', dueDate: today() });
    const rec = await owner.client.post('/schedule/recurrences', {
      title: 'Mine weekly',
      category: 'study',
      daysOfWeek: [1],
      startTime: '21:00',
      durationMin: 30,
      startDate: today(),
    });
    expect((await other.client.post(`/schedule/tasks/${t.id}/action`, { action: 'complete' })).status).toBe(404);
    expect((await other.client.patch(`/schedule/recurrences/${rec.json.id}`, { title: 'x' })).status).toBe(404);
    expect((await other.client.post('/schedule/recovery/apply', { items: [{ taskId: t.id, date: today() }] })).json).toMatchObject({
      applied: 0,
      skipped: [t.id],
    });
    expect((await other.client.get(`/schedule/items?from=${today()}&to=${today()}`)).json.items).toEqual([]);
  });

  it('validates settings and leaves missed tasks alone unless auto-recovery is on', async () => {
    const { client } = await signup();
    const settings = (await client.get('/schedule/settings')).json;
    expect(settings.autoRecover).toBe(false);
    expect(settings.templates.saturday.workStart).toBeNull();
    expect((await client.put('/schedule/settings', { ...settings, dayMap: settings.dayMap.slice(1) })).status).toBe(400);
    const busy = { ...settings, overrides: { [addDays(today(), 2)]: 'busy' } };
    expect((await client.put('/schedule/settings', busy)).json.overrides).toEqual(busy.overrides);
    expect(settings.templates.recovery.maxTasks).toBe(2);
    const recovery = { ...settings, overrides: { [addDays(today(), 3)]: 'recovery' } };
    expect((await client.put('/schedule/settings', recovery)).json.overrides).toEqual(recovery.overrides);

    const missed = await task(client, { title: 'Missed study', dueDate: addDays(today(), -2) });
    await runScheduled(env);
    expect((await client.get(`/tasks/${missed.id}`)).json.dueDate).toBe(addDays(today(), -2));
  });

  it('returns a daily review that points at the existing journal entry', async () => {
    const { client } = await signup();
    await task(client, { title: 'Done today', dueDate: today(), status: 'complete' });
    const first = await client.get(`/schedule/review?date=${today()}`);
    expect(first.json.entryId).toBeNull();
    expect(first.json.completed).toHaveLength(1);
    const entry = await client.post('/journal', { entryDate: today(), title: first.json.title, category: 'learning' });
    expect(entry.status).toBe(201);
    expect((await client.get(`/schedule/review?date=${today()}`)).json.entryId).toBe(entry.json.id);
  });

  it('reports plan progress and insights from real records only', async () => {
    const { client } = await signup();
    const goal = await client.post('/targets', {
      title: '30 day plan',
      category: 'study',
      type: 'count',
      targetValue: 3,
      startDate: addDays(today(), -2),
      targetDate: addDays(today(), 27),
      autoTrack: false,
    });
    await task(client, { title: 'Day 1', dueDate: addDays(today(), -2), targetId: goal.json.id, status: 'complete' });
    await task(client, { title: 'Day 2', dueDate: addDays(today(), -1), targetId: goal.json.id });
    await task(client, { title: 'Day 3', dueDate: today(), targetId: goal.json.id });
    const plans = await client.get('/schedule/plans');
    const g = plans.json.goals.find((x: { id: string }) => x.id === goal.json.id);
    expect(g).toMatchObject({ totalTasks: 3, completed: 1, missed: 1, pending: 1, dayIndex: 3, totalDays: 30, completedDays: 1, missedDays: 1 });
    const days = await client.get(`/schedule/plans/target/${goal.json.id}/days`);
    expect(days.json.days.map((d: { status: string }) => d.status)).toEqual(['completed', 'missed', 'today']);

    const insights = await client.get('/schedule/insights');
    expect(insights.json.interview.readiness).toBeNull();
    expect(insights.json.communication.trend).toBeNull();
    expect(insights.json.weakPoints.total).toBe(0);

    const report = await client.get('/schedule/report?period=week');
    expect(report.status).toBe(200);
    expect(report.json.daily.length).toBe(7);
  });
});
