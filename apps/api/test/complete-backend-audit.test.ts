/**
 * Complete backend feature-by-feature audit against isolated Worker D1/R2.
 * Emits COMPLETE_AUDIT_JSON for acceptance docs. Prefer DB-backed assertions over HTTP-only checks.
 */
import { env } from 'cloudflare:test';
import { afterAll, describe, expect, it } from 'vitest';
import { gradeStudy } from '@progressstack/shared';
import { todayIn, addDays } from '../src/lib/dates';
import { runScheduled } from '../src/scheduled';
import { Client, PASSWORD, freshEmail, signup } from './helpers';

type Status = 'PASS' | 'FAIL' | 'PARTIAL' | 'BLOCKED' | 'NOT_TESTED';
type Row = { id: string; module: string; feature: string; status: Status; notes: string };
const results: Row[] = [];
const record = (id: string, module: string, feature: string, status: Status, notes = '') => {
  results.push({ id, module, feature, status, notes });
};

const today = () => todayIn('Asia/Kolkata');
const count = async (sql: string, ...binds: unknown[]) =>
  (await env.DB.prepare(sql).bind(...binds).first<{ n: number }>())!.n;

afterAll(() => {
  console.log(`COMPLETE_AUDIT_JSON:${JSON.stringify(results)}`);
});

describe('Complete audit — auth & isolation', () => {
  it('signup/login/logout/me and cross-user company isolation with DB checks', async () => {
    const email = freshEmail('audit-a');
    const a = await signup(email);
    const b = await signup(freshEmail('audit-b'));
    record('BE-AUTH-01', 'auth', 'signup session', a.client.cookie ? 'PASS' : 'FAIL');

    const login = await new Client().post('/auth/login', { email, password: PASSWORD });
    record('BE-AUTH-02', 'auth', 'login', login.status === 200 ? 'PASS' : 'FAIL', `status=${login.status}`);

    const me = await a.client.get('/auth/me');
    record('BE-AUTH-03', 'auth', 'session me', me.status === 200 && me.json?.user?.id === a.user.id ? 'PASS' : 'FAIL');

    const co = await a.client.post('/companies', { name: `AuditCo ${Date.now()}` });
    expect(co.status).toBe(201);
    const dbCo = await count('SELECT COUNT(*) AS n FROM companies WHERE id=? AND user_id=?', co.json.id, a.user.id);
    record('BE-CAREER-01', 'career', 'company create+DB', dbCo === 1 ? 'PASS' : 'FAIL');

    const leak = await b.client.get(`/companies/${co.json.id}`);
    record('BE-SEC-01', 'security', 'company ownership', leak.status === 404 ? 'PASS' : 'FAIL', `status=${leak.status}`);

    const logout = await a.client.post('/auth/logout');
    const after = await a.client.get('/auth/me');
    record('BE-AUTH-04', 'auth', 'logout invalidates', logout.status === 200 && after.status === 401 ? 'PASS' : 'FAIL');
  });

  it('rejects unauthenticated access on protected surfaces', async () => {
    const c = new Client();
    const paths = [
      '/companies',
      '/applications',
      '/interviews',
      '/study-topics',
      '/study-practice',
      '/tasks',
      '/targets',
      '/daily-logs',
      '/self-care/summary',
      '/salary/summary',
      '/dashboard',
      '/notes',
      '/schedule/items',
      '/me/preferences',
    ];
    const bad: string[] = [];
    for (const p of paths) {
      const res = await c.get(p);
      if (res.status !== 401) bad.push(`${p}=${res.status}`);
    }
    record('BE-SEC-02', 'security', 'auth gate protected GETs', bad.length === 0 ? 'PASS' : 'FAIL', bad.join(',') || 'all 401');
    expect(bad).toEqual([]);
  });
});

