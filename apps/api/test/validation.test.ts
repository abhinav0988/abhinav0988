import { describe, expect, it } from 'vitest';
import { isValidDate, isValidTime, resourceSchema, targetSchema } from '@progressstack/shared';
import { signup } from './helpers';

const target = (over: Record<string, unknown> = {}) => ({
  title: 'Apply to 10 jobs',
  category: 'job_search',
  targetValue: 10,
  startDate: '2026-10-01',
  targetDate: '2026-10-31',
  ...over,
});

describe('shared validators', () => {
  it('accepts real calendar dates only', () => {
    expect(isValidDate('2026-02-28')).toBe(true);
    expect(isValidDate('2028-02-29')).toBe(true);
    expect(isValidDate('2026-02-29')).toBe(false);
    expect(isValidDate('2026-02-31')).toBe(false);
    expect(isValidDate('2026-13-01')).toBe(false);
    expect(isValidDate('2026-1-01')).toBe(false);
  });

  it('accepts real times only', () => {
    expect(isValidTime('23:59')).toBe(true);
    expect(isValidTime('24:00')).toBe(false);
    expect(isValidTime('12:60')).toBe(false);
  });

  it('allows empty optional URLs and http(s) only', () => {
    const base = { title: 'Doc', type: 'article' };
    expect(resourceSchema.safeParse({ ...base, url: '' }).success).toBe(true);
    expect(resourceSchema.safeParse({ ...base }).success).toBe(true);
    expect(resourceSchema.safeParse({ ...base, url: 'https://example.com/a' }).success).toBe(true);
    expect(resourceSchema.safeParse({ ...base, url: 'http://example.com' }).success).toBe(true);
    for (const bad of ['javascript:alert(1)', 'JAVASCRIPT:alert(1)', 'data:text/html,<b>x</b>', 'file:///etc/passwd', 'ftp://x.y']) {
      expect(resourceSchema.safeParse({ ...base, url: bad }).success).toBe(false);
    }
  });

  it('reports reversed ranges on the end field', () => {
    const r = targetSchema.safeParse(target({ startDate: '2026-10-31', targetDate: '2026-10-01' }));
    expect(r.success).toBe(false);
    expect(r.error!.flatten().fieldErrors.targetDate).toBeDefined();
  });
});

describe('API validation', () => {
  it('rejects impossible dates', async () => {
    const { client } = await signup();
    const res = await client.post('/targets', target({ targetDate: '2026-02-31' }));
    expect(res.status).toBe(400);
    expect(res.json.fields.targetDate).toBeDefined();
    const log = await client.post('/daily-logs', {
      logDate: '2026-04-31',
      startTime: '09:00',
      endTime: '10:00',
      category: 'study',
      description: 'x',
    });
    expect(log.status).toBe(400);
    expect((await client.get('/calendar?from=2026-02-30&to=2026-03-10')).status).toBe(400);
  });

  it('rejects reversed ranges on create and on partial update', async () => {
    const { client } = await signup();
    const reversed = await client.post('/targets', target({ startDate: '2026-10-31', targetDate: '2026-10-01' }));
    expect(reversed.status).toBe(400);
    expect(reversed.json.fields.targetDate).toBeDefined();

    const created = await client.post('/targets', target());
    expect(created.status).toBe(201);
    const patch = await client.patch(`/targets/${created.json.id}`, { targetDate: '2026-09-01' });
    expect(patch.status).toBe(400);
    expect(patch.json.fields.targetDate).toBeDefined();

    const topic = await client.post('/study-topics', { name: 'Go', category: 'backend', startDate: '2026-05-10' });
    expect(topic.status).toBe(201);
    const topicPatch = await client.patch(`/study-topics/${topic.json.id}`, { targetDate: '2026-05-01' });
    expect(topicPatch.status).toBe(400);

    const ev = await client.post('/calendar-events', { title: 'x', startsAt: 2_000_000_000_000, endsAt: 1_999_999_999_000 });
    expect(ev.status).toBe(400);
    expect(ev.json.fields.endsAt).toBeDefined();

    const ordered = await client.post('/calendar-events', { title: 'x', startsAt: 2_000_000_000_000, endsAt: 2_000_003_600_000 });
    expect(ordered.status).toBe(201);
    expect(ordered.json.endsAt).toBe(2_000_003_600_000);
  });

  it('rejects javascript: URLs and accepts https URLs', async () => {
    const { client } = await signup();
    const bad = await client.post('/resources', { title: 'x', type: 'article', url: 'javascript:alert(document.cookie)' });
    expect(bad.status).toBe(400);
    expect(bad.json.fields.url).toBeDefined();
    const badCompany = await client.post('/companies', { name: 'Evil', website: 'javascript:alert(1)' });
    expect(badCompany.status).toBe(400);

    const good = await client.post('/resources', { title: 'x', type: 'article', url: 'https://example.com/post' });
    expect(good.status).toBe(201);
    const empty = await client.post('/companies', { name: 'Acme', website: '' });
    expect(empty.status).toBe(201);
    expect(empty.json.website).toBeNull();
  });
});
