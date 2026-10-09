import { describe, expect, it } from 'vitest';
import { addDays, todayIn } from '../src/lib/dates';
import { signup } from './helpers';

// The API resolves "today" in the user's timezone (Asia/Kolkata by default), not UTC.
const today = () => todayIn('Asia/Kolkata');
const shift = (days: number) => addDays(today(), days);

describe('tasks status', () => {
  it('syncs status with done and excludes cancel from open dashboard lists', async () => {
    const { client } = await signup();
    const pending = await client.post('/tasks', { title: 'Pending task', dueDate: today(), status: 'pending' });
    expect(pending.status).toBe(201);
    expect(pending.json).toMatchObject({ status: 'pending', done: false });

    const complete = await client.post('/tasks', { title: 'Done task', dueDate: today(), status: 'complete' });
    expect(complete.json).toMatchObject({ status: 'complete', done: true });

    const cancelled = await client.post('/tasks', { title: 'Cancelled task', dueDate: today(), status: 'cancel' });
    expect(cancelled.json).toMatchObject({ status: 'cancel', done: false });

    const viaDone = await client.patch(`/tasks/${pending.json.id}`, { done: true });
    expect(viaDone.json).toMatchObject({ status: 'complete', done: true });

    const keepCancel = await client.patch(`/tasks/${cancelled.json.id}`, { done: false });
    expect(keepCancel.json).toMatchObject({ status: 'cancel', done: false });

    const listed = await client.get('/tasks?status=cancel');
    expect(listed.json.total).toBe(1);
    expect(listed.json.items[0].title).toBe('Cancelled task');

    const dash = await client.get('/dashboard');
    const todayTitles = (dash.json.todayTasks ?? []).map((t: { title: string }) => t.title);
    expect(todayTitles).not.toContain('Cancelled task');
    expect(todayTitles).toContain('Done task');

    const dev = await client.get('/dashboard/dev');
    const upcomingTitles = (dev.json.upcomingTasks ?? []).map((t: { title: string }) => t.title);
    expect(upcomingTitles).not.toContain('Cancelled task');
    const focusText = (dev.json.todayFocus ?? []).map((f: { title: string }) => f.title).join('\n');
    expect(focusText).not.toContain('Cancelled task');
  });
});

describe('communication', () => {
  it('supports CRUD, filters, search and pagination for the session user', async () => {
    const { client } = await signup();
    const created = await client.post('/communication', { kind: 'sentence', title: 'Could you walk me through it?' });
    expect(created.status).toBe(201);
    expect(created.json).toMatchObject({ kind: 'sentence', favorite: false, done: false, entryDate: today() });

    await client.post('/communication', { kind: 'vocabulary', title: 'Concise', body: 'Brief but complete', done: true });
    await client.post('/communication', { kind: 'sentence', title: 'Let me rephrase that', favorite: true });

    const patched = await client.patch(`/communication/${created.json.id}`, { done: true, favorite: true });
    expect(patched.json).toMatchObject({ done: true, favorite: true });

    const sentences = await client.get('/communication?kind=sentence&limit=1&page=1');
    expect(sentences.json.total).toBe(2);
    expect(sentences.json.items).toHaveLength(1);
    expect((await client.get('/communication?favorite=true')).json.total).toBe(2);
    expect((await client.get('/communication?q=rephrase')).json.total).toBe(1);

    expect((await client.del(`/communication/${created.json.id}`)).status).toBe(200);
    expect((await client.get(`/communication/${created.json.id}`)).status).toBe(404);
  });

  it('rejects invalid entries', async () => {
    const { client } = await signup();
    expect((await client.post('/communication', { kind: 'poem', title: 'x' })).status).toBe(400);
    expect((await client.post('/communication', { kind: 'sentence', title: '' })).status).toBe(400);
    expect((await client.post('/communication', { kind: 'speaking', title: 'x', durationMin: -5 })).status).toBe(400);
    expect((await client.post('/communication', { kind: 'sentence', title: 'x', entryDate: '2026-02-30' })).status).toBe(400);
  });

  it('computes stats from stored rows and returns zeros for a new user', async () => {
    const { client } = await signup();
    const empty = await client.get('/communication/stats');
    expect(empty.json).toMatchObject({ sentences: 0, vocabularyLearned: 0, speakingMinutes: 0, streak: 0 });

    await client.post('/communication', { kind: 'sentence', title: 'a', done: true, favorite: true });
    await client.post('/communication', { kind: 'sentence', title: 'b' });
    await client.post('/communication', { kind: 'speaking', title: 'Intro', durationMin: 15 });
    await client.post('/communication', { kind: 'grammar', title: 'Articles', done: true });
    await client.post('/communication', { kind: 'thought', title: 'y', entryDate: shift(-1) });
    const stats = (await client.get('/communication/stats')).json;
    expect(stats).toMatchObject({
      sentences: 2,
      practicedSentences: 1,
      favoriteSentences: 1,
      thoughts: 1,
      speakingSessions: 1,
      speakingMinutes: 15,
      grammarTopics: 1,
      grammarCompleted: 1,
      streak: 2,
    });
  });

  it("never exposes or modifies another user's entries", async () => {
    const owner = await signup();
    const attacker = await signup();
    const entry = (await owner.client.post('/communication', { kind: 'thought', title: 'private' })).json;
    expect((await attacker.client.get(`/communication/${entry.id}`)).status).toBe(404);
    expect((await attacker.client.patch(`/communication/${entry.id}`, { title: 'pwned' })).status).toBe(404);
    expect((await attacker.client.del(`/communication/${entry.id}`)).status).toBe(404);
    expect((await attacker.client.get('/communication')).json.total).toBe(0);
    expect((await attacker.client.get('/communication/stats')).json.thoughts).toBe(0);
    expect((await owner.client.get(`/communication/${entry.id}`)).json.title).toBe('private');
  });
});

