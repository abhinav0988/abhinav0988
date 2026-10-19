import { describe, expect, it } from 'vitest';
import { env } from 'cloudflare:test';
import { sleepMinutes } from '@progressstack/shared';
import { signup } from './helpers';

const base = { module: 'water', kind: 'log', title: 'Synthetic QA', date: '2026-10-16', time: '09:00', amount: 250, status: 'completed', details: {} };
const meal = { name: 'Labelled test food', quantity: 150, basisQuantity: 100, unit: 'g', calories: 200, protein: 10, carbs: 20, fat: 5, fiber: 2, sugar: 3, sodium: 100 };
describe('Self-care workflow acceptance', () => {
  it('retries a stable operation once and rejects conflicting reuse across modules', async () => {
    const { client } = await signup();
    const body = { operationId: 'qa-operation-1', input: base };
    const results = await Promise.all([client.post('/self-care/records', body), client.post('/self-care/records', body)]);
    expect(results.map(r => r.status)).toEqual([201, 201]);
    expect(results[0].json.id).toBe(results[1].json.id);
    expect((await client.get('/self-care/entries?module=water')).json.total).toBe(1);
    expect((await client.post('/self-care/records', { ...body, input: { ...base, amount: 500 } })).status).toBe(409);
    const other = await signup();
    expect((await other.client.post('/self-care/records', body)).json.id).not.toBe(results[0].json.id);
  });
  it('calculates meal portions and atomically replaces and deletes projected items', async () => {
    const { client } = await signup();
    const created = await client.post('/self-care/entries', { ...base, module: 'food', details: { mealItems: JSON.stringify([meal]) } });
    expect(created.status).toBe(201);
    expect(created.json).toMatchObject({ amount: 300, details: { protein: 15, sodium: 150 } });
    const rows = () => env.DB.prepare('SELECT * FROM care_meal_items WHERE entry_id = ?').bind(created.json.id).all();
    expect((await rows()).results).toHaveLength(1);
    const changed = await client.patch(`/self-care/entries/${created.json.id}`, { details: { mealItems: JSON.stringify([{ ...meal, quantity: 50 }, { ...meal, name: 'Second', quantity: 100 }]) } });
    expect(changed.status).toBe(200);
    expect(changed.json.amount).toBe(300);
    expect((await rows()).results).toHaveLength(2);
    expect((await client.patch(`/self-care/entries/${created.json.id}`, { details: { mealItems: '[{"name":"bad"}]' } })).status).toBe(400);
    expect((await rows()).results).toHaveLength(2);
    await client.del(`/self-care/entries/${created.json.id}`);
    expect((await rows()).results).toHaveLength(0);
  });
  it('persists workout lifecycle, rejects stale versions and projects sets', async () => {
    const { client } = await signup();
    const created = await client.post('/self-care/entries', { ...base, module: 'fitness', status: 'planned', amount: 0, details: { workoutSets: JSON.stringify([{ exercise: 'Squat', reps: 10, weight: 20, unit: 'kg', completed: false, restSeconds: 60 }]) } });
    expect(created.status).toBe(201);
    const url = `/self-care/entries/${created.json.id}/workout-action`;
    const started = await client.post(url, { action: 'start', version: created.json.updatedAt });
    expect(started.status).toBe(200);
    expect(started.json.details.workoutState).toBe('in_progress');
    expect((await client.post(url, { action: 'pause', version: created.json.updatedAt })).status).toBe(409);
    const paused = await client.post(url, { action: 'pause', version: started.json.updatedAt });
    expect(paused.status).toBe(200);
    expect((await client.patch(`/self-care/entries/${created.json.id}`, { details: { ...paused.json.details, elapsedMs: 999999 } })).status).toBe(400);
    const complete = await client.post(url, { action: 'complete', version: paused.json.updatedAt });
    expect(complete.status).toBe(200);
    expect(complete.json.status).toBe('completed');
    expect((await client.get(`/self-care/entries/${created.json.id}`)).json.details.workoutState).toBe('completed');
    expect((await env.DB.prepare('SELECT * FROM care_workout_sets WHERE entry_id = ?').bind(created.json.id).all()).results).toHaveLength(1);
  });
  it('undoes a Taken dose, restores inventory and retains private correction/deletion history', async () => {
    const { client } = await signup();
    const item = await client.post('/self-care/entries', { ...base, module: 'medicine', kind: 'item', status: 'active', details: { stock: 10 } });
    const dose = await client.post('/self-care/entries', { ...base, module: 'medicine', amount: 2, parentId: item.json.id, details: { outcome: 'Taken' } });
    expect((await client.get(`/self-care/entries/${item.json.id}`)).json.usage.remaining).toBe(8);
    expect((await client.patch(`/self-care/entries/${dose.json.id}`, { status: 'planned' })).json.status).toBe('planned');
    expect((await client.get(`/self-care/entries/${item.json.id}`)).json.usage.remaining).toBe(10);
    await client.del(`/self-care/entries/${dose.json.id}`);
    const audit = await client.get(`/self-care/entries/${dose.json.id}/audit`);
    expect(audit.json.items.map((r: { action: string }) => r.action)).toEqual(['deleted', 'updated', 'created']);
    expect(audit.json.items[1].before.details.outcome).toBe('Taken');
    const other = await signup();
    expect((await other.client.get(`/self-care/entries/${dose.json.id}/audit`)).json.items).toEqual([]);
  });
  it('computes cross-midnight sleep and rejects malformed or impossible inputs', async () => {
    expect(sleepMinutes('23:00', '07:00', 20)).toBe(460);
    expect(() => sleepMinutes('25:00', '07:00')).toThrow();
    expect(() => sleepMinutes('23:00', '07:00', -10)).toThrow();
    const { client } = await signup();
    const saved = await client.post('/self-care/entries', { ...base, module: 'sleep', details: { bedtime: '23:00', wakeTime: '07:00', latency: 20 } });
    expect(saved.status).toBe(201);
    expect(saved.json.amount).toBe(460);
    expect((await client.post('/self-care/entries', { ...base, module: 'sleep', details: { bedtime: '07:00', wakeTime: '07:00' } })).status).toBe(400);
  });
  it('snoozes into one owned reminder and returns a bounded future notification plan', async () => {
    const { client } = await signup();
    const date = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
    const reminder = await client.post('/self-care/reminders', { module: 'water', title: 'QA reminder', date, time: '12:00', timezone: 'UTC', repeat: 'daily' });
    expect(reminder.status).toBe(201);
    const path = `/self-care/reminders/${reminder.json.id}/snooze`;
    expect((await client.post(path, { minutes: 10 })).status).toBe(200);
    await client.post(path, { minutes: 15 });
    expect((await client.get('/self-care/reminders')).json.total).toBe(2);
    const plan = await client.get('/self-care/notification-plan');
    expect(plan.status).toBe(200);
    expect(plan.json.items.length).toBeGreaterThan(0);
    expect(plan.json.items.every((item: { at: number }) => item.at > Date.now())).toBe(true);
    const other = await signup();
    expect((await other.client.post(path, { minutes: 10 })).status).toBe(404);
  });
});