describe('Complete audit — career workflow', () => {
  it('company → application → interview → dashboard → salary offer with ownership', async () => {
    const a = await signup();
    const b = await signup();
    const co = await a.client.post('/companies', { name: `Flow ${Date.now()}`, industry: 'tech' });
    const app = await a.client.post('/applications', { companyId: co.json.id, role: 'SDE', status: 'applied' });
    expect(app.status).toBe(201);
    const status = await a.client.patch(`/applications/${app.json.id}/status`, { status: 'technical', note: 'moved to technical' });
    record(
      'BE-CAREER-02',
      'career',
      'application status',
      status.status === 200 && status.json.status === 'technical' ? 'PASS' : 'FAIL',
      `status=${status.status} body=${JSON.stringify(status.json).slice(0, 120)}`,
    );
    const events = await a.client.get(`/applications/${app.json.id}/timeline`);
    record(
      'BE-CAREER-02b',
      'career',
      'application timeline',
      events.status === 200 && (events.json.items?.length ?? 0) >= 1 ? 'PASS' : 'FAIL',
    );

    const iv = await a.client.post('/interviews', {
      applicationId: app.json.id,
      round: 'technical',
      scheduledAt: Date.now() + 86_400_000,
      durationMin: 60,
    });
    expect(iv.status).toBe(201);
    record('BE-CAREER-03', 'career', 'interview create', iv.status === 201 ? 'PASS' : 'FAIL');
    record('BE-SEC-03', 'security', 'interview isolation', (await b.client.get(`/interviews/${iv.json.id}`)).status === 404 ? 'PASS' : 'FAIL');

    const dash = await a.client.get('/dashboard');
    record(
      'BE-ANA-01',
      'analytics',
      'dashboard interview KPI',
      dash.json?.kpis?.interviews >= 1 && dash.json?.kpis?.upcomingInterviews >= 1 ? 'PASS' : 'FAIL',
      JSON.stringify(dash.json?.kpis),
    );

    const offer = await a.client.post('/salary/offers', {
      company: co.json.name,
      role: 'SDE',
      fixedAnnual: 1_200_000,
      applicationId: app.json.id,
    });
    record('BE-CAREER-04', 'career', 'salary offer link', offer.status === 201 ? 'PASS' : 'FAIL', `status=${offer.status} ${JSON.stringify(offer.json).slice(0, 120)}`);
    if (offer.status === 201) {
      record('BE-SEC-04', 'security', 'offer isolation', (await b.client.get(`/salary/offers/${offer.json.id}`)).status === 404 ? 'PASS' : 'FAIL');
    } else {
      record('BE-SEC-04', 'security', 'offer isolation', 'NOT_TESTED', 'offer create failed');
    }
  });
});

describe('Complete audit — study + practice scoring', () => {
  it('grades server-side, persists score in D1, rejects stale versions and cross-user start', async () => {
    const a = await signup();
    const b = await signup();
    const q = {
      prompt: '2+2?',
      concept: 'Addition',
      options: ['3', '4', '5', '6'],
      correct: 1,
      explanation: '2+2=4',
    };
    const test = await a.client.post('/study-practice', { title: 'Audit Math', questions: [q, { ...q, prompt: '3+3?', correct: 2 }] });
    expect(test.status).toBe(201);
    expect((await b.client.post(`/study-practice/${test.json.id}/start`)).status).toBe(404);

    const start = await a.client.post(`/study-practice/${test.json.id}/start`);
    expect(start.status).toBe(201);
    expect(start.json.questions[0].correct).toBeUndefined();

    await a.client.patch(`/study-practice/attempts/${start.json.id}`, { version: 0, answers: [1, 0] });
    const submit = await a.client.post(`/study-practice/attempts/${start.json.id}/submit`, { version: 1 });
    const expected = gradeStudy(
      [
        q,
        { ...q, prompt: '3+3?', correct: 2 },
      ],
      [1, 0],
    );
    expect(submit.json.score).toBe(expected);
    expect(expected).toBe(50);

    const row = await env.DB.prepare('SELECT score, status FROM study_test_attempts WHERE id=?').bind(start.json.id).first<{ score: number; status: string }>();
    record(
      'BE-STUDY-01',
      'study',
      'practice score D1',
      row?.score === 50 && row.status === 'submitted' ? 'PASS' : 'FAIL',
      JSON.stringify(row),
    );

    const stale = await a.client.patch(`/study-practice/attempts/${start.json.id}`, { version: 1, answers: [1, 2] });
    record('BE-STUDY-02', 'study', 'stale version after submit', stale.status === 409 ? 'PASS' : 'FAIL', `status=${stale.status}`);

    const again = await a.client.post(`/study-practice/attempts/${start.json.id}/submit`, { version: 99 });
    record('BE-STUDY-03', 'study', 'idempotent resubmit', again.status === 200 && again.json.score === 50 ? 'PASS' : 'FAIL');
  });
});

