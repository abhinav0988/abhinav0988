import { describe, expect, it } from 'vitest';
import { signup } from './helpers';

describe('cross-user foreign keys', () => {
  it("rejects a resource pointing at another user's study topic", async () => {
    const owner = await signup();
    const attacker = await signup();
    const topic = await owner.client.post('/study-topics', { name: 'Secret topic', category: 'backend' });
    expect(topic.status).toBe(201);

    const create = await attacker.client.post('/resources', { title: 'x', type: 'article', topicId: topic.json.id });
    expect(create.status).toBe(404);

    const mine = await attacker.client.post('/resources', { title: 'y', type: 'article' });
    const update = await attacker.client.patch(`/resources/${mine.json.id}`, { topicId: topic.json.id });
    expect(update.status).toBe(404);

    const own = await owner.client.post('/resources', { title: 'z', type: 'article', topicId: topic.json.id });
    expect(own.status).toBe(201);
  });

  it('rejects foreign keys owned by another user on every linking endpoint', async () => {
    const owner = await signup();
    const attacker = await signup();
    const company = (await owner.client.post('/companies', { name: 'Owner Co' })).json;
    const application = (await owner.client.post('/applications', { companyId: company.id, role: 'Engineer' })).json;
    const topic = (await owner.client.post('/study-topics', { name: 'T', category: 'backend' })).json;
    const target = (
      await owner.client.post('/targets', { title: 'T', category: 'study', targetValue: 1, startDate: '2026-10-01', targetDate: '2026-10-02' })
    ).json;
    const service = (await owner.client.post('/microservices', { name: 'svc' })).json;
    const change = (
      await owner.client.post('/code-changes', { microserviceId: service.id, environment: 'dev', purpose: 'p', changedAt: Date.now() })
    ).json;

    const a = attacker.client;
    const attempts = [
      a.post('/applications', { companyId: company.id, role: 'x' }),
      a.post('/interviews', { applicationId: application.id, round: 'hr', scheduledAt: Date.now() + 86_400_000 }),
      a.post('/daily-logs', { logDate: '2026-10-01', startTime: '09:00', endTime: '10:00', category: 'study', description: 'x', topicId: topic.id }),
      a.post('/daily-logs', { logDate: '2026-10-01', startTime: '09:00', endTime: '10:00', category: 'study', description: 'x', companyId: company.id }),
      a.post('/tasks', { title: 'x', targetId: target.id }),
      a.post('/notes', { title: 'x', category: 'study', topicId: topic.id }),
      a.post('/notes', { title: 'x', category: 'study', applicationId: application.id }),
      a.post('/code-changes', { microserviceId: service.id, environment: 'dev', purpose: 'p', changedAt: Date.now() }),
      a.post('/journal', { entryDate: '2026-10-01', title: 'x', codeChangeId: change.id }),
    ];
    for (const res of await Promise.all(attempts)) expect(res.status).toBe(404);
  });

  it("rejects references to another user's uploaded files", async () => {
    const owner = await signup();
    const attacker = await signup();
    const key = `${owner.user.id}/logos/abc-logo.png`;
    expect((await attacker.client.post('/companies', { name: 'x', logoKey: key })).status).toBe(400);
    expect((await attacker.client.post('/resources', { title: 'x', type: 'pdf', r2Key: key })).status).toBe(400);
    expect((await attacker.client.patch('/me/profile', { avatarKey: key })).status).toBe(400);
    expect((await owner.client.post('/companies', { name: 'mine', logoKey: key })).status).toBe(201);
  });
});