it('projects care into schedule/calendar with one source state and no task copies', async () => {
  const { client } = await signup();
  const care = await client.post('/self-care/entries', { ...base, module: 'medicine', status: 'planned' });
  expect(care.status).toBe(201);
  const schedule = await client.get('/schedule/items?from=2026-10-16&to=2026-10-16');
  expect(schedule.status).toBe(200);
  expect(schedule.json.care).toEqual([expect.objectContaining({ sourceId: care.json.id, source: 'self-care', status: 'planned' })]);
  expect(schedule.json.items).toEqual([]);
  const calendar = await client.get('/calendar?from=2026-10-16&to=2026-10-16&types=self_care');
  expect(calendar.json.items).toEqual([expect.objectContaining({ sourceId: care.json.id, source: 'self-care', done: false })]);
  await client.patch(`/self-care/entries/${care.json.id}`, { status: 'completed' });
  const updated = await client.get('/calendar?from=2026-10-16&to=2026-10-16&types=self_care');
  expect(updated.json.items).toEqual([expect.objectContaining({ sourceId: care.json.id, done: true })]);
  const other = await signup();
  expect((await other.client.get('/schedule/items?from=2026-10-16&to=2026-10-16')).json.care).toEqual([]);
  expect((await client.post(`/schedule/tasks/${care.json.id}/action`, { action: 'complete' })).status).toBe(404);
});