describe('Complete audit — productivity', () => {
  it('tasks, daily logs, targets, notes, calendar events, tags, search', async () => {
    const { client, user } = await signup();
    const d = today();

    const task = await client.post('/tasks', { title: 'Audit task', dueDate: d, status: 'pending', category: 'personal' });
    expect(task.status).toBe(201);
    const done = await client.patch(`/tasks/${task.json.id}`, { done: true });
    record('BE-PROD-01', 'productivity', 'task complete', done.json.status === 'complete' && done.json.done === true ? 'PASS' : 'FAIL');

    const log = await client.post('/daily-logs', {
      logDate: d,
      startTime: '09:00',
      endTime: '09:45',
      category: 'study',
      description: 'audit study block',
    });
    record('BE-PROD-02', 'productivity', 'daily log', log.status === 201 ? 'PASS' : 'FAIL', `status=${log.status} ${JSON.stringify(log.json).slice(0, 120)}`);
    const logN = await count('SELECT COUNT(*) AS n FROM daily_logs WHERE user_id=? AND log_date=?', user.id, d);
    record('BE-PROD-02b', 'productivity', 'daily log DB', logN >= 1 ? 'PASS' : 'FAIL', `n=${logN}`);

    const target = await client.post('/targets', {
      title: 'Audit target',
      category: 'job_search',
      targetValue: 10,
      currentValue: 3,
      startDate: d,
      targetDate: addDays(d, 14),
    });
    record('BE-PROD-03', 'productivity', 'target create', target.status === 201 ? 'PASS' : 'FAIL', `status=${target.status} ${JSON.stringify(target.json).slice(0, 120)}`);

    const note = await client.post('/notes', { title: 'Audit note XYZABC', category: 'study', content: 'hello search token XYZABC' });
    expect(note.status).toBe(201);
    const tag = await client.post('/tags', { name: `audit-tag-${Date.now()}` });
    record('BE-PROD-04', 'productivity', 'tags', tag.status === 201 ? 'PASS' : 'FAIL', `status=${tag.status}`);

    const ev = await client.post('/calendar-events', {
      title: 'Audit event',
      startsAt: Date.now() + 3_600_000,
      endsAt: Date.now() + 7_200_000,
    });
    record('BE-PROD-05', 'productivity', 'calendar event', ev.status === 201 ? 'PASS' : 'FAIL', `status=${ev.status}`);

    const search = await client.get('/search?q=XYZABC');
    const blob = JSON.stringify(search.json);
    record('BE-PROD-06', 'productivity', 'FTS search notes', search.status === 200 && blob.includes('XYZABC') ? 'PASS' : search.status === 200 ? 'PARTIAL' : 'FAIL', blob.slice(0, 200));
  });
});

describe('Complete audit — developer tools', () => {
  it('microservices, journal, weak points, code changes CRUD + isolation', async () => {
    const a = await signup();
    const b = await signup();
    const svc = await a.client.post('/microservices', { name: 'audit-svc' });
    record('BE-DEV-01', 'developer', 'microservices create', svc.status === 201 ? 'PASS' : 'FAIL', `status=${svc.status}`);
    record('BE-SEC-05', 'security', 'microservice isolation', (await b.client.get(`/microservices/${svc.json?.id}`)).status === 404 ? 'PASS' : 'FAIL');

    const j = await a.client.post('/journal', { title: 'Audit journal', entryDate: today() });
    record('BE-DEV-02', 'developer', 'journal create', j.status === 201 ? 'PASS' : 'FAIL', `status=${j.status}`);

    const wp = await a.client.post('/weak-points', { title: 'Audit WP', category: 'other', priority: 'medium' });
    record('BE-DEV-03', 'developer', 'weak point create', wp.status === 201 ? 'PASS' : 'FAIL', `status=${wp.status}`);

    const cc = await a.client.post('/code-changes', {
      microserviceId: svc.json.id,
      environment: 'dev',
      purpose: 'audit change',
      changedAt: Date.now(),
      files: [{ path: 'audit.ts', changeKind: 'added' }],
    });
    record('BE-DEV-04', 'developer', 'code change create', cc.status === 201 ? 'PASS' : 'FAIL', `status=${cc.status}`);
  });
});

