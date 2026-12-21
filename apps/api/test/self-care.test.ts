import { d1Files } from '../src/lib/fileStore';
import { syncCareRoutines } from '../src/lib/selfCareRoutines';
import { describe, expect, it } from 'vitest';
import { env } from 'cloudflare:test';
import { CARE_MODULES, careRange, careProgress, careStreak, type CareSummary } from '@progressstack/shared';
import { Client, signup } from './helpers';
import { selfCareReminders } from '../src/lib/selfCareReminders';
const log = { module: 'water', kind: 'log', title: 'Morning water', date: '2026-10-16', time: '09:00', amount: 250, status: 'completed', details: {} };
describe('Self-care', () => {
  it('uses canonical Daily Log study totals and rejects duplicate study writes', async () => {
    const { client } = await signup();
    expect((await client.post('/self-care/entries', { ...log, module: 'study' })).status).toBe(400);
    expect((await client.put('/self-care/goals/study', { target: 60 })).status).toBe(400);
    const saved = await client.post('/daily-logs', { category: 'study', logDate: log.date, startTime: '09:00', endTime: '10:00', description: 'Canonical study session' });
    expect(saved.status).toBe(201);
    const result = await client.get('/self-care/summary?from=2026-10-16&to=2026-10-16');
    expect(result.json.daily.find((d: { module: string }) => d.module === 'study')).toMatchObject({ total: 60, completed: 1 });
  });
  it('calculates water distribution and averages including empty days from completed logs only', async () => {
    const { client } = await signup();
    await client.post('/self-care/entries', { ...log, amount: 500, time: '07:00' });
    await client.post('/self-care/entries', { ...log, amount: 250, time: '19:00' });
    await client.post('/self-care/entries', { ...log, amount: 1000, status: 'planned' });
    await client.put('/self-care/goals/water', { target: 700 });
    const result = await client.get('/self-care/water/insights?from=2026-10-15&to=2026-10-16');
    expect(result.status).toBe(200);
    expect(result.json).toMatchObject({ totalMl: 750, averageMl: 375, days: 2, daysAtGoal: 1, bestDayMl: 750 });
    expect(result.json.distribution).toEqual(expect.arrayContaining([{ period: 'Morning', totalMl: 500 }, { period: 'Evening', totalMl: 250 }]));
  });
  it('requires authentication', async () => {
    expect((await new Client().get('/self-care/summary?from=2026-10-16&to=2026-10-16')).status).toBe(401);
  });
  it('persists all trackers and isolates records, reminders, goals and reports by account', async () => {
    const { client: a } = await signup(); const { client: b } = await signup();
    for (const module of CARE_MODULES.filter(m => m !== 'study')) expect((await a.post('/self-care/entries', { ...log, module })).status).toBe(201);
    const created = await a.post('/self-care/entries', log); expect(created.status).toBe(201);
    const id = created.json.id;
    expect((await b.get(`/self-care/entries/${id}`)).status).toBe(404);
    expect((await b.patch(`/self-care/entries/${id}`, { amount: 900 })).status).toBe(404);
    expect((await b.del(`/self-care/entries/${id}`)).status).toBe(404);
    expect((await a.patch(`/self-care/entries/${id}`, { amount: 500 })).status).toBe(200);
    await a.put('/self-care/goals/water', { target: 3000 });
    const summary = await a.get('/self-care/summary?from=2026-10-16&to=2026-10-16');
    expect(summary.json.daily.find((d: { module: string }) => d.module === 'water').total).toBe(750);
    expect(summary.json.goals).toEqual(expect.arrayContaining([{ module: 'water', target: 3000 }]));
    const other = await b.get('/self-care/summary?from=2026-10-16&to=2026-10-16');
    expect(other.json.daily).toEqual([]); expect(other.json.goals).toEqual([{ module: 'study', target: 360 }]);
    const reminder = await a.post('/self-care/reminders', { module: 'water', title: 'Drink water', date: '2026-10-16', time: '09:00', timezone: 'Asia/Riyadh' });
    expect(reminder.status).toBe(201); expect((await b.patch(`/self-care/reminders/${reminder.json.id}`, { enabled: false })).status).toBe(404);
    expect((await a.del(`/self-care/entries/${id}`)).status).toBe(200);
  });
  it('validates domain fields, partial updates, dates, goals, and parent ownership', async () => {
    const { client: a } = await signup(); const { client: b } = await signup();
    for (const payload of [{ ...log, amount: -1 }, { ...log, date: '2026-02-30' }, { ...log, details: { protein: 5 } }, { ...log, module: 'invalid' }, { ...log, status: 'active' }]) expect((await a.post('/self-care/entries', payload)).status).toBe(400);
    expect((await a.put('/self-care/goals/water', { target: 0 })).status).toBe(400);
    expect((await a.get('/self-care/summary?from=2025-01-01&to=2026-10-16')).status).toBe(400);
    expect((await a.get('/self-care/summary?from=2026-10-17&to=2026-10-16')).status).toBe(400);
    const item = await a.post('/self-care/entries', { ...log, kind: 'item', status: 'active' });
    expect((await b.post('/self-care/entries', { ...log, parentId: item.json.id })).status).toBe(404);
    expect((await a.post('/self-care/entries', { ...log, module: 'food', parentId: item.json.id })).status).toBe(400);
    expect((await a.patch(`/self-care/entries/${item.json.id}`, { module: 'food' })).status).toBe(400);
    expect((await a.post('/self-care/entries', { ...log, parentId: item.json.id })).status).toBe(201);
  });
  it('excludes planned, skipped and library entries from totals and nutrition', async () => {
    const { client } = await signup();
    for (const status of ['completed', 'planned', 'skipped']) await client.post('/self-care/entries', { ...log, module: 'food', amount: 450, status, details: { protein: 20, carbs: 50, fat: 12, fiber: 8 } });
    await client.post('/self-care/entries', { ...log, module: 'food', kind: 'item', status: 'active', amount: 999 });
    const s = (await client.get('/self-care/summary?from=2026-10-16&to=2026-10-16')).json;
    expect(s.nutrition).toEqual({ protein: 20, carbs: 50, fat: 12, fiber: 8 });
    expect(s.daily[0]).toMatchObject({ total: 450, completed: 1, planned: 1 });
    expect(careProgress(s as CareSummary, 'food').percent).toBe(0);
  });
  it('creates timezone-aware reminders exactly once and respects disabled/weekly schedules', async () => {
    const { client, user } = await signup();
    for (const r of [{ title: 'Daily', repeat: 'daily', enabled: true }, { title: 'Disabled', repeat: 'daily', enabled: false }, { title: 'Weekly', repeat: 'weekly', enabled: true }, { title: 'Once', repeat: 'once', enabled: true }]) await client.post('/self-care/reminders', { ...r, module: 'water', date: '2026-10-16', time: '09:00', timezone: 'Asia/Riyadh' });
    const count = async () => (await env.DB.prepare("SELECT count(*) AS n FROM notifications WHERE user_id = ? AND kind = 'self_care_reminder'").bind(user.id).first<{ n: number }>())!.n;
    await selfCareReminders(env.DB, Date.parse('2026-10-16T05:59:00Z')); expect(await count()).toBe(0);
    await selfCareReminders(env.DB, Date.parse('2026-10-16T06:00:00Z')); expect(await count()).toBe(3);
    await selfCareReminders(env.DB, Date.parse('2026-10-16T06:05:00Z')); expect(await count()).toBe(3);
    await selfCareReminders(env.DB, Date.parse('2026-10-17T06:00:00Z')); expect(await count()).toBe(4);
  });
  it('keeps attachments private and rejects foreign or missing file references', async () => {
    const { client, user } = await signup();
    const key = `${user.id}/docs/health-report.pdf`;
    await d1Files(env.DB).put(key, 'report');
    expect((await client.post('/self-care/entries', { ...log, module: 'health', fileKey: key, fileName: 'health-report.pdf' })).status).toBe(201);
    expect((await client.post('/self-care/entries', { ...log, fileKey: 'other-user/docs/report.pdf' })).status).toBe(400);
    expect((await client.post('/self-care/entries', { ...log, fileKey: `${user.id}/missing.pdf` })).status).toBe(400);
    const other = await signup();
    expect((await other.client.get(`/files/${key}`)).status).toBe(404);
  });
  it('derives inventory from completed doses and repairs it when a dose is undone', async () => {
    const { client } = await signup();
    const item = await client.post('/self-care/entries', { ...log, module: 'medicine', kind: 'item', status: 'active', details: { stock: 10, refillAt: 5 } });
    const dose = await client.post('/self-care/entries', { ...log, module: 'medicine', amount: 2, parentId: item.json.id });
    await client.post('/self-care/entries', { ...log, module: 'medicine', amount: 3, time: '13:00', status: 'skipped', parentId: item.json.id });
    expect((await client.get(`/self-care/entries/${item.json.id}`)).json.usage.remaining).toBe(8);
    await client.patch(`/self-care/entries/${dose.json.id}`, { status: 'planned' });
    expect((await client.get(`/self-care/entries/${item.json.id}`)).json.usage.remaining).toBe(10);
    await client.del(`/self-care/entries/${item.json.id}`);
    expect((await client.get(`/self-care/entries/${dose.json.id}`)).json.parentId).toBeNull();
  });
  it('includes self-care logs and goals in account exports', async () => {
    const { client } = await signup();
    await client.post('/self-care/entries', log);
    await client.put('/self-care/goals/water', { target: 3000 });
    const exported = await client.get('/me/export?entity=self_care_goals');
    expect(exported.status).toBe(200);
    expect(exported.json).toContain('3000');
  });
  it('counts consecutive activity dates without counting multiple logs twice', () => {
    const summary = { to: '2026-10-16', daily: ['2026-10-12', '2026-10-14', '2026-10-15', '2026-10-16'].map(date => ({ module: 'water', date, completed: 2 })) } as CareSummary;
    expect(careStreak(summary, 'water')).toEqual({ current: 3, longest: 3, activeDays: 4 });
  });
  it('materializes recurring plans idempotently and preserves completed/cancelled history', async () => {
    const { client } = await signup();
    const item = await client.post('/self-care/entries', { ...log, module: 'habits', kind: 'item', status: 'active', amount: 1, repeat: 'daily' });
    expect(item.status).toBe(201);
    const timestamp = Date.parse('2026-10-16T09:00:00Z');
    await syncCareRoutines(env.DB, timestamp, item.json.id);
    await syncCareRoutines(env.DB, timestamp);
    const id = `routine:${item.json.id}:2026-10-16`;
    expect((await client.get(`/self-care/entries/${id}`)).json.status).toBe('planned');
    await client.patch(`/self-care/entries/${id}`, { status: 'completed' });
    await syncCareRoutines(env.DB, timestamp, item.json.id);
    expect((await client.get(`/self-care/entries/${id}`)).json.status).toBe('completed');
    const cancelled = `routine:${item.json.id}:2026-10-17`;
    await client.del(`/self-care/entries/${cancelled}`);
    await syncCareRoutines(env.DB, timestamp, item.json.id);
    expect((await client.get(`/self-care/entries/${cancelled}`)).json.status).toBe('cancelled');
    await client.patch(`/self-care/entries/${item.json.id}`, { status: 'paused' });
    await syncCareRoutines(env.DB, timestamp, item.json.id);
    expect((await client.get(`/self-care/entries/${id}`)).json.status).toBe('completed');
    const planned = await client.get(`/self-care/entries?parentId=${item.json.id}&status=planned`);
    expect(planned.json.total).toBe(0);
  });
  it('supports multiple daily medicine times without duplicate doses', async () => {
    const { client } = await signup();
    const item = await client.post('/self-care/entries', { ...log, module: 'medicine', kind: 'item', status: 'active', amount: 1, repeat: 'daily', details: { extraTimes: '13:00, 21:00, 09:00' } });
    expect(item.status).toBe(201);
    await syncCareRoutines(env.DB, Date.parse('2026-10-16T09:00:00Z'), item.json.id);
    const doses = await client.get(`/self-care/entries?parentId=${item.json.id}&from=2026-10-16&to=2026-10-16`);
    expect(doses.json.total).toBe(3);
    expect(doses.json.items.map((d: { time: string }) => d.time).sort()).toEqual(['09:00', '13:00', '21:00']);
  });
  it('calculates date windows across month and year boundaries', () => {
    expect(careRange('2026-01-02', 7)).toEqual({ from: '2025-12-27', to: '2026-01-02' });
  });
});