it('rejects concurrent duplicate medicine slots and preserves stock on correction', async () => {
  const { client } = await signup();
  const item = await client.post('/self-care/entries', { ...base, module: 'medicine', kind: 'item', status: 'active', details: { stock: 10 } });
  const input = { ...base, module: 'medicine', amount: 1, parentId: item.json.id };
  const doses = await Promise.all([client.post('/self-care/entries', input), client.post('/self-care/entries', input)]);
  expect(doses.map(r => r.status).sort()).toEqual([201, 409]);
  expect((await client.get(`/self-care/entries/${item.json.id}`)).json.usage.remaining).toBe(9);
  const dose = doses.find(r => r.status === 201)!;
  await client.patch(`/self-care/entries/${dose.json.id}`, { amount: 2 });
  expect((await client.get(`/self-care/entries/${item.json.id}`)).json.usage.remaining).toBe(8);
  expect((await client.get(`/self-care/entries/${dose.json.id}/audit`)).json.items).toHaveLength(2);
});

it('persists reading timer transitions and blocks forged elapsed values', async () => {
  const { client } = await signup();
  const row = await client.post('/self-care/entries', { ...base, module: 'reading', status: 'planned', amount: 0 });
  const path = `/self-care/entries/${row.json.id}/session-action`;
  const started = await client.post(path, { action: 'start', version: row.json.updatedAt });
  expect(started.status).toBe(200);
  expect(started.json.details.sessionState).toBe('in_progress');
  expect((await client.get(`/self-care/entries/${row.json.id}`)).json.details.startedAt).toBeGreaterThan(0);
  const paused = await client.post(path, { action: 'pause', version: started.json.updatedAt });
  expect(paused.status).toBe(200);
  expect((await client.patch(`/self-care/entries/${row.json.id}`, { details: {} })).status).toBe(400);
  expect((await client.patch(`/self-care/entries/${row.json.id}`, { details: { ...paused.json.details, elapsedMs: 123456 } })).status).toBe(400);
  const resumed = await client.post(path, { action: 'resume', version: paused.json.updatedAt });
  expect(resumed.status).toBe(200);
  const complete = await client.post(path, { action: 'complete', version: resumed.json.updatedAt });
  expect(complete.json.status).toBe('completed');
  expect(complete.json.amount).toBeGreaterThanOrEqual(0);
});

it('verifies reminder read/edit/delete contracts with owner isolation', async () => {
  const { client } = await signup();
  const created = await client.post('/self-care/reminders', { module: 'habits', title: 'QA reminder CRUD', date: base.date, time: '09:00', timezone: 'Asia/Riyadh', repeat: 'weekly' });
  const url = `/self-care/reminders/${created.json.id}`;
  expect((await client.get(url)).status).toBe(200);
  expect((await client.patch(url, { time: '10:00', enabled: false })).json).toMatchObject({ time: '10:00', enabled: false });
  const other = await signup();
  expect((await other.client.get(url)).status).toBe(404);
  expect((await other.client.del(url)).status).toBe(404);
  expect((await client.del(url)).status).toBe(200);
  expect((await client.get(url)).status).toBe(404);
});

it('uses selected reminder weekdays consistently in backend delivery and device plans', async () => {
  const { client } = await signup();
  const created = await client.post('/self-care/reminders', { module: 'habits', title: 'Weekday QA', date: '2026-10-01', time: '09:00', repeat: 'weekly', weekdays: '5,1,5', timezone: 'UTC' });
  expect(created.status).toBe(201);
  expect(created.json.weekdays).toBe('1,5');
  const { selfCareReminders } = await import('../src/lib/selfCareReminders');
  await selfCareReminders(env.DB, Date.parse('2026-10-15T10:00:00Z'));
  expect((await client.get('/notifications')).json.items).toHaveLength(0);
  await selfCareReminders(env.DB, Date.parse('2026-10-16T10:00:00Z'));
  expect((await client.get('/notifications')).json.items).toHaveLength(1);
  const plan = await client.get('/self-care/notification-plan');
  expect(plan.json.items.filter((item: { reminderId: string }) => item.reminderId === created.json.id).every((item: { at: number }) => [1,5].includes(new Date(item.at).getUTCDay()))).toBe(true);
  expect((await client.patch(`/self-care/reminders/${created.json.id}`, { weekdays: '7' })).status).toBe(400);
});