describe('Complete audit — self-care core modules', () => {
  it('water/medicine/food/sleep/habits with aggregates and ownership', async () => {
    const a = await signup();
    const b = await signup();
    const d = today();

    const waterGoal = await a.client.put('/self-care/goals/water', { target: 2000 });
    record('BE-CARE-01', 'self-care', 'water goal', waterGoal.status === 200 ? 'PASS' : 'FAIL', `status=${waterGoal.status}`);

    const water = await a.client.post('/self-care/entries', {
      module: 'water',
      kind: 'log',
      status: 'completed',
      date: d,
      amount: 250,
      title: 'Glass',
    });
    expect(water.status).toBe(201);
    const summary = await a.client.get(`/self-care/summary?from=${d}&to=${d}`);
    const waterDay = (summary.json?.daily ?? []).find((row: { module: string }) => row.module === 'water');
    record(
      'BE-CARE-02',
      'self-care',
      'water in summary',
      summary.status === 200 && Number(waterDay?.total) >= 250 ? 'PASS' : 'FAIL',
      `status=${summary.status} water=${JSON.stringify(waterDay)}`,
    );
    record('BE-SEC-06', 'security', 'care entry isolation', (await b.client.get(`/self-care/entries/${water.json.id}`)).status === 404 ? 'PASS' : 'FAIL');

    const med = await a.client.post('/self-care/records', {
      operationId: `med-audit-${Date.now()}`,
      input: {
        module: 'medicine',
        kind: 'item',
        title: 'Audit Pill',
        date: d,
        time: '08:00',
        amount: 1,
        status: 'active',
        repeat: 'none',
        details: { dosage: '1 tablet', stock: 10, reminderEnabled: 'No', inventoryUnit: 'tablets' },
      },
    });
    record('BE-CARE-03', 'self-care', 'medicine item', med.status === 201 ? 'PASS' : 'FAIL', `status=${med.status} ${JSON.stringify(med.json).slice(0, 120)}`);

    const food = await a.client.post('/self-care/entries', {
      module: 'food',
      kind: 'log',
      status: 'completed',
      date: d,
      title: 'Audit meal',
      amount: 400,
      details: {
        mealItems: JSON.stringify([
          { name: 'Oats', quantity: 100, basisQuantity: 100, unit: 'g', calories: 380, protein: 12, carbs: 60, fat: 8, fiber: 8, sugar: 1, sodium: 5 },
        ]),
      },
    });
    record('BE-CARE-04', 'self-care', 'food meal with label calories', food.status === 201 ? 'PASS' : 'FAIL', `status=${food.status}`);

    const sleep = await a.client.post('/self-care/entries', {
      module: 'sleep',
      kind: 'log',
      status: 'completed',
      date: d,
      title: 'Night',
      details: { bedtime: '23:00', wakeTime: '07:00', latency: 10 },
    });
    record('BE-CARE-05', 'self-care', 'sleep log', sleep.status === 201 ? 'PASS' : 'FAIL', `status=${sleep.status} ${JSON.stringify(sleep.json).slice(0, 120)}`);

    const habit = await a.client.post('/self-care/entries', {
      module: 'habits',
      kind: 'item',
      status: 'active',
      date: d,
      title: 'Audit Habit',
      repeat: 'daily',
    });
    record('BE-CARE-06', 'self-care', 'habit item', habit.status === 201 ? 'PASS' : 'FAIL', `status=${habit.status}`);

    const reports = await a.client.get(`/self-care/reports?from=${d}&to=${d}`);
    record('BE-CARE-07', 'self-care', 'reports', reports.status === 200 ? 'PASS' : 'FAIL', `status=${reports.status}`);
  });
});