describe('profile', () => {
  it('stores profile fields and normalises social links', async () => {
    const { client } = await signup();
    const res = await client.patch('/me/profile', {
      headline: 'Backend engineer',
      experience: '1_3',
      socialLinks: { github: 'https://github.com/someone', linkedin: '' },
    });
    expect(res.status).toBe(200);
    expect(res.json.user).toMatchObject({ headline: 'Backend engineer', experience: '1_3', socialLinks: { github: 'https://github.com/someone' } });
    expect((await client.patch('/me/profile', { socialLinks: { github: 'javascript:alert(1)' } })).status).toBe(400);
    expect((await client.patch('/me/profile', { experience: 'wizard' })).status).toBe(400);
    expect((await client.patch('/me/profile', { email: 'x@example.test' })).status).toBe(400);
  });

  it('aggregates the profile summary for the session user only', async () => {
    const owner = await signup();
    const other = await signup();
    const company = (await owner.client.post('/companies', { name: 'Acme' })).json;
    await owner.client.post('/applications', { companyId: company.id, role: 'Engineer', status: 'offer' });
    await owner.client.post('/daily-logs', { logDate: today(), startTime: '09:00', endTime: '10:30', category: 'study', description: 'Graphs' });
    await owner.client.post('/communication', { kind: 'sentence', title: 'hi' });

    const s = (await owner.client.get('/me/profile-summary')).json;
    expect(s.career).toMatchObject({ totalApplications: 1, offers: 1 });
    expect(s.learning).toMatchObject({ studyMinutes: 90, studyStreak: 1 });
    expect(s.personalDevelopment).toMatchObject({ communicationEntries: 1, communicationStreak: 1, weakPointAvgProgress: null });

    const empty = (await other.client.get('/me/profile-summary')).json;
    expect(empty.career.totalApplications).toBe(0);
    expect(empty.learning.studyMinutes).toBe(0);
    expect(empty.personalDevelopment.communicationEntries).toBe(0);
  });
});

describe('preferences', () => {
  it('persists display preferences and rejects unknown values', async () => {
    const { client } = await signup();
    const res = await client.patch('/me/preferences', { density: 'compact', fontSize: 'large', timeFormat: '24h', reduceMotion: true });
    expect(res.json).toMatchObject({ density: 'compact', fontSize: 'large', timeFormat: '24h', reduceMotion: true });
    expect((await client.get('/me/preferences')).json.density).toBe('compact');
    expect((await client.patch('/me/preferences', { density: 'huge' })).status).toBe(400);
  });
});