it('preserves taken medicine history when its primary schedule time changes', async () => {
  const { client } = await signup();
  const item = await client.post('/self-care/entries', { ...base, module: 'medicine', kind: 'item', status: 'active', amount: 1, repeat: 'daily' });
  const { syncCareRoutines } = await import('../src/lib/selfCareRoutines');
  const now=Date.parse('2026-10-16T09:00:00Z');
  await syncCareRoutines(env.DB, now, item.json.id);
  const original = await client.get(`/self-care/entries?parentId=${item.json.id}&from=2026-10-16&to=2026-10-16`);
  await client.patch(`/self-care/entries/${original.json.items[0].id}`, { status: 'completed' });
  await client.patch(`/self-care/entries/${item.json.id}`, { time: '10:00' });
  await syncCareRoutines(env.DB, now, item.json.id);
  const rows = await client.get(`/self-care/entries?parentId=${item.json.id}&from=2026-10-16&to=2026-10-16`);
  expect(rows.json.items).toEqual(expect.arrayContaining([expect.objectContaining({ time: '09:00', status: 'completed' }), expect.objectContaining({ time: '10:00', status: 'planned' })]));
  expect(rows.json.total).toBe(2);
});

it('changes device notification identities when account quiet hours move delivery', async () => {
  const { client, user } = await signup();
  const date = new Date(Date.now()+86400000).toISOString().slice(0,10);
  const rule = await client.post('/self-care/reminders', { module:'water', title:'QA quiet hours', date, time:'12:00', timezone:'UTC', repeat:'once' });
  await env.DB.prepare('UPDATE user_preferences SET quiet_hours_enabled=0 WHERE user_id=?').bind(user.id).run();
  const before = (await client.get('/self-care/notification-plan')).json.items.find((item: { reminderId: string }) => item.reminderId===rule.json.id);
  await env.DB.prepare("UPDATE user_preferences SET timezone='UTC',quiet_hours_enabled=1,quiet_hours_start='00:00',quiet_hours_end='23:59' WHERE user_id=?").bind(user.id).run();
  const after = (await client.get('/self-care/notification-plan')).json.items.find((item: { reminderId: string }) => item.reminderId===rule.json.id);
  expect(after.at).toBeGreaterThan(before.at);
  expect(after.id).not.toBe(before.id);
});

it('retains a recently due device alarm so foreground polling cannot cancel delayed Android delivery', async () => {
  const { client } = await signup();
  const at=new Date(Date.now()-5*60000);
  const rule=await client.post('/self-care/reminders', { module:'water',title:'QA late alarm',date:at.toISOString().slice(0,10),time:at.toISOString().slice(11,16),timezone:'UTC',repeat:'once' });
  await client.patch('/me/preferences',{quietHoursEnabled:false});
  const plan=await client.get('/self-care/notification-plan');
  expect(plan.json.lateDeliveryGraceMinutes).toBe(60);
  expect(plan.json.items.some((item: { reminderId: string }) => item.reminderId===rule.json.id)).toBe(true);
  await client.del(`/self-care/reminders/${rule.json.id}`);
  expect((await client.get('/self-care/notification-plan')).json.items.some((item: { reminderId: string }) => item.reminderId===rule.json.id)).toBe(false);
});

it('persists set completion atomically, rejects stale edits and preserves server-owned rest deadlines', async () => {
  const { client } = await signup(); const { client: other } = await signup();
  const saved = await client.post('/self-care/entries', { ...base, module: 'fitness', amount: 0, status: 'planned', details: { workoutSets: JSON.stringify([{ exercise: 'Squat', reps: 10, weight: 20, unit: 'kg', completed: false, restSeconds: 60 }]) } });
  const url = `/self-care/entries/${saved.json.id}`;
  const started = await client.post(url + '/workout-action', { action: 'start', version: saved.json.updatedAt });
  expect(started.status).toBe(200);
  const done = await client.post(url + '/set-action', { index: 0, completed: true, version: started.json.updatedAt });
  expect(done.status).toBe(200); expect(done.json.details.restUntil).toBeGreaterThan(Date.now());
  expect(JSON.parse(done.json.details.workoutSets)[0].completed).toBe(true);
  expect((await env.DB.prepare('SELECT completed FROM care_workout_sets WHERE entry_id = ?').bind(saved.json.id).first<{ completed: number }>())?.completed).toBe(1);
  expect((await client.post(url + '/set-action', { index: 0, completed: false, version: started.json.updatedAt })).status).toBe(409);
  expect((await other.post(url + '/set-action', { index: 0, completed: false, version: done.json.updatedAt })).status).toBe(404);
  expect((await client.post(url + '/set-action', { index: 99, completed: true, version: done.json.updatedAt })).status).toBe(400);
  expect((await client.patch(url, { notes: 'Edit while timer is running', details: done.json.details })).status).toBe(200);
  const current = await client.get(url);
  expect((await client.patch(url, { details: { ...current.json.details, restUntil: 0 } })).status).toBe(400);
  const undo = await client.post(url + '/set-action', { index: 0, completed: false, version: current.json.updatedAt });
  expect(undo.status).toBe(200);expect(undo.json.details.restUntil).toBe(0);
});

