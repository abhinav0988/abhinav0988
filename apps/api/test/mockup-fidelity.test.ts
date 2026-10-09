import { describe, expect, it } from 'vitest';
import { addDays, todayIn } from '../src/lib/dates';
import { signup } from './helpers';

// The API resolves "today" in the user's timezone (Asia/Kolkata by default), not UTC.
const today = () => todayIn('Asia/Kolkata');
const shift = (days: number) => addDays(today(), days);

describe('mockup fidelity expansions', () => {
  it('code change full payload with files, tags, and ownership', async () => {
    const a = await signup();
    const b = await signup();
    const ms = (await a.client.post('/microservices', { name: 'appointment-service' })).json;
    const changedAt = Date.now();
    const created = await a.client.post('/code-changes', {
      microserviceId: ms.id,
      environment: 'prod',
      title: 'Fix appointment timer',
      purpose: 'Session was not closing after 15 minutes',
      changeType: 'bug',
      status: 'deployed',
      sprint: 'Sprint 23',
      ticket: 'BUG-1243',
      prNumber: '#4521',
      commitRef: 'a1b2c3d',
      commitMessage: 'fix(timer): close idle sessions',
      additionalNotes: 'Monitor for a week',
      changedAt,
      deployedAt: changedAt + 1000,
      tags: ['timer', 'backend'],
      files: [
        {
          path: 'src/timer.ts',
          changeKind: 'modified',
          additions: 45,
          deletions: 12,
          note: 'idle close',
          diffText: '+close()',
          sortOrder: 0,
        },
        { path: 'src/new.ts', changeKind: 'added', additions: 10, deletions: 0, sortOrder: 1 },
        { path: 'src/old.ts', changeKind: 'renamed', additions: 0, deletions: 0, sortOrder: 2 },
      ],
    });
    expect(created.status).toBe(201);
    expect(created.json).toMatchObject({
      title: 'Fix appointment timer',
      sprint: 'Sprint 23',
      commitMessage: 'fix(timer): close idle sessions',
      additionalNotes: 'Monitor for a week',
      additions: 55,
      deletions: 12,
      tags: expect.arrayContaining(['timer', 'backend']),
    });
    expect(created.json.files).toHaveLength(3);
    expect(created.json.files[0]).toMatchObject({ diffText: '+close()', changeKind: 'modified' });

    const patched = await a.client.patch(`/code-changes/${created.json.id}`, {
      title: 'Fix appointment timer v2',
      files: [{ path: 'src/timer.ts', changeKind: 'modified', additions: 1, deletions: 0 }],
    });
    expect(patched.status).toBe(200);
    expect(patched.json.title).toBe('Fix appointment timer v2');
    expect(patched.json.files).toHaveLength(1);

    expect((await b.client.get(`/code-changes/${created.json.id}`)).status).toBe(404);
    expect((await a.client.del(`/code-changes/${created.json.id}`)).status).toBe(200);
  });

  it('journal reflection + typed items persist', async () => {
    const { client } = await signup();
    const ms = (await client.post('/microservices', { name: 'svc' })).json;
    const cc = (
      await client.post('/code-changes', {
        microserviceId: ms.id,
        environment: 'dev',
        purpose: 'linked',
        changedAt: Date.now(),
      })
    ).json;

    const created = await client.post('/journal', {
      entryDate: today(),
      title: 'Debugged timer',
      category: 'work',
      mood: 'good',
      body: 'Main notes',
      reflectionSummary: 'Stay sharp on sockets',
      codeChangeId: cc.id,
      tags: ['backend'],
      items: [
        { kind: 'learned', text: 'Socket idle events' },
        { kind: 'challenge', text: 'Timezone edge cases' },
        { kind: 'next_step', text: 'Monitor prod', done: false, dueDate: shift(7) },
      ],
    });
    expect(created.status).toBe(201);
    expect(created.json.reflectionSummary).toBe('Stay sharp on sockets');
    expect(created.json.items).toHaveLength(3);
    expect(created.json.items.find((i: { kind: string }) => i.kind === 'next_step')).toMatchObject({
      dueDate: shift(7),
      done: false,
    });

    const updated = await client.patch(`/journal/${created.json.id}`, {
      reflectionSummary: 'Updated reflection',
      items: [{ kind: 'learned', text: 'Only learning' }],
    });
    expect(updated.json.reflectionSummary).toBe('Updated reflection');
    expect(updated.json.items).toHaveLength(1);
  });

  it('communication kinds, stats, review, and ownership', async () => {
    const a = await signup();
    const b = await signup();
    const sentence = await a.client.post('/communication', {
      kind: 'sentence',
      title: 'Polite ask',
      originalSentence: 'Can you help?',
      improvedSentence: 'Would you mind helping me with this?',
      nativeMeaning: 'Request help politely',
      difficulty: 'medium',
      status: 'practicing',
      priority: 'high',
      confidenceLevel: 'medium',
      nextReviewDate: today(),
      commonMistakes: ['Too direct'],
      alternativeSentences: ['Could you assist me?'],
      favorite: true,
    });
    expect(sentence.status).toBe(201);
    expect(sentence.json.originalSentence).toContain('help');
    expect(sentence.json.commonMistakes).toEqual(['Too direct']);

    await a.client.post('/communication', {
      kind: 'vocabulary',
      title: 'deadline',
      word: 'deadline',
      meaning: 'time limit',
      done: true,
      synonyms: ['due date'],
    });
    await a.client.post('/communication', {
      kind: 'speaking',
      title: 'Standup practice',
      speakingTopic: 'Daily standup',
      durationMin: 5,
      wordsSpoken: 120,
      fluencyScore: 70,
      audioKey: `${a.user.id}/audio/fake.webm`,
      audioMime: 'audio/webm',
      audioSize: 1024,
    });
    await a.client.post('/communication', {
      kind: 'grammar',
      title: 'Articles',
      grammarTopic: 'a/an/the',
      ruleText: 'Use an before vowels',
      done: true,
    });
    await a.client.post('/communication', {
      kind: 'thought',
      title: 'Morning thought',
      originalThought: 'I am confuse',
      improvedEnglish: 'I am confused',
      reflection: 'Agreement matters',
    });

    const stats = (await a.client.get('/communication/stats')).json;
    expect(stats.total).toBe(5);
    expect(stats.sentences).toBe(1);
    expect(stats.vocabularyLearned).toBe(1);
    expect(stats.speakingSessions).toBe(1);
    expect(stats.grammarCompleted).toBe(1);
    expect(stats.dueReview).toBeGreaterThanOrEqual(1);
    expect(stats.favorites).toBeGreaterThanOrEqual(1);

    expect((await b.client.get(`/communication/${sentence.json.id}`)).status).toBe(404);
  });

  it('weak point expanded fields with actions, milestones, links', async () => {
    const { client } = await signup();
    const topic = (await client.post('/study-topics', { name: 'System Design', category: 'system_design' })).json;
    const resource = (await client.post('/resources', { title: 'DDIA', type: 'link', url: 'https://example.com' })).json;
    const created = await client.post('/weak-points', {
      title: 'Rate limiting design',
      category: 'system_design',
      description: 'Struggle with token bucket vs leaky bucket',
      status: 'in_progress',
      priority: 'high',
      currentLevel: 'beginner',
      targetLevel: 'advanced',
      successCriteria: 'Explain tradeoffs clearly',
      confidenceLevel: 'medium',
      whyThisMatters: 'Interview frequency',
      rootCause: 'Limited practice',
      identifiedSourceType: 'interview',
      identifiedSourceText: 'Amazon SDE-2',
      practiceMethod: 'practice',
      timeCommitment: '30 min / day',
      reviewFrequency: 'weekly',
      nextReviewDate: shift(7),
      targetDate: shift(30),
      progress: 20,
      studyTopicId: topic.id,
      resourceId: resource.id,
      tags: ['system-design'],
      actions: [
        { title: 'Read rate limiting chapter', dueDate: shift(3), completed: false },
        { title: 'Draw token bucket', completed: true },
      ],
      milestones: [
        { title: 'Basics', targetPercent: 25, targetDate: shift(7) },
        { title: 'Fluent', targetPercent: 100, targetDate: shift(30) },
      ],
      links: [{ linkType: 'resource', entityId: resource.id, label: 'DDIA' }],
    });
    expect(created.status).toBe(201);
    expect(created.json).toMatchObject({
      category: 'system_design',
      currentLevel: 'beginner',
      targetLevel: 'advanced',
      practiceMethod: 'practice',
    });
    expect(created.json.actions).toHaveLength(2);
    expect(created.json.milestones).toHaveLength(2);
    expect(created.json.links).toHaveLength(1);

    const stats = (await client.get('/weak-points/stats')).json;
    expect(stats.total).toBe(1);
    expect(stats.inProgress).toBe(1);

    const updated = await client.patch(`/weak-points/${created.json.id}`, {
      progress: 40,
      actions: [{ title: 'Only one action', completed: false }],
      milestones: [{ title: 'Halfway', targetPercent: 50, completed: false }],
    });
    expect(updated.json.progress).toBe(40);
    expect(updated.json.actions).toHaveLength(1);
    expect(updated.json.milestones).toHaveLength(1);
  });

  it('dev dashboard aggregates empty then populated, then decrements on delete', async () => {
    const { client } = await signup();
    const empty = (await client.get('/dashboard/dev')).json;
    expect(empty.todayGlance).toMatchObject({
      codeChangesToday: 0,
      journalToday: 0,
      communicationToday: 0,
      weakPointPracticeToday: 0,
    });
    expect(empty.streaks).toMatchObject({
      coding: 0,
      study: 0,
      journaling: 0,
      communication: 0,
      taskCompletion: 0,
    });
    expect(empty.weekStats.codeChanges).toBe(0);

    const ms = (await client.post('/microservices', { name: 'dash-svc' })).json;
    const cc = (
      await client.post('/code-changes', {
        microserviceId: ms.id,
        environment: 'uat',
        title: 'Dash change',
        purpose: 'Populate dashboard',
        changedAt: Date.now(),
        files: [{ path: 'a.ts', changeKind: 'added', additions: 3 }],
      })
    ).json;
    await client.post('/journal', { entryDate: today(), title: 'Dash journal', body: 'notes' });
    await client.post('/communication', { kind: 'sentence', title: 'Hi', done: true });
    await client.post('/weak-points', { title: 'Dash weak', progress: 10, status: 'in_progress' });
    await client.post('/tasks', { title: 'Dash task', dueDate: today(), done: true });

    const populated = (await client.get('/dashboard/dev')).json;
    expect(populated.todayGlance.codeChangesToday).toBe(1);
    expect(populated.todayGlance.journalToday).toBe(1);
    expect(populated.todayGlance.communicationToday).toBe(1);
    expect(populated.weekStats.codeChanges).toBe(1);
    expect(populated.weekStats.filesChanged).toBe(1);
    expect(populated.recentChanges[0].title).toBe('Dash change');
    expect(populated.byEnvironment.some((e: { environment: string; n: number }) => e.environment === 'uat' && e.n >= 1)).toBe(
      true,
    );
    expect(populated.streaks.journaling).toBeGreaterThanOrEqual(1);

    await client.del(`/code-changes/${cc.id}`);
    const after = (await client.get('/dashboard/dev')).json;
    expect(after.todayGlance.codeChangesToday).toBe(0);
    expect(after.weekStats.codeChanges).toBe(0);
  });
});