describe('study stats', () => {
  it('returns a 7-day week aligned to the week-start preference, goal %, and streak', async () => {
    const { client } = await signup();
    await client.patch('/me/preferences', { weekStart: 'sunday', dailyStudyGoalMin: 120 });
    await client.post('/daily-logs', { logDate: today(), startTime: '09:00', endTime: '10:00', category: 'study', description: 'a' });
    await client.post('/daily-logs', { logDate: shift(-1), startTime: '09:00', endTime: '09:30', category: 'study', description: 'b' });

    const s = (await client.get('/study-topics/stats')).json;
    expect(s.week).toHaveLength(7);
    expect(s.week[0].day).toBe('Sun');
    expect(s.week.find((d: { date: string }) => d.date === today()).minutes).toBe(60);
    expect(s).toMatchObject({ todayMinutes: 60, goalMin: 120, goalPct: 50, streak: 2 });

    await client.patch('/me/preferences', { weekStart: 'monday' });
    expect((await client.get('/study-topics/stats')).json.week[0].day).toBe('Mon');
  });
});

describe('weak points', () => {
  it('logs progress history, sets last practiced, and reports improvement', async () => {
    const { client } = await signup();
    const wp = (await client.post('/weak-points', { title: 'System design', progress: 10, priority: 'high', targetDate: shift(30) })).json;
    expect(wp.improvement30d).toBe(0);
    const updated = (await client.patch(`/weak-points/${wp.id}`, { progress: 35 })).json;
    expect(updated.lastPracticedAt).toBeGreaterThan(0);
    expect(updated.improvement30d).toBe(25);
    const history = (await client.get(`/weak-points/${wp.id}/history`)).json;
    expect(history.map((h: { progress: number }) => h.progress)).toEqual([10, 35]);

    const stats = (await client.get('/weak-points/stats')).json;
    expect(stats).toMatchObject({ total: 1, avgProgress: 35, updates30d: 1 });

    const other = await signup();
    expect((await other.client.get(`/weak-points/${wp.id}/history`)).status).toBe(404);
    expect((await other.client.get('/weak-points/stats')).json).toMatchObject({ total: 0, avgProgress: null });
  });
});

describe('journal, code changes, calendar and analytics', () => {
  it('derives journal summary and code change windows from stored rows', async () => {
    const { client } = await signup();
    await client.post('/journal', { entryDate: today(), title: 'Today', mood: 'good' });
    await client.post('/journal', { entryDate: shift(-1), title: 'Yesterday', mood: 'good' });
    const j = (await client.get('/journal/summary')).json;
    expect(j.total).toBe(2);
    expect(j.streak).toBe(2);
    expect(j.moods30d).toEqual([{ mood: 'good', n: 2 }]);

    const svc = (await client.post('/microservices', { name: 'billing' })).json;
    await client.post('/code-changes', {
      microserviceId: svc.id,
      environment: 'dev',
      purpose: 'fix',
      changedAt: Date.now(),
      files: [{ path: 'a.ts' }, { path: 'b.ts' }],
    });
    const cc = (await client.get('/code-changes/stats')).json;
    expect(cc.total).toBe(1);
    expect(cc.thisWeek).toEqual({ changes: 1, files: 2, microservices: 1 });
    expect(cc.sprint).toMatchObject({ changes: 1, days: 14 });

    const analytics = (await client.get('/analytics/personal?range=30d')).json;
    expect(analytics.totals).toEqual({ communication: 0, journal: 2, codeChanges: 1 });
  });

  it('includes target and study-topic deadlines in the calendar', async () => {
    const { client } = await signup();
    await client.post('/targets', { title: 'Apply 10', category: 'study', targetValue: 10, startDate: today(), targetDate: shift(3) });
    await client.post('/study-topics', { name: 'Graphs', category: 'dsa', targetDate: shift(4) });
    const cal = (await client.get(`/calendar?from=${today()}&to=${shift(7)}`)).json;
    const deadlines = cal.items.filter((i: { type: string }) => i.type === 'deadline');
    expect(deadlines.map((d: { source: string }) => d.source).sort()).toEqual(['study_topic', 'target']);
  });
});