it('uses explicit sleep dates and timezone across DST and rejects gaps and impossible stages', async () => {
  const { client } = await signup();
  for (const [bedDate, wakeDate, expected] of [['2026-03-07','2026-03-08',420],['2026-10-31','2026-11-01',540]] as const) {
    const result = await client.post('/self-care/entries', { ...base, module: 'sleep', date: wakeDate, details: { bedDate, wakeDate, bedtime: '23:00', wakeTime: '07:00', timezone: 'America/New_York' } });
    expect(result.status).toBe(201);expect(result.json.amount).toBe(expected);
    expect((await client.patch(`/self-care/entries/${result.json.id}`, { notes: 'Preserves explicit sleep timezone' })).json.amount).toBe(expected);
  }
  expect((await client.post('/self-care/entries', { ...base, module: 'sleep', details: { bedDate:'2026-03-08',wakeDate:'2026-03-08',bedtime:'02:30',wakeTime:'07:00',timezone:'America/New_York' } })).status).toBe(400);
  expect((await client.post('/self-care/entries', { ...base, module: 'sleep', details: { bedtime:'23:00',wakeTime:'07:00',deep:300,rem:300 } })).status).toBe(400);
  expect((await client.post('/self-care/entries', { ...base, module: 'sleep', details: { bedtime:'23:00',wakeTime:'07:00',timezone:'Not/AZone' } })).status).toBe(400);
});

it('saves ordered skincare steps, calculates only completed usage and rejects foreign products', async () => {
  const { client } = await signup(); const { client: other } = await signup();
  const product = await client.post('/self-care/entries', { ...base, module: 'skincare', kind: 'item', status: 'active', title: 'QA serum', details: { brand: 'QA', category: 'Serum', expiryDate: '2027-01-01' } });
  const second = await client.post('/self-care/entries', { ...base, module: 'skincare', kind: 'item', status: 'active', title: 'QA moisturizer' });
  const steps = [{ productId: product.json.id, quantity: '2 drops', completed: true }, { productId: second.json.id, quantity: '1 pump', completed: false }];
  const input = { ...base, module: 'skincare', amount: 99, details: { routine: 'Morning', routineSteps: JSON.stringify(steps) } };
  const saved = await client.post('/self-care/entries', input);
  expect(saved.status).toBe(201); expect(saved.json.amount).toBe(1);
  expect(JSON.parse(saved.json.details.routineSteps)).toEqual(steps);
  const url = `/self-care/entries/${saved.json.id}`;
  const edited = await client.patch(url, { details: { routine: 'Night', routineSteps: JSON.stringify([...steps].reverse().map(step => ({ ...step, completed: true }))) } });
  expect(edited.status).toBe(200); expect(edited.json.amount).toBe(2);
  expect((await client.get(url)).json.details.routine).toBe('Night');
  expect((await other.post('/self-care/entries', input)).status).toBe(404);
  const water = await client.post('/self-care/entries', { ...base, kind: 'item', status: 'active' });
  for (const invalid of [[steps[0], steps[0]], [{ ...steps[0], quantity: '' }], [{ ...steps[0], productId: water.json.id }]]) {
    expect((await client.patch(url, { details: { routineSteps: JSON.stringify(invalid) } })).status).toBe(400);
  }
  expect((await client.get(url)).json.amount).toBe(2);
  expect((await client.del(url)).status).toBe(200); expect((await client.get(url)).status).toBe(404);
});

