import { env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import { fits, assessmentOutcome } from '../src/lib/learningLoop';
import { runScheduled } from '../src/scheduled';
import { signup } from './helpers';

const goalBody = (title: string) => ({
  title,
  category: 'study' as const,
  type: 'count' as const,
  targetValue: 5,
  startDate: '2026-10-01',
  targetDate: '2026-11-07',
  autoTrack: false,
});

describe('learning loop', () => {
  it('maps scores to revision bands and requires two strong scores before resolved', () => {
    expect(assessmentOutcome(15, 40, null, 'medium')).toMatchObject({ status: 'in_progress', priority: 'high', progress: 15, schedule: true });
    expect(assessmentOutcome(15, 60, null, null)).toMatchObject({ status: 'in_progress', priority: 'medium', schedule: true });
    expect(assessmentOutcome(15, 75, null, 'high')).toMatchObject({ status: 'in_progress', priority: 'high', schedule: true });
    expect(assessmentOutcome(15, 90, null, null)).toMatchObject({ status: 'improving', progress: 25, resolved: false, schedule: true });
    expect(assessmentOutcome(25, 92, 90, 'low')).toMatchObject({ status: 'resolved', progress: 90, schedule: false });
    expect(fits({ count: 6, minutes: 0 }, '2026-10-12', false, 30)).toBe(false);
    expect(fits({ count: 5, minutes: 150 }, '2026-10-12', false, 30)).toBe(true);
    expect(fits({ count: 2, minutes: 0 }, '2026-10-13', true, 30)).toBe(false);
    expect(fits({ count: 1, minutes: 0 }, '2026-10-10', false, 30)).toBe(true);
  });

  it('updates only the linked goal when a task is completed, reopened, or deleted', async () => {
    const { client } = await signup();
    const goal = await client.post('/targets', goalBody('JavaScript'));
    const other = await client.post('/targets', goalBody('Unrelated'));
    const hours = await client.post('/targets', { ...goalBody('Hours'), type: 'hours', targetValue: 10 });
    expect(goal.status).toBe(201);

    const task = await client.post('/tasks', {
      title: 'Study closures',
      category: 'study',
      dueDate: '2026-10-09',
      targetId: goal.json.id,
      status: 'pending',
    });
    const done = await client.patch(`/tasks/${task.json.id}`, { status: 'complete' });
    expect(done.json.status).toBe('complete');
    expect((await client.get(`/targets/${goal.json.id}`)).json.currentValue).toBe(1);
    expect((await client.get(`/targets/${other.json.id}`)).json.currentValue).toBe(0);

    await client.patch(`/tasks/${task.json.id}`, { status: 'complete' });
    expect((await client.get(`/targets/${goal.json.id}`)).json.currentValue).toBe(1);

    await client.patch(`/tasks/${task.json.id}`, { status: 'pending' });
    expect((await client.get(`/targets/${goal.json.id}`)).json.currentValue).toBe(0);

    const hourTask = await client.post('/tasks', {
      title: 'Timed study',
      category: 'study',
      durationMin: 90,
      targetId: hours.json.id,
      status: 'complete',
    });
    expect(hourTask.status).toBe(201);
    expect((await client.get(`/targets/${hours.json.id}`)).json.currentValue).toBe(1.5);

    await client.post('/tasks', { title: 'Loose task', category: 'study', status: 'complete' });
    expect((await client.get(`/targets/${goal.json.id}`)).json.currentValue).toBe(0);

    await client.patch(`/tasks/${task.json.id}`, { status: 'complete' });
    await client.del(`/tasks/${task.json.id}`);
    expect((await client.get(`/targets/${goal.json.id}`)).json.currentValue).toBe(0);
    expect((await client.get(`/targets/${other.json.id}`)).json.currentValue).toBe(0);
  });

  it('turns a wrong answer into one weak point, a revision task, and later progress', async () => {
    const { client } = await signup();
    const { client: otherUser } = await signup();
    const goal = await client.post('/targets', goalBody('Master JavaScript fundamentals'));
    const unrelated = await client.post('/targets', goalBody('Unrelated goal'));
    const topic = await client.post('/study-topics', { name: 'JavaScript', category: 'backend' });

    const wrong = await client.post('/assessments', {
      kind: 'interview',
      question: 'What will a closure-based counter output?',
      concept: 'JavaScript Closures',
      category: 'javascript',
      myAnswer: 'It shares one counter',
      expectedAnswer: 'Each call creates a new lexical environment',
      score: 20,
      targetId: goal.json.id,
      studyTopicId: topic.json.id,
      dedupeKey: 'closure-attempt-1',
    });
    expect(wrong.status).toBe(201);
    expect(wrong.json).toMatchObject({
      created: true,
      band: 'high',
      status: 'in_progress',
      targetId: goal.json.id,
      studyTopicId: topic.json.id,
    });
    expect(wrong.json.revisionTaskId).toBeTruthy();

    const again = await client.post('/assessments', {
      kind: 'interview',
      question: 'What will a closure-based counter output?',
      concept: 'JavaScript Closures',
      score: 20,
      dedupeKey: 'closure-attempt-1',
    });
    expect(again.status).toBe(200);
    expect(again.json.created).toBe(false);
    expect(again.json.id).toBe(wrong.json.id);

    const points = await client.get('/weak-points?q=JavaScript%20Closures');
    expect(points.json.total).toBe(1);
    expect(points.json.items[0]).toMatchObject({
      id: wrong.json.weakPointId,
      targetId: goal.json.id,
      studyTopicId: topic.json.id,
      taskId: wrong.json.revisionTaskId,
      status: 'in_progress',
      category: 'backend',
    });

    const revision = await client.get(`/tasks/${wrong.json.revisionTaskId}`);
    expect(revision.json).toMatchObject({
      status: 'pending',
      targetId: goal.json.id,
      studyTopicId: topic.json.id,
      priority: 'high',
    });
    expect((await client.get(`/targets/${goal.json.id}`)).json.currentValue).toBe(0);

    const denied = await otherUser.post('/assessments', {
      kind: 'interview',
      question: 'Stolen',
      concept: 'JavaScript Closures',
      score: 10,
      targetId: goal.json.id,
    });
    expect(denied.status).toBe(404);

    const firstPass = await client.post('/assessments', {
      kind: 'interview',
      question: 'What will a closure-based counter output?',
      concept: 'JavaScript Closures',
      score: 90,
      targetId: goal.json.id,
    });
    expect(firstPass.json).toMatchObject({ created: true, status: 'improving' });
    expect(firstPass.json.status).not.toBe('resolved');

    const secondPass = await client.post('/assessments', {
      kind: 'interview',
      question: 'What will a closure-based counter output?',
      concept: 'JavaScript Closures',
      score: 92,
      targetId: goal.json.id,
    });
    expect(secondPass.json).toMatchObject({ created: true, status: 'resolved', progress: 90 });

    const history = await client.get(`/weak-points/${wrong.json.weakPointId}/history`);
    expect(history.json.length).toBeGreaterThanOrEqual(3);
    expect(history.json[0].progress).toBeLessThanOrEqual(history.json.at(-1).progress);

    await client.patch(`/tasks/${wrong.json.revisionTaskId}`, { status: 'complete' });
    expect((await client.get(`/targets/${goal.json.id}`)).json.currentValue).toBe(1);
    expect((await client.get(`/targets/${unrelated.json.id}`)).json.currentValue).toBe(0);

    const attempts = await client.get(`/assessments?weakPointId=${wrong.json.weakPointId}`);
    expect(attempts.json.items.length).toBe(3);
  });

  it('records a low communication score as a weak point and links the English goal', async () => {
    const { client } = await signup();
    const english = await client.post('/targets', {
      ...goalBody('Improve professional English communication'),
      category: 'personal',
    });
    const entry = await client.post('/communication', {
      kind: 'grammar',
      title: 'Articles practice',
      grammarTopic: 'Articles',
    });
    expect(entry.status).toBe(201);

    const scored = await client.patch(`/communication/${entry.json.id}`, { grammarScore: 40 });
    expect(scored.status).toBe(200);
    await client.patch(`/communication/${entry.json.id}`, { grammarScore: 40, notes: 'same score' });

    const points = await client.get('/weak-points?q=Articles');
    expect(points.json.total).toBe(1);
    expect(points.json.items[0]).toMatchObject({ category: 'communication', targetId: english.json.id, status: 'in_progress' });
    expect((await client.get(`/targets/${english.json.id}`)).json.currentValue).toBe(0);

    await client.patch(`/communication/${entry.json.id}`, { grammarScore: 90 });
    const mastered = await client.patch(`/communication/${entry.json.id}`, { grammarScore: 95 });
    expect(mastered.status).toBe(200);
    const after = await client.get(`/weak-points/${points.json.items[0].id}`);
    expect(after.json.status).toBe('resolved');
  });

  it('moves missed work to the next open day and leaves personal tasks in place', async () => {
    const { client, user } = await signup();
    const settings = await client.get('/schedule/settings');
    expect((await client.put('/schedule/settings', { ...settings.json, autoRecover: true })).status).toBe(200);
    const monday = '2026-10-12';
    for (let i = 0; i < 6; i++) {
      const created = await client.post('/tasks', {
        title: `Monday load ${i}`,
        category: 'study',
        dueDate: monday,
        durationMin: 20,
        status: 'pending',
      });
      expect(created.status).toBe(201);
    }
    await client.post('/calendar-events', {
      title: 'Interview',
      type: 'interview',
      startsAt: Date.parse('2026-10-13T04:30:00Z'),
    });
    for (let i = 0; i < 2; i++) {
      await client.post('/tasks', {
        title: `Tuesday load ${i}`,
        category: 'study',
        dueDate: '2026-10-13',
        durationMin: 20,
        status: 'pending',
      });
    }
    const missed = await client.post('/tasks', {
      title: 'Missed DSA',
      category: 'study',
      priority: 'high',
      dueDate: '2026-10-10',
      durationMin: 30,
      status: 'pending',
    });
    const dinner = await client.post('/tasks', {
      title: 'Dinner',
      category: 'personal',
      dueDate: '2026-10-10',
      status: 'pending',
    });

    await runScheduled(env, Date.parse('2026-10-12T04:00:00Z'));

    const moved = await client.get(`/tasks/${missed.json.id}`);
    expect(moved.json.dueDate).toBe('2026-10-14');
    expect((await client.get(`/tasks/${dinner.json.id}`)).json.dueDate).toBe('2026-10-10');
    const stillMonday = await env.DB.prepare(
      `SELECT COUNT(*) AS n FROM tasks WHERE user_id = ? AND due_date = ? AND status = 'pending' AND title LIKE 'Monday load%'`,
    )
      .bind(user.id, monday)
      .first<{ n: number }>();
    expect(stillMonday?.n).toBe(6);
  });
});