describe('Complete audit — cron/timers', () => {
  it('scheduled interview reminder is idempotent', async () => {
    const { client, user } = await signup();
    const co = await client.post('/companies', { name: `CronCo ${Date.now()}` });
    const app = await client.post('/applications', { companyId: co.json.id, role: 'SDE', status: 'technical' });
    const when = Date.now() + 12 * 3_600_000;
    await client.post('/interviews', { applicationId: app.json.id, round: 'hr', scheduledAt: when, durationMin: 30, status: 'upcoming' });

    await runScheduled(env, Date.now(), { hourly: true });
    await runScheduled(env, Date.now(), { hourly: true });
    const n = await count(
      `SELECT COUNT(*) AS n FROM notifications WHERE user_id=? AND kind='interview_reminder' AND dedupe_key LIKE 'interview:%'`,
      user.id,
    );
    record('BE-CRON-01', 'cron', 'interview reminder idempotent', n === 1 ? 'PASS' : n === 0 ? 'PARTIAL' : 'FAIL', `n=${n}`);
  });
});

describe('Complete audit — assessments + communication', () => {
  it('assessment create and communication stats zeros for empty user', async () => {
    const { client } = await signup();
    const topic = await client.post('/study-topics', { name: 'Assess topic', category: 'other' });
    const as = await client.post('/assessments', {
      kind: 'interview',
      question: 'Explain indexes',
      concept: 'Database indexes',
      score: 80,
      studyTopicId: topic.json.id,
      dedupeKey: `audit-assess-${Date.now()}`,
    });
    record('BE-DEV-05', 'developer', 'assessment', as.status === 201 || as.status === 200 ? 'PASS' : 'FAIL', `status=${as.status} ${JSON.stringify(as.json).slice(0, 100)}`);

    const stats = await client.get('/communication/stats');
    record('BE-DEV-06', 'developer', 'communication empty stats', stats.status === 200 && stats.json.sentences === 0 ? 'PASS' : 'FAIL');
  });
});

describe('Complete audit — R2 storage', () => {
  it('upload, download ownership, document attach/delete cleans R2', async () => {
    const a = await signup();
    const b = await signup();
    const bytes = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
    const form = new FormData();
    form.append('file', new File([bytes], 'audit.png', { type: 'image/png' }));
    form.append('purpose', 'docs');

    const up = await appForm(a.client, '/uploads', form);
    record('BE-STOR-01', 'storage', 'upload', up.status === 201 && up.json?.key?.startsWith(`${a.user.id}/`) ? 'PASS' : 'FAIL', `status=${up.status}`);

    if (up.status === 201) {
      const ok = await a.client.get(`/files/${up.json.key}`);
      const leak = await b.client.get(`/files/${up.json.key}`);
      record('BE-STOR-02', 'storage', 'file ownership', ok.status === 200 && leak.status === 404 ? 'PASS' : 'FAIL', `ok=${ok.status} leak=${leak.status}`);
    }

    const co = await a.client.post('/companies', { name: `DocCo ${Date.now()}` });
    const application = await a.client.post('/applications', { companyId: co.json.id, role: 'QA', status: 'applied' });
    const docForm = new FormData();
    docForm.append('file', new File([bytes], 'resume.png', { type: 'image/png' }));
    docForm.append('applicationId', application.json.id);
    const doc = await appForm(a.client, '/documents', docForm);
    record('BE-STOR-03', 'storage', 'document create', doc.status === 201 ? 'PASS' : 'FAIL', `status=${doc.status}`);

    if (doc.status === 201) {
      const key = doc.json.r2Key as string;
      expect((await a.client.get(`/files/${key}`)).status).toBe(200);
      const del = await a.client.del(`/documents/${doc.json.id}`);
      const after = await a.client.get(`/files/${key}`);
      record('BE-STOR-04', 'storage', 'document delete cleans R2', del.status === 200 && after.status === 404 ? 'PASS' : 'FAIL', `del=${del.status} after=${after.status}`);
    }
  });
});

/** Multipart helper — Client JSON helper cannot send FormData. */
async function appForm(client: Client, path: string, form: FormData) {
  const { app } = await import('../src/index');
  const res = await app.request(
    `http://localhost/api${path}`,
    {
      method: 'POST',
      headers: {
        'CF-Connecting-IP': client.ip,
        ...(client.cookie ? { Cookie: client.cookie } : {}),
      },
      body: form,
    },
    env,
  );
  const text = await res.text();
  let json: any; // eslint-disable-line @typescript-eslint/no-explicit-any
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = text;
  }
  return { status: res.status, json };
}