it('retains vaccination history and validates dose dates and product expiry dates', async () => {
  const { client } = await signup();
  const input = { ...base, module: 'health', kind: 'item', status: 'active', details: { recordType: 'Vaccination', vaccine: 'QA vaccine label', doseNumber: 2, administeredDate: '2026-10-16', nextDoseDate: '2026-11-16', reaction: 'User-entered note' } };
  const saved = await client.post('/self-care/entries', input);
  expect(saved.status).toBe(201); expect((await client.get(`/self-care/entries/${saved.json.id}`)).json.details).toEqual(input.details);
  expect((await client.patch(`/self-care/entries/${saved.json.id}`, { details: { ...input.details, nextDoseDate: '2026-10-01' } })).status).toBe(400);
  expect((await client.post('/self-care/entries', { ...base, module: 'skincare', kind: 'item', status: 'active', details: { expiryDate: '2026-02-30' } })).status).toBe(400);
});

it('retains appointment reschedule/cancellation history and validates follow-up ownership', async () => {
  const { client } = await signup(); const { client: other } = await signup();
  const input = { ...base, module: 'appointments', status: 'planned', title: 'QA visit', details: { type: 'Dental', doctor: 'QA provider' } };
  const created = await client.post('/self-care/entries', input);
  const path = `/self-care/entries/${created.json.id}`;
  expect((await client.patch(path, { date: '2026-10-20', time: '11:00' })).status).toBe(200);
  expect((await client.patch(path, { status: 'cancelled', details: { ...input.details, cancellationReason: 'QA reschedule' } })).status).toBe(200);
  const audit = (await client.get(path + '/audit')).json.items;
  expect(audit.map((row: { action: string }) => row.action)).toEqual(['updated', 'updated', 'created']);
  expect(audit[1].before).toMatchObject({ date: base.date, time: base.time });
  expect(audit[1].after).toMatchObject({ date: '2026-10-20', time: '11:00' });
  expect(audit[0].after.status).toBe('cancelled');
  const followup = { ...input, date: '2026-11-01', details: { ...input.details, followUpOf: created.json.id } };
  expect((await client.post('/self-care/entries', followup)).status).toBe(201);
  expect((await other.post('/self-care/entries', followup)).status).toBe(404);
  expect((await other.get(path + '/audit')).json.items).toEqual([]);
  await client.del(path);
  expect((await client.get(path + '/audit')).json.items[0].action).toBe('deleted');
});

it('expands all selected habit weekdays when a weekly rule has explicit days', async () => {
  const { client } = await signup();
  const item = await client.post('/self-care/entries', { ...base, module: 'habits', kind: 'item', status: 'active', repeat: 'weekly', details: { weekdays: '1,3,5' } });
  const { syncCareRoutines } = await import('../src/lib/selfCareRoutines');
  await syncCareRoutines(env.DB, Date.parse('2026-10-16T09:00:00Z'), item.json.id);
  const rows = (await client.get(`/self-care/entries?parentId=${item.json.id}&from=2026-10-16&to=2026-10-23`)).json.items;
  expect(rows.map((row: { date: string }) => row.date).sort()).toEqual(['2026-10-16','2026-10-19','2026-10-21','2026-10-23']);
});

it('audits medicine inventory adjustments with a required reason and stale-version rejection', async () => {
  const { client } = await signup(); const { client: other } = await signup();
  const item = await client.post('/self-care/entries', { ...base, module: 'medicine', kind: 'item', status: 'active', amount: 1, details: { stock: 10 } });
  const url = `/self-care/entries/${item.json.id}`;
  const adjusted = await client.post(url + '/inventory-action', { delta: 20, reason: 'QA refill', version: item.json.updatedAt });
  expect(adjusted.status).toBe(200); expect(adjusted.json.details.stock).toBe(30);
  expect((await client.get(url)).json.usage.remaining).toBe(30);
  expect((await client.post(url + '/inventory-action', { delta: 5, reason: 'Stale refill', version: item.json.updatedAt })).status).toBe(409);
  expect((await client.post(url + '/inventory-action', { delta: 5, reason: ' ', version: adjusted.json.updatedAt })).status).toBe(400);
  expect((await client.post(url + '/inventory-action', { delta: -31, reason: 'Invalid stock', version: adjusted.json.updatedAt })).status).toBe(400);
  expect((await other.post(url + '/inventory-action', { delta: 5, reason: 'Foreign stock', version: adjusted.json.updatedAt })).status).toBe(404);
  const audit = (await client.get(url + '/audit')).json.items;
  expect(audit[0].before.details.stock).toBe(10); expect(audit[0].after.details).toMatchObject({ stock: 30, stockChangeReason: 'QA refill' });
});
