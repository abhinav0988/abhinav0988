import { env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import { signup } from './helpers';
import { gradeStudy, studyBuckets, studyPercent } from '@progressstack/shared';
const question = {
  prompt: 'Which value is the additive identity?',
  concept: 'Additive identity',
  options: ['0', '1', '2', '3'],
  correct: 0,
  explanation: 'Adding zero preserves a value.',
};
describe('Study canonical parity and practice', () => {
  it('uses milestone progress and calendar buckets without fabricated hours', () => {
    expect(
      studyPercent({
        status: 'in_progress',
        estimatedHours: 10,
        completedMinutes: 600,
        milestones: [
          { id: 'a', topicId: 't', title: 'A', done: true, sort: 0, dueDate: null },
          { id: 'b', topicId: 't', title: 'B', done: false, sort: 1, dueDate: null },
        ],
      }),
    ).toBe(50);
    expect(studyBuckets([{ date: '2026-10-20', minutes: 30 }], 'Daily', '2026-10-20').reduce((n, d) => n + d.minutes, 0)).toBe(30);
    expect(gradeStudy([question], [0])).toBe(100);
  });
  it('stores canonical milestones, snapshots questions, grades on server, rejects stale saves and links only failed questions', async () => {
    const { client } = await signup(),
      { client: other } = await signup();
    const topic = await client.post('/study-topics', { name: 'QA Arithmetic', category: 'other' });
    expect(topic.status).toBe(201);
    await client.post(`/study-topics/${topic.json.id}/milestones`, { title: 'Identity', done: true });
    const list = await client.get('/study-topics');
    expect(list.json.items[0].milestones).toHaveLength(1);
    const test = await client.post('/study-practice', {
      title: 'QA Authored Test',
      topicId: topic.json.id,
      questions: [
        question,
        { ...question, prompt: 'Which value preserves multiplication?', concept: 'Multiplicative identity', correct: 1 },
      ],
    });
    expect(test.status).toBe(201);
    expect((await other.post(`/study-practice/${test.json.id}/start`)).status).toBe(404);
    const start = await client.post(`/study-practice/${test.json.id}/start`);
    expect(start.status).toBe(201);
    const a = start.json;
    expect(a.questions[0].correct).toBeUndefined();
    expect((await other.get(`/study-practice/attempts/${a.id}`)).status).toBe(404);
    expect((await client.patch(`/study-practice/attempts/${a.id}`, { version: 0, answers: [8, 1] })).status).toBe(400);
    expect((await client.post(`/study-practice/attempts/${a.id}/submit`, { version: 0 })).status).toBe(400);
    const answer = await client.patch(`/study-practice/attempts/${a.id}`, { version: 0, answers: [0, 0] });
    expect(answer.status).toBe(200);
    expect(answer.json.version).toBe(1);
    expect((await client.patch(`/study-practice/attempts/${a.id}`, { version: 0, answers: [1, 1] })).status).toBe(409);
    const submit = await client.post(`/study-practice/attempts/${a.id}/submit`, { version: 1 });
    expect(submit.status).toBe(200);
    expect(submit.json.score).toBe(50);
    expect(submit.json.questions[1].correct).toBe(1);
    expect((await client.post(`/study-practice/attempts/${a.id}/submit`, { version: 1 })).json.score).toBe(50);
    expect((await client.patch(`/study-practice/attempts/${a.id}`, { version: 2, answers: [1, 1] })).status).toBe(409);
    const weak = await client.get('/weak-points');
    expect(weak.json.items).toHaveLength(1);
    expect(weak.json.items[0].studyTopicId).toBe(topic.json.id);
    expect((await other.del(`/study-practice/${test.json.id}`)).status).toBe(404);
    expect((await client.del(`/study-practice/${test.json.id}`)).status).toBe(200);
    expect((await client.get(`/study-practice/attempts/${a.id}`)).json.score).toBe(50);
  });
  it('rejects invalid answer keys and foreign topic associations', async () => {
    const { client } = await signup(),
      { client: other } = await signup();
    const topic = await other.post('/study-topics', { name: 'Private', category: 'other' });
    expect((await client.post('/study-practice', { title: 'Test', questions: [{ ...question, correct: 5 }] })).status).toBe(400);
    expect((await client.post('/study-practice', { title: 'Test', topicId: topic.json.id, questions: [question] })).status).toBe(404);
  });
  it('persists focus and break state, excludes breaks, rejects stale versions and logs once', async () => {
    const { client, user } = await signup(),
      { client: other } = await signup();
    const topic = await client.post('/study-topics', { name: 'Timer QA', category: 'other' }),
      task = await client.post('/tasks', {
        title: 'Study timer QA',
        category: 'study',
        studyTopicId: topic.json.id,
        dueDate: '2026-10-20',
        durationMin: 45,
      });
    const id = task.json.id;
    expect((await other.get(`/study-timer/${id}`)).status).toBe(404);
    const start = await client.post(`/study-timer/${id}`, { version: 0, action: 'start' });
    expect(start.status).toBe(200);
    expect(start.json.control.version).toBe(1);
    expect(start.json.task.startedAt).toBeTypeOf('number');
    expect((await client.post(`/study-timer/${id}`, { version: 0, action: 'pause' })).status).toBe(409);
    await env.DB.prepare('UPDATE tasks SET started_at=? WHERE id=? AND user_id=?')
      .bind(Date.now() - 120000, id, user.id)
      .run();
    const short = await client.post(`/study-timer/${id}`, { version: 1, action: 'mode', mode: 'Short Break' });
    expect(short.status).toBe(200);
    expect(short.json.task.actualMin).toBe(2);
    expect(short.json.task.startedAt).toBeNull();
    expect(short.json.control.breakStartedAt).toBeTypeOf('number');
    await env.DB.prepare('UPDATE study_timer_controls SET break_started_at=? WHERE task_id=?')
      .bind(Date.now() - 60000, id)
      .run();
    const pause = await client.post(`/study-timer/${id}`, { version: 2, action: 'pause' });
    expect(pause.json.control.breakSeconds).toBeGreaterThanOrEqual(60);
    expect(pause.json.task.actualMin).toBe(2);
    expect((await client.get(`/study-timer/${id}`)).json.control.mode).toBe('Short Break');
    const complete = await client.post(`/study-timer/${id}`, { version: 3, action: 'complete' });
    expect(complete.status).toBe(200);
    expect(complete.json.task.status).toBe('complete');
    expect((await client.post(`/study-timer/${id}`, { version: 4, action: 'complete' })).status).toBe(200);
    const logs = await env.DB.prepare('SELECT duration_min AS minutes FROM daily_logs WHERE user_id=? AND id=?')
      .bind(user.id, `study-task-${id}`)
      .all();
    expect(logs.results).toEqual([{ minutes: 2 }]);
    expect((await client.get('/study-topics/stats')).json.todayMinutes).toBe(2);
  });

  it('retries practice creation/start without duplicate records and enforces topic optimistic versions', async () => {
    const { client } = await signup();
    const t = await client.post('/study-topics', { name: 'CAS topic', category: 'other' });
    expect((await client.patch(`/study-topics/${t.json.id}`, { description: 'First', version: t.json.updatedAt })).status).toBe(200);
    expect((await client.patch(`/study-topics/${t.json.id}`, { description: 'Stale', version: t.json.updatedAt })).status).toBe(409);
    const operationId = crypto.randomUUID(),
      test = await client.post('/study-practice', { operationId, title: 'Retry-safe', questions: [question] });
    expect((await client.post('/study-practice', { operationId, title: 'Retry-safe', questions: [question] })).json.id).toBe(test.json.id);
    expect((await client.post('/study-practice', { operationId, title: 'Changed draft', questions: [question] })).status).toBe(409);
    const startId = crypto.randomUUID(),
      first = await client.post(`/study-practice/${test.json.id}/start`, { operationId: startId });
    expect((await client.post(`/study-practice/${test.json.id}/start`, { operationId: startId })).json.id).toBe(first.json.id);
    expect((await client.get('/study-practice/attempts')).json.items).toHaveLength(1);
  });
  it('retries canonical task creation once and rejects a stale Schedule snapshot without inventing goal hours', async () => {
    const { client } = await signup();
    const topic = await client.post('/study-topics', { name: 'Retry task topic', category: 'other' });
    const goal = await client.post('/targets', {
      title: 'Tracked study hours',
      category: 'study',
      type: 'hours',
      targetValue: 10,
      startDate: '2026-10-01',
      targetDate: '2026-11-01',
      autoTrack: false,
    });
    const body = {
      operationId: crypto.randomUUID(),
      title: 'Focus session',
      category: 'study',
      studyTopicId: topic.json.id,
      targetId: goal.json.id,
      dueDate: '2026-10-20',
      durationMin: 45,
    };
    const first = await client.post('/tasks/study-session', body),
      again = await client.post('/tasks/study-session', body);
    expect(first.status).toBe(201);
    expect(again.json.id).toBe(first.json.id);
    expect((await client.get('/tasks')).json.items).toHaveLength(1);
    expect((await client.post('/tasks/study-session', { ...body, title: 'Different draft' })).status).toBe(409);
    const start = await client.post(`/study-timer/${first.json.id}`, {
      version: 0,
      action: 'start',
      expected: { startedAt: null, actualMin: 0, status: 'pending' },
    });
    expect(start.status).toBe(200);
    await client.post(`/schedule/tasks/${first.json.id}/action`, { action: 'pause' });
    expect(
      (
        await client.post(`/study-timer/${first.json.id}`, {
          version: 1,
          action: 'start',
          expected: { startedAt: start.json.task.startedAt, actualMin: 0, status: 'pending' },
        })
      ).status,
    ).toBe(409);
    expect((await client.post(`/study-timer/${first.json.id}`, { version: 1, action: 'complete' })).status).toBe(200);
    expect((await client.get('/targets/' + goal.json.id)).json.currentValue).toBe(0);
    expect((await client.get('/daily-logs')).json.items).toHaveLength(0);
  });
});
