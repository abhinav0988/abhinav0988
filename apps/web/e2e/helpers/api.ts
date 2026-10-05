import { type APIRequestContext, expect } from '@playwright/test';

export async function apiJson<T>(request: APIRequestContext, method: 'GET' | 'POST' | 'PATCH' | 'DELETE', path: string, data?: unknown): Promise<T> {
  const res = await request.fetch(path, {
    method,
    data,
    headers: data !== undefined ? { 'Content-Type': 'application/json' } : undefined,
  });
  const text = await res.text();
  expect(res.ok(), `${method} ${path} -> ${res.status()} ${text}`).toBeTruthy();
  return text ? (JSON.parse(text) as T) : (null as T);
}

export async function seedJobFlow(request: APIRequestContext, suffix = Date.now()) {
  const company = await apiJson<{ id: string; name: string }>(request, 'POST', '/api/companies', { name: `Acme ${suffix}` });
  const application = await apiJson<{ id: string; role: string; status: string }>(request, 'POST', '/api/applications', {
    companyId: company.id,
    role: `Engineer ${suffix}`,
    status: 'applied',
  });
  const interview = await apiJson<{ id: string }>(request, 'POST', '/api/interviews', {
    applicationId: application.id,
    round: 'technical',
    scheduledAt: Date.now() + 86_400_000,
    durationMin: 45,
  });
  return { company, application, interview };
}

export async function seedStudyFlow(request: APIRequestContext, suffix = Date.now()) {
  const today = new Date().toISOString().slice(0, 10);
  const topic = await apiJson<{ id: string; name: string }>(request, 'POST', '/api/study-topics', {
    name: `Graphs ${suffix}`,
    category: 'dsa',
    startDate: today,
    targetDate: today,
  });
  const log = await apiJson<{ id: string; durationMin: number }>(request, 'POST', '/api/daily-logs', {
    logDate: today,
    startTime: '09:00',
    endTime: '10:00',
    category: 'study',
    description: `BFS practice ${suffix}`,
    topicId: topic.id,
  });
  return { topic, log, today };
}

export async function seedManyCompanies(request: APIRequestContext, count: number, prefix = 'Bulk') {
  const ids: string[] = [];
  for (let i = 0; i < count; i++) {
    const co = await apiJson<{ id: string }>(request, 'POST', '/api/companies', { name: `${prefix} ${String(i).padStart(3, '0')}` });
    ids.push(co.id);
  }
  return ids;
}
