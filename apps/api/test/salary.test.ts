import { d1Files } from '../src/lib/fileStore';
import { env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import {
  analyzeResume,
  compensationMath,
  evaluateNegotiation,
  figuresInLakhs,
  marketRange,
  offerFirstYear,
  pctIncrease,
  salaryScenarios,
  selectComparable,
  type BenchmarkLike,
  type CoachContext,
  type ScenarioInput,
} from '@progressstack/shared';
import { app } from '../src/index';
import { addDays, todayIn } from '../src/lib/dates';
import { signup, type Client } from './helpers';

const TODAY = '2026-10-09';
const L = (lpa: number) => Math.round(lpa * 100_000);

const bench = (over: Partial<BenchmarkLike>): BenchmarkLike => ({
  id: Math.random().toString(36).slice(2),
  source: 'glassdoor',
  salaryType: 'total_cash',
  role: 'Node.js Developer',
  location: 'Hyderabad',
  experienceMin: 3,
  experienceMax: 5,
  minAnnual: L(8),
  medianAnnual: L(11),
  maxAnnual: L(15),
  retrievedDate: '2026-09-20',
  confidence: 'medium',
  ...over,
});

const profile = (over: Partial<NonNullable<ScenarioInput['profile']>> = {}): NonNullable<ScenarioInput['profile']> => ({
  currentCtc: L(5.5),
  fixedAnnual: L(5),
  variableAnnual: L(0.5),
  experienceYears: 3.5,
  currentLocation: 'Hyderabad',
  preferredLocations: ['Bengaluru'],
  targetCtc: null,
  minAcceptable: null,
  confirmed: true,
  ...over,
});

const readiness = { interviewAvg: null, interviewAttempts: 0, coreEvidence: null, coreTotal: 14 };

const coach = (over: Partial<CoachContext> = {}): CoachContext => ({
  currentCtc: L(5.5),
  fixedAnnual: L(5),
  variableAnnual: L(0.5),
  targetCtc: L(14),
  minAcceptable: L(10),
  experienceYears: 3.5,
  role: 'Backend Engineer',
  location: 'Hyderabad',
  noticeDays: 60,
  activeOffers: 0,
  bestOfferAnnual: null,
  resumeSkills: null,
  resumeText: null,
  topSkills: ['Node.js', 'MongoDB'],
  benchmarkCount: 3,
  marketMid: L(11),
  ...over,
});

describe('salary calculations', () => {
  it('computes percentage increments and rejects invalid bases', () => {
    expect(pctIncrease(L(5.5), L(14))).toBe(154.55);
    expect(pctIncrease(L(10), L(10))).toBe(0);
    expect(pctIncrease(L(10), L(9))).toBe(-10);
    expect(pctIncrease(0, L(9))).toBeNull();
    expect(pctIncrease(null, L(9))).toBeNull();
    expect(pctIncrease(L(5), -1)).toBeNull();
    expect(pctIncrease(Number.NaN, L(9))).toBeNull();
  });

  it('splits fixed and variable pay and only estimates take-home with user deductions', () => {
    const m = compensationMath({ current: L(5.5), expected: L(14), variablePct: 10 });
    expect(m.fixed).toBe(1_260_000);
    expect(m.variable).toBe(140_000);
    expect(m.monthlyGross).toBe(105_000);
    expect(m.annualDiff).toBe(850_000);
    expect(m.pct).toBe(154.55);
    expect(m.takeHome).toBeNull();
    expect(compensationMath({ current: L(5.5), expected: L(14), variablePct: 10, monthlyDeductions: 15_000 }).takeHome).toBe(90_000);
    expect(compensationMath({ current: null, expected: L(14) }).pct).toBeNull();
    expect(compensationMath({ current: L(5), expected: 0 }).error).toMatch(/above zero/);
    expect(compensationMath({ current: L(5), expected: L(10), variablePct: 120 }).error).toMatch(/between 0 and 100/);
    expect(compensationMath({ current: L(5), expected: L(10), monthlyDeductions: -5 }).error).toMatch(/negative/);
    expect(compensationMath({ current: L(5), expected: L(6), monthlyDeductions: 600_000 }).error).toMatch(/higher than monthly gross/);
  });

  it('never compares different salary types, stale, future or out-of-band benchmarks', () => {
    const list = [
      bench({ id: 'ok' }),
      bench({ id: 'fixed', salaryType: 'fixed' }),
      bench({ id: 'equity', salaryType: 'total_comp' }),
      bench({ id: 'stale', retrievedDate: '2025-06-01' }),
      bench({ id: 'future', retrievedDate: '2026-12-01' }),
      bench({ id: 'senior', experienceMin: 8, experienceMax: 12 }),
      bench({ id: 'pune', location: 'Pune' }),
      bench({ id: 'india', location: 'India' }),
      bench({ id: 'blr', location: 'Bangalore' }),
    ];
    const { used, excluded } = selectComparable(list, { years: 3.5, locations: ['Hyderabad', 'Bengaluru'], salaryType: 'total_cash', today: TODAY });
    expect(used.map((b) => b.id).sort()).toEqual(['blr', 'india', 'ok']);
    const reason = (id: string) => excluded.find((e) => e.id === id)?.reason ?? '';
    expect(reason('fixed')).toMatch(/not comparable/);
    expect(reason('equity')).toMatch(/not comparable/);
    expect(reason('stale')).toMatch(/365 days/);
    expect(reason('future')).toMatch(/future/);
    expect(reason('senior')).toMatch(/above yours/);
    expect(reason('pune')).toMatch(/Location/);
  });

  it('reports insufficient data instead of inventing a market range', () => {
    expect(marketRange([bench({})])).toBeNull();
    const r = salaryScenarios({ profile: profile(), benchmarks: [bench({})], offers: [], readiness, salaryType: 'total_cash', today: TODAY });
    expect(r.status).toBe('insufficient');
    expect(r.scenarios).toEqual([]);
    expect(r.reasons.join(' ')).toMatch(/at least 2/);
  });

  it('derives scenarios from benchmarks, not from current CTC', () => {
    const benchmarks = [
      bench({ minAnnual: L(8), medianAnnual: L(11), maxAnnual: L(15) }),
      bench({ minAnnual: L(9), medianAnnual: L(12), maxAnnual: L(16) }),
      bench({ minAnnual: L(7), medianAnnual: L(10), maxAnnual: L(14), source: 'ambitionbox' }),
    ];
    const a = salaryScenarios({ profile: profile(), benchmarks, offers: [], readiness, salaryType: 'total_cash', today: TODAY });
    const b = salaryScenarios({ profile: profile({ currentCtc: L(9) }), benchmarks, offers: [], readiness, salaryType: 'total_cash', today: TODAY });
    expect(a.status).toBe('ok');
    expect(a.market).toEqual({ low: L(8), mid: L(11), high: L(15), count: 3 });
    expect(a.scenarios.map((s) => s.annual)).toEqual([L(8), L(11), L(15)]);
    expect(b.scenarios.map((s) => s.annual)).toEqual(a.scenarios.map((s) => s.annual));
    expect(a.scenarios[1].pct).toBe(100);
    expect(a.scenarios[1].annualDiff).toBe(L(5.5));
    expect(a.scenarios[1].evidence.join(' ')).toMatch(/Glassdoor, AmbitionBox/);
  });

  it('uses an active offer as the conservative floor and labels unconfirmed values as assumptions', () => {
    const benchmarks = [bench({}), bench({ minAnnual: L(9), medianAnnual: L(12), maxAnnual: L(16) })];
    const r = salaryScenarios({
      profile: profile({ confirmed: false, targetCtc: L(14) }),
      benchmarks,
      offers: [{ company: 'Acme', fixedAnnual: L(10), variableAnnual: L(1), status: 'received' }, { company: 'Old', fixedAnnual: L(20), variableAnnual: 0, status: 'declined' }],
      readiness,
      salaryType: 'total_cash',
      today: TODAY,
    });
    expect(r.scenarios[0].annual).toBe(L(11));
    expect(r.scenarios[0].evidence.join(' ')).toMatch(/Acme/);
    expect(r.verified).toEqual([]);
    expect(r.assumptions.join(' ')).toMatch(/not yet confirmed/);
    expect(r.manualTarget?.position).toBe('within the upper half of the comparable range');
  });

  it('measures fixed-pay comparisons against fixed pay and never places a CTC target on them', () => {
    const benchmarks = [bench({ salaryType: 'fixed' }), bench({ salaryType: 'fixed', minAnnual: L(9), medianAnnual: L(12), maxAnnual: L(16) })];
    const r = salaryScenarios({ profile: profile({ fixedAnnual: L(5), targetCtc: L(14) }), benchmarks, offers: [], readiness, salaryType: 'fixed', today: TODAY });
    expect(r.current).toBe(L(5));
    expect(r.currentLabel).toBe('Current fixed pay');
    expect(r.manualTarget).toBeNull();
    expect(r.scenarios[1].annualDiff).toBe(r.scenarios[1].annual - L(5));
  });

  it('separates guaranteed first-year cash from conditional pay and equity', () => {
    const y = offerFirstYear({ fixedAnnual: L(12), variableAnnual: L(2), joiningBonus: L(1), joiningBonusClawback: 'Repay if you leave within 12 months', retentionBonus: L(1), retentionAfterMonths: 18, equityAnnualValue: L(3) });
    expect(y.guaranteed).toBe(L(13));
    expect(y.conditional).toBe(L(2));
    expect(y.equity).toBe(L(3));
    expect(y.quotedCtc).toBe(L(14));
    expect(y.notes.join(' ')).toMatch(/clawed back/);
    expect(y.notes.join(' ')).toMatch(/after the first year/);
    expect(offerFirstYear({ fixedAnnual: L(12), retentionBonus: L(1), retentionAfterMonths: 6 }).conditional).toBe(L(1));
  });
});

const RESUME = `Abhinav Example
Backend Developer with 3+ years of experience
SUMMARY
Node.js developer building APIs.
WORK EXPERIENCE
Backend Developer, Acme Corp — Jan 2022 – Present
Built REST APIs in Node.js, Express and TypeScript serving 50k users in production.
Reduced API latency by 40% by optimising MongoDB queries and adding indexes.
Implemented JWT auth and role-based access control; wrote unit tests with Jest.
Junior Developer, Beta Ltd — Jun 2021 – Dec 2021
Maintained PostgreSQL reports.
PROJECTS
Ride app: Socket.IO live tracking with Redis pub/sub and Docker compose.
SKILLS
AWS, Docker, Git
EDUCATION
B.Tech, 2021`;

describe('resume analysis', () => {
  it('separates employer evidence from projects and listed skills', () => {
    const a = analyzeResume(RESUME, TODAY);
    const ev = Object.fromEntries(a.skills.map((s) => [s.key, s.evidence]));
    expect(ev.nodejs).toBe('employer');
    expect(ev.mongodb).toBe('employer');
    expect(ev.testing).toBe('employer');
    expect(ev.rbac).toBe('employer');
    expect(ev.redis).toBe('project');
    expect(ev.socketio).toBe('project');
    expect(ev.docker).toBe('project');
    expect(ev.aws).toBe('listed');
    expect(a.missingCore.map((m) => m.key)).toContain('rabbitmq');
    expect(a.signals.performance.employer).toBe(true);
    expect(a.signals.production.employer).toBe(true);
    expect(a.experience.statedYears).toBe(3);
    expect(a.experience.rangeYears).toBeCloseTo(5.4, 1);
    expect(a.alignment.employer).toBeGreaterThanOrEqual(8);
    expect(a.priorities.map((p) => p.key)).toEqual(expect.arrayContaining(['rabbitmq', 'redis', 'aws']));
    expect(JSON.stringify(a)).not.toMatch(/ats|confidence score/i);
  });
});

describe('negotiation coach', () => {
  it('reads figures in LPA, ranges and rupees', () => {
    expect(figuresInLakhs('I expect 14-16 LPA')).toEqual(expect.arrayContaining([14, 16]));
    expect(figuresInLakhs('around ₹14,00,000 per year')).toEqual([14]);
    expect(figuresInLakhs('no numbers here')).toEqual([]);
  });

  it('flags an invented competing offer and a misstated CTC', () => {
    const lie = evaluateNegotiation('other_offers', 0, 'Yes, I have another offer of 16 LPA so you need to match it.', coach());
    expect(lie.honesty.join(' ')).toMatch(/no active offer is recorded/);
    const honest = evaluateNegotiation(
      'other_offers',
      0,
      "Thank you for asking. I'm in final rounds with a couple of companies, but I don't have an offer yet. This role is my priority because of the backend scope, and I expect to decide within two weeks.",
      coach(),
    );
    expect(honest.honesty).toEqual([]);
    expect(honest.scores.overall).toBeGreaterThan(lie.scores.overall);

    const ctc = evaluateNegotiation('current_ctc', 0, 'My current CTC is 8 LPA.', coach());
    expect(ctc.honesty.join(' ')).toMatch(/profile records ₹5.5 LPA/);
  });

  it('scores a value-based answer above a percentage or hardship argument', () => {
    const weak = evaluateNegotiation('increment_high', 0, 'Basically a 150% hike is normal these days and I need the money for my loan.', coach());
    const strong = evaluateNegotiation(
      'increment_high',
      0,
      "I understand the jump looks large. My expectation is based on this role's responsibilities, not my current pay. I've owned production Node.js services and reduced API latency in my current job, and market benchmarks for similar backend roles in Hyderabad sit around 11 LPA to 15 LPA. I'm happy to discuss the overall structure.",
      coach(),
    );
    expect(strong.scores.strategy).toBeGreaterThan(weak.scores.strategy);
    expect(strong.scores.professionalism).toBeGreaterThan(weak.scores.professionalism);
    expect(weak.improvements.join(' ')).toMatch(/negative|filler/i);
    expect(strong.suggested).toMatch(/₹11 LPA/);
    expect(strong.hindi.length).toBeGreaterThan(20);
  });

  it('flags skills and metrics the resume does not support', () => {
    const e = evaluateNegotiation('why_deserve', 0, 'I scaled Kafka pipelines to 90% faster throughput for this role.', coach({ resumeSkills: ['nodejs', 'mongodb'], resumeText: 'node mongodb 40%' }));
    expect(e.unsupported.join(' ')).toMatch(/Kafka/);
    expect(e.unsupported.join(' ')).toMatch(/90%/);
  });
});

// ---------- Integration ----------
async function profileFor(client: Client, over: Record<string, unknown> = {}) {
  const res = await client.put('/salary/profile', {
    currentTitle: 'Node.js Backend Developer',
    experienceYears: 3.5,
    currentCtc: L(5.5),
    fixedAnnual: L(5),
    variableAnnual: L(0.5),
    currentLocation: 'Hyderabad',
    preferredLocations: ['Bengaluru'],
    minAcceptable: L(10),
    targetCtc: L(14),
    noticePeriodDays: 60,
    confirmed: true,
    ...over,
  });
  expect(res.status).toBe(200);
  return res.json.profile;
}

const benchBody = (over: Record<string, unknown> = {}) => ({
  source: 'glassdoor',
  sourceUrl: 'https://www.glassdoor.co.in/Salaries/example',
  retrievedDate: todayIn('Asia/Kolkata'),
  salaryType: 'total_cash',
  role: 'Node.js Developer',
  location: 'Hyderabad',
  experienceMin: 3,
  experienceMax: 5,
  minAnnual: L(8),
  medianAnnual: L(11),
  maxAnnual: L(15),
  confidence: 'medium',
  ...over,
});

async function upload(client: Client, form: FormData) {
  const res = await app.request('http://localhost/api/salary/resume', { method: 'POST', headers: { Cookie: client.cookie, 'CF-Connecting-IP': client.ip }, body: form }, env);
  return { status: res.status, json: (await res.json()) as Record<string, unknown> };
}

describe('salary API', () => {
  it('requires authentication', async () => {
    const res = await app.request('http://localhost/api/salary/summary', {}, env);
    expect(res.status).toBe(401);
  });

  it('creates, confirms and validates the profile for its owner only', async () => {
    const { client } = await signup();
    const { client: other } = await signup();
    expect((await client.get('/salary/profile')).json.profile).toBeNull();

    const draft = await profileFor(client, { confirmed: false });
    expect(draft.confirmed).toBe(false);
    expect(draft.confirmedAt).toBeNull();
    const saved = await profileFor(client);
    expect(saved.confirmed).toBe(true);
    expect(saved.confirmedAt).toBeGreaterThan(0);
    expect(saved.currentCtc).toBe(L(5.5));
    expect(saved.preferredLocations).toEqual(['Bengaluru']);

    expect((await client.put('/salary/profile', { currentCtc: L(5), fixedAnnual: L(6) })).status).toBe(400);
    expect((await client.put('/salary/profile', { minAcceptable: L(12), targetCtc: L(10) })).status).toBe(400);
    expect((await client.put('/salary/profile', { currentCtc: -5 })).status).toBe(400);
    expect((await client.put('/salary/profile', { currentCtc: 'abc' })).status).toBe(400);

    expect((await other.get('/salary/profile')).json.profile).toBeNull();
    const activity = await env.DB.prepare(`SELECT summary FROM activities WHERE entity_type = 'salary_profile'`).all<{ summary: string }>();
    expect(activity.results.every((a) => !/\d/.test(a.summary))).toBe(true);
  });

  it('validates benchmark attribution and keeps benchmarks private', async () => {
    const { client } = await signup();
    const { client: other } = await signup();
    const noUrl = await client.post('/salary/benchmarks', benchBody({ sourceUrl: '' }));
    expect(noUrl.status).toBe(400);
    expect(noUrl.json.fields.sourceUrl).toBeTruthy();
    expect((await client.post('/salary/benchmarks', benchBody({ retrievedDate: addDays(todayIn('Asia/Kolkata'), 3) }))).status).toBe(400);
    expect((await client.post('/salary/benchmarks', benchBody({ minAnnual: L(20) }))).status).toBe(400);
    expect((await client.post('/salary/benchmarks', benchBody({ minAnnual: null, medianAnnual: null, maxAnnual: null }))).status).toBe(400);
    const recruiter = await client.post('/salary/benchmarks', benchBody({ source: 'recruiter', sourceUrl: '' }));
    expect(recruiter.status).toBe(201);

    const ok = await client.post('/salary/benchmarks', benchBody({ sampleSize: 42, periodLabel: 'Last 12 months', limitations: 'Self-reported' }));
    expect(ok.status).toBe(201);
    expect(ok.json).toMatchObject({ source: 'glassdoor', sampleSize: 42, freshness: 'fresh', salaryType: 'total_cash' });
    expect((await client.patch(`/salary/benchmarks/${ok.json.id}`, { maxAnnual: L(7) })).status).toBe(400);

    expect((await other.get(`/salary/benchmarks/${ok.json.id}`)).status).toBe(404);
    expect((await other.patch(`/salary/benchmarks/${ok.json.id}`, { notes: 'x' })).status).toBe(404);
    expect((await other.del(`/salary/benchmarks/${ok.json.id}`)).status).toBe(404);
    expect((await other.get('/salary/benchmarks')).json.total).toBe(0);
  });

  it('summarises market scenarios only once enough comparable data exists', async () => {
    const { client } = await signup();
    await profileFor(client);
    await client.post('/salary/benchmarks', benchBody());
    let s = (await client.get('/salary/summary')).json;
    expect(s.engine.status).toBe('insufficient');
    expect(s.engine.scenarios).toEqual([]);

    await client.post('/salary/benchmarks', benchBody({ source: 'ambitionbox', sourceUrl: 'https://www.ambitionbox.com/x', minAnnual: L(9), medianAnnual: L(12), maxAnnual: L(16) }));
    await client.post('/salary/benchmarks', benchBody({ salaryType: 'fixed', minAnnual: L(30), medianAnnual: L(40), maxAnnual: L(50) }));
    s = (await client.get('/salary/summary')).json;
    expect(s.engine.status).toBe('ok');
    expect(s.engine.market).toMatchObject({ count: 2 });
    expect(s.engine.scenarios.map((x: { annual: number }) => x.annual)).toEqual([L(8.5), L(11.5), L(15.5)]);
    expect(s.engine.excluded).toHaveLength(1);
    expect(s.readiness.items.find((i: { key: string }) => i.key === 'benchmarks').done).toBe(true);
    expect(s.latestBenchmarks[0]).toHaveProperty('freshness');

    const fixed = (await client.get('/salary/summary?type=fixed')).json;
    expect(fixed.engine.status).toBe('insufficient');
  });

  it('stores offers with year-one maths and rejects other users\' applications', async () => {
    const { client } = await signup();
    const { client: other } = await signup();
    const company = await other.post('/companies', { name: 'Elsewhere' });
    const app2 = await other.post('/applications', { companyId: company.json.id, role: 'Backend', status: 'applied' });
    expect((await client.post('/salary/offers', { company: 'X', role: 'Backend', fixedAnnual: L(10), applicationId: app2.json.id })).status).toBe(404);
    expect((await client.post('/salary/offers', { company: 'X', role: 'Backend', fixedAnnual: 0 })).status).toBe(400);

    const offer = await client.post('/salary/offers', { company: 'Acme', role: 'SDE-2', fixedAnnual: L(11), variableAnnual: L(3), joiningBonus: L(1), status: 'received', expiryDate: addDays(todayIn('Asia/Kolkata'), 2) });
    expect(offer.status).toBe(201);
    expect(offer.json.yearOne).toMatchObject({ guaranteed: L(12), conditional: L(3), quotedCtc: L(14) });
    expect(offer.json.flags.cons.join(' ')).toMatch(/variable/);
    expect(offer.json.flags.cons.join(' ')).toMatch(/Expires in 2 days/);
    expect((await client.get('/salary/summary')).json.offers).toMatchObject({ active: 1, total: 1 });
  });

  it('logs negotiations and schedules one follow-up task in My Schedule', async () => {
    const { client } = await signup();
    const date = addDays(todayIn('Asia/Kolkata'), 2);
    const n = await client.post('/salary/negotiations', { company: 'Acme', discussionDate: todayIn('Asia/Kolkata'), initialExpectation: L(14), firstOffer: L(11), nextFollowUp: date });
    expect(n.status).toBe(201);
    const task = await client.post(`/salary/negotiations/${n.json.id}/follow-up-task`);
    expect(task.status).toBe(201);
    expect((await client.post(`/salary/negotiations/${n.json.id}/follow-up-task`)).status).toBe(409);
    const items = (await client.get(`/schedule/items?from=${date}&to=${date}`)).json.items;
    expect(items.map((i: { title: string }) => i.title)).toContain('[Jobs] Follow up with Acme about the offer');
  });

  it('analyses pasted text and uploaded PDFs, stored privately', async () => {
    const { client } = await signup();
    const { client: other } = await signup();
    expect((await client.post('/salary/resume', { text: 'too short' })).status).toBe(400);

    const text = await client.post('/salary/resume', { text: RESUME, fileName: 'resume.txt' });
    expect(text.status).toBe(201);
    expect(text.json.analysis.alignment.coreTotal).toBe(14);

    const bad = new FormData();
    bad.append('file', new File(['hello'], 'resume.png', { type: 'image/png' }));
    bad.append('text', RESUME);
    expect((await upload(client, bad)).status).toBe(400);

    const form = new FormData();
    form.append('file', new File(['%PDF-1.4 test'], 'Resume Latest.pdf', { type: 'application/pdf' }));
    form.append('text', RESUME);
    const up = await upload(client, form);
    expect(up.status).toBe(201);

    const latest = (await client.get('/salary/resume')).json;
    expect(latest.resume.id).toBe(up.json.id);
    expect(latest.resume.fileName).toBe('Resume Latest.pdf');
    expect(latest.history).toHaveLength(2);
    const key = latest.resume.fileKey as string;
    expect(await d1Files(env.DB).head(key)).not.toBeNull();
    expect((await other.get(`/files/${key}`)).status).toBe(404);
    expect((await other.del(`/salary/resume/${up.json.id}`)).status).toBe(404);

    expect((await client.del(`/salary/resume/${up.json.id}`)).status).toBe(200);
    expect(await d1Files(env.DB).head(key)).toBeNull();
  });

  it('evaluates practice answers and feeds low scores into Weak Points', async () => {
    const { client, user } = await signup();
    await profileFor(client);
    const scenarios = (await client.get('/salary/scenarios')).json;
    expect(scenarios.items).toHaveLength(10);
    expect(scenarios.items.find((s: { key: string }) => s.key === 'increment_high').questions[0]).toBe('Your current salary is ₹5.5 LPA. Why are you expecting ₹14 LPA? That\'s a 154.55% hike.');

    const tracked = await client.post('/salary/practice', { scenario: 'other_offers', turn: 0, answer: 'Yes I have another offer of 16 LPA.' });
    expect(tracked.status).toBe(201);
    expect(tracked.json.honesty.length).toBeGreaterThan(0);
    expect(tracked.json.assessmentId).toBeTruthy();
    const attempt = await env.DB.prepare(`SELECT kind, concept, score FROM assessment_attempts WHERE id = ? AND user_id = ?`).bind(tracked.json.assessmentId, user.id).first<{ kind: string; concept: string; score: number }>();
    expect(attempt).toMatchObject({ kind: 'communication', concept: 'Salary negotiation: Do you have other offers?', score: tracked.json.scores.overall });
    const weak = await env.DB.prepare(`SELECT title FROM weak_points WHERE id = ?`).bind(tracked.json.weakPointId).first<{ title: string }>();
    expect(weak?.title).toBe('Salary negotiation: Do you have other offers?');

    const untracked = await client.post('/salary/practice', { scenario: 'final_offer', turn: 1, answer: 'Thanks. Could you send the written offer? I will confirm by tomorrow.', track: false });
    expect(untracked.json.assessmentId).toBeNull();
    expect((await client.post('/salary/practice', { scenario: 'nope', turn: 0, answer: 'x' })).status).toBe(400);
    expect((await client.post('/salary/practice', { scenario: 'final_offer', turn: 2, answer: 'x' })).status).toBe(400);

    const history = (await client.get('/salary/practice')).json;
    expect(history.items).toHaveLength(2);
    expect(history.items[0].feedback.suggested).toBeTruthy();
  });

  it('plans a skill roadmap linked to a goal, weak point and My Schedule', async () => {
    const { client, user } = await signup();
    await client.post('/salary/resume', { text: RESUME });
    const start = todayIn('Asia/Kolkata');
    const before = (await client.get('/salary/roadmap')).json;
    const pg = before.items.find((i: { key: string }) => i.key === 'postgresql');
    expect(pg.status).toBe('needs_assessment');
    expect(before.items.find((i: { key: string }) => i.key === 'rabbitmq').status).toBe('gap');

    expect((await client.post('/salary/roadmap/plan', { skill: 'postgresql', startDate: addDays(start, -1), createGoal: true })).status).toBe(400);
    const plan = await client.post('/salary/roadmap/plan', { skill: 'postgresql', startDate: start, createGoal: true });
    expect(plan.status).toBe(201);
    expect(plan.json.goalCreated).toBe(true);
    expect(plan.json.tasks).toHaveLength(4);
    expect((await client.post('/salary/roadmap/plan', { skill: 'postgresql', startDate: start, createGoal: true })).status).toBe(409);

    const second = await client.post('/salary/roadmap/plan', { skill: 'redis', startDate: start, createGoal: true });
    expect(second.json.targetId).toBe(plan.json.targetId);
    expect(second.json.goalCreated).toBe(false);

    const linked = await env.DB.prepare(`SELECT COUNT(*) AS n FROM tasks WHERE user_id = ? AND target_id = ?`).bind(user.id, plan.json.targetId).first<{ n: number }>();
    expect(linked?.n).toBe(8);
    const links = await env.DB.prepare(`SELECT COUNT(*) AS n FROM weak_point_links WHERE weak_point_id = ? AND link_type = 'task'`).bind(plan.json.weakPointId).first<{ n: number }>();
    expect(links?.n).toBe(4);
    const wp = await env.DB.prepare(`SELECT title, target_id AS targetId FROM weak_points WHERE id = ?`).bind(plan.json.weakPointId).first<{ title: string; targetId: string }>();
    expect(wp).toEqual({ title: 'PostgreSQL transactions and concurrency', targetId: plan.json.targetId });

    const schedule = (await client.get(`/schedule/items?from=${start}&to=${addDays(start, 7)}`)).json.items as { title: string; kind: string }[];
    const titles = schedule.map((i) => i.title);
    expect(titles).toContain('[Study] PostgreSQL: Practice transaction isolation levels and row locking (SELECT … FOR UPDATE)');
    expect(schedule.find((i) => i.title.startsWith('[Mock] PostgreSQL'))?.kind).toBe('interview');

    const after = (await client.get('/salary/roadmap')).json;
    expect(after.items.find((i: { key: string }) => i.key === 'postgresql').tasks).toHaveLength(4);
  });
});
