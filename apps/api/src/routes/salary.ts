import { d1Files } from '../lib/fileStore';
import { Hono } from 'hono';
import { and, eq, inArray } from 'drizzle-orm';
import {
  analyzeResume,
  benchmarkFreshness,
  benchmarkSchema,
  benchmarkUpdateSchema,
  evaluateNegotiation,
  jobPostSchema,
  jobPostUpdateSchema,
  NEGOTIATION_SCENARIOS,
  negotiationSchema,
  negotiationUpdateSchema,
  offerFirstYear,
  offerFlags,
  offerSchema,
  offerUpdateSchema,
  practiceSchema,
  resumeTextSchema,
  roadmapPlanSchema,
  salaryProfileSchema,
  SALARY_TYPES,
  parseMarketRoles,
  compareAttempts,
  type LanguageFeedback,
  SKILL_CATALOG,
  WEB_SALARY_SOURCES,
  type SalarySource,
  type SalaryType,
} from '@progressstack/shared';
import {
  applications,
  companies,
  salaryBenchmarks,
  salaryJobPosts,
  salaryNegotiations,
  salaryOffers,
  salaryPracticeAttempts,
  salaryProfiles,
  salaryResumes,
  targets,
  tasks,
  weakPointLinks,
  weakPoints,
} from '../db/schema';
import type { AppEnv } from '../env';
import { logActivity } from '../lib/activity';
import { getOwned, registerCrud, type Ctx, type Row } from '../lib/crud';
import { addDays, todayIn } from '../lib/dates';
import { badRequest, conflict, fieldError, newId, now, validate } from '../lib/http';
import { conceptKeyOf, recordAssessment } from '../lib/learningLoop';
import {
  assessedSkill,
  jobDemand,
  latestResume,
  loadProfile,
  loadSalaryContext,
  planFor,
  ROADMAP_GOAL_TITLE,
  SALARY_TYPE_DEFAULT,
} from '../lib/salary';

export const salaryRoutes = new Hono<AppEnv>();

const today = (c: Ctx) => todayIn(c.get('tz') || 'Asia/Kolkata');
const salaryTypeOf = (v: string | undefined): SalaryType => ((SALARY_TYPES as readonly string[]).includes(v ?? '') ? (v as SalaryType) : SALARY_TYPE_DEFAULT);

// ---------- Profile ----------
salaryRoutes.get('/profile', async (c) => {
  const userId = c.get('userId');
  const profile = await loadProfile(c.env.DB, userId);
  const user = await c.env.DB.prepare(`SELECT current_role AS currentRole, location, experience FROM users WHERE id = ?`)
    .bind(userId)
    .first<{ currentRole: string | null; location: string | null; experience: string | null }>();
  // Account fields the user entered elsewhere; offered as unconfirmed suggestions, never saved automatically.
  return c.json({
    profile,
    suggestions: {
      currentTitle: user?.currentRole || null,
      currentLocation: user?.location || null,
      experience: user?.experience || null,
    },
  });
});

salaryRoutes.put('/profile', validate('json', salaryProfileSchema), async (c) => {
  const userId = c.get('userId');
  const input = c.req.valid('json');
  const existing = await loadProfile(c.env.DB, userId);
  const ts = now();
  const { confirmed, ...fields } = input;
  const values = {
    ...fields,
    preferredLocations: fields.preferredLocations ?? existing?.preferredLocations ?? [],
    preferredRoles: fields.preferredRoles ?? existing?.preferredRoles ?? [],
    confirmed: Boolean(confirmed),
    confirmedAt: confirmed ? (existing?.confirmed ? existing.confirmedAt : ts) : null,
    updatedAt: ts,
  };
  await c
    .get('db')
    .insert(salaryProfiles)
    .values({ userId, ...values })
    .onConflictDoUpdate({ target: salaryProfiles.userId, set: values });
  await logActivity(c.get('db'), userId, existing ? 'updated' : 'created', confirmed ? 'Confirmed salary profile' : 'Updated salary profile', 'salary_profile', userId);
  return c.json({ profile: await loadProfile(c.env.DB, userId) });
});

// ---------- Summary ----------
salaryRoutes.get('/summary', async (c) => {
  const userId = c.get('userId');
  const day = today(c);
  const ctx = await loadSalaryContext(c, day, salaryTypeOf(c.req.query('type')), parseMarketRoles(c.req.query('roles')));
  const [negotiations, practice, demand] = await Promise.all([
    c.env.DB.prepare(
      `SELECT id, company, discussion_date AS discussionDate, initial_expectation AS initialExpectation, first_offer AS firstOffer,
              counter_offer AS counterOffer, final_offer AS finalOffer, next_follow_up AS nextFollowUp, outcome
       FROM salary_negotiations WHERE user_id = ? ORDER BY discussion_date DESC, created_at DESC LIMIT 5`,
    )
      .bind(userId)
      .all(),
    c.env.DB.prepare(`SELECT scenario, MAX(overall) AS best, COUNT(*) AS n FROM salary_practice_attempts WHERE user_id = ? GROUP BY scenario`)
      .bind(userId)
      .all<{ scenario: string; best: number; n: number }>(),
    jobDemand(c.env.DB, userId),
  ]);
  const p = ctx.profile;
  const strongScenarios = practice.results.filter((r) => r.best >= 70).length;
  const items = [
    { key: 'profile', label: 'Salary profile confirmed', done: Boolean(p?.confirmed), detail: p ? (p.confirmed ? 'Confirmed by you' : 'Saved but not confirmed') : 'Not started' },
    { key: 'target', label: 'Minimum and target salary set', done: Boolean(p?.minAcceptable && p?.targetCtc), detail: p?.targetCtc ? 'Target set' : 'Add your target' },
    {
      key: 'benchmarks',
      label: 'At least 2 comparable benchmarks from the last 12 months',
      done: ctx.engine.used.length >= 2,
      detail: `${ctx.engine.used.length} comparable`,
    },
    { key: 'resume', label: 'Resume analysed', done: Boolean(ctx.resume), detail: ctx.resume ? 'Latest resume analysed' : 'Upload your resume' },
    {
      key: 'practice',
      label: 'Practised 5 HR scenarios with a best score of 70+',
      done: strongScenarios >= 5,
      detail: `${strongScenarios} of 10 scenarios at 70+`,
    },
    { key: 'notice', label: 'Notice period recorded', done: p?.noticePeriodDays != null, detail: p?.noticePeriodDays != null ? `${p.noticePeriodDays} days` : 'Not recorded' },
  ];
  const activeOffers = ctx.offers.filter((o) => ['verbal', 'received', 'negotiating'].includes(o.status));
  return c.json({
    today: day,
    profile: p,
    engine: ctx.engine,
    offers: { active: activeOffers.length, total: ctx.offers.length },
    readiness: { done: items.filter((i) => i.done).length, total: items.length, items },
    latestBenchmarks: ctx.benchmarks.slice(0, 5).map((b) => ({ ...b, freshness: benchmarkFreshness(b.retrievedDate, day) })),
    benchmarkCount: ctx.benchmarks.length,
    negotiations: negotiations.results,
    demand,
    resume: ctx.resume ? { id: ctx.resume.id, fileName: ctx.resume.fileName, createdAt: ctx.resume.createdAt, alignment: ctx.resume.analysis.alignment } : null,
    practice: { scenariosPracticed: practice.results.length, attempts: practice.results.reduce((s, r) => s + r.n, 0), strongScenarios },
  });
});

// ---------- Resume ----------
const MAX_PDF = 10 * 1024 * 1024;
const safeName = (name: string) => name.replace(/[^\w.\-]+/g, '_').slice(-120);

salaryRoutes.get('/resume', async (c) => {
  const userId = c.get('userId');
  const resume = await latestResume(c.env.DB, userId);
  const history = await c.env.DB.prepare(
    `SELECT id, file_name AS fileName, file_size AS fileSize, created_at AS createdAt FROM salary_resumes WHERE user_id = ? ORDER BY created_at DESC LIMIT 10`,
  )
    .bind(userId)
    .all();
  if (!resume) return c.json({ resume: null, history: history.results });
  const since = Date.now() - 180 * 86_400_000;
  const attempts = await c.env.DB.prepare(
    `SELECT kind, concept, question, score, created_at AS createdAt FROM assessment_attempts WHERE user_id = ? AND created_at >= ? LIMIT 1000`,
  )
    .bind(userId, since)
    .all<{ kind: string; concept: string; question: string; score: number; createdAt: number }>();
  const skills = resume.analysis.skills.map((s) => ({ ...s, assessed: assessedSkill(attempts.results, s.key) }));
  const needsAssessment = skills.filter((s) => !s.assessed || s.assessed.attempts < 2 || s.assessed.avg < 70).map((s) => ({ key: s.key, label: s.label, assessed: s.assessed }));
  return c.json({
    resume: {
      id: resume.id,
      fileName: resume.fileName,
      fileSize: resume.fileSize,
      fileKey: resume.fileKey,
      createdAt: resume.createdAt,
      analysis: { ...resume.analysis, skills },
      needsAssessment,
    },
    history: history.results,
  });
});

/** Text is extracted in the browser (pdf.js) so the Worker never parses PDFs; the PDF itself is kept in R2. */
salaryRoutes.post('/resume', async (c) => {
  const userId = c.get('userId');
  const type = c.req.header('content-type') ?? '';
  let text: unknown;
  let fileName: unknown = null;
  let file: File | null = null;
  if (type.includes('multipart/form-data')) {
    const form = await c.req.parseBody();
    text = form.text;
    fileName = form.fileName;
    if (form.file instanceof File) {
      file = form.file;
      if (file.type !== 'application/pdf') throw fieldError('file', 'Upload a PDF resume');
      if (file.size > MAX_PDF) throw fieldError('file', 'File is larger than 10 MB');
      const magic = new TextDecoder().decode(await file.slice(0, 5).arrayBuffer());
      if (magic !== '%PDF-') throw fieldError('file', 'This file is not a valid PDF');
      fileName = file.name;
    }
  } else {
    const body = (await c.req.json().catch(() => null)) as { text?: unknown; fileName?: unknown } | null;
    text = body?.text;
    fileName = body?.fileName ?? null;
  }
  const parsed = resumeTextSchema.safeParse({ text, fileName: typeof fileName === 'string' ? fileName : null });
  if (!parsed.success) {
    const flat = parsed.error.flatten();
    return c.json({ error: flat.fieldErrors.text?.[0] ?? 'Validation failed', fields: flat.fieldErrors, formErrors: flat.formErrors }, 400);
  }
  const id = newId();
  let fileKey: string | null = null;
  if (file) {
    fileKey = `${userId}/salary/${id}-${safeName(file.name)}`;
    await d1Files(c.env.DB).put(fileKey, file.stream(), { httpMetadata: { contentType: file.type }, customMetadata: { fileName: file.name } });
  }
  const analysis = analyzeResume(parsed.data.text, today(c));
  await c
    .get('db')
    .insert(salaryResumes)
    .values({ id, userId, fileKey, fileName: parsed.data.fileName ?? null, fileSize: file?.size ?? null, text: parsed.data.text, analysis, createdAt: now() });
  await logActivity(c.get('db'), userId, 'created', 'Analysed resume for Salary Intelligence', 'salary_resume', id);
  return c.json({ id, analysis }, 201);
});

salaryRoutes.delete('/resume/:id', async (c) => {
  const row = await getOwned(c, salaryResumes, c.req.param('id'), 'resume');
  if (row.fileKey) await d1Files(c.env.DB).delete(row.fileKey);
  await c.get('db').delete(salaryResumes).where(and(eq(salaryResumes.id, row.id), eq(salaryResumes.userId, c.get('userId'))));
  return c.json({ ok: true });
});

// ---------- Negotiation practice ----------
salaryRoutes.get('/scenarios', async (c) => {
  const ctx = await loadSalaryContext(c, today(c));
  return c.json({
    items: NEGOTIATION_SCENARIOS.map((s) => ({ key: s.key, title: s.title, summary: s.summary, questions: s.turns.map((t) => t(ctx.coach)), why: s.why, hindi: s.hindi })),
    context: {
      hasProfile: Boolean(ctx.profile),
      confirmed: Boolean(ctx.profile?.confirmed),
      hasResume: Boolean(ctx.resume),
      activeOffers: ctx.coach.activeOffers,
      benchmarkCount: ctx.coach.benchmarkCount,
    },
  });
});

salaryRoutes.post('/practice', validate('json', practiceSchema), async (c) => {
  const userId = c.get('userId');
  const input = c.req.valid('json');
  const ctx = await loadSalaryContext(c, today(c));
  const evaluation = evaluateNegotiation(input.scenario, input.turn, input.answer, ctx.coach);
  const prev = await c.env.DB.prepare(
    `SELECT overall, feedback, created_at AS createdAt FROM salary_practice_attempts
     WHERE user_id = ? AND scenario = ? AND turn = ? ORDER BY created_at DESC LIMIT 1`,
  )
    .bind(userId, input.scenario, input.turn)
    .first<{ overall: number; feedback: string; createdAt: number }>();
  const comparison = prev
    ? compareAttempts(
        { createdAt: prev.createdAt, overall: prev.overall, language: (JSON.parse(prev.feedback) as { language?: LanguageFeedback }).language ?? null },
        { overall: evaluation.scores.overall, language: evaluation.language },
      )
    : null;
  const id = newId();
  let assessmentId: string | null = null;
  let weakPointId: string | null = null;
  if (input.track) {
    const def = NEGOTIATION_SCENARIOS.find((s) => s.key === input.scenario)!;
    const result = await recordAssessment(c, {
      kind: 'communication',
      question: evaluation.question,
      concept: `Salary negotiation: ${def.title}`,
      category: 'communication',
      score: evaluation.scores.overall,
      myAnswer: input.answer,
      expectedAnswer: evaluation.suggested,
      dedupeKey: `salary-practice:${id}`,
    });
    assessmentId = result.id;
    weakPointId = result.weakPointId || null;
  }
  const { scores, ...feedback } = evaluation;
  await c.get('db').insert(salaryPracticeAttempts).values({
    id,
    userId,
    scenario: input.scenario,
    turn: input.turn,
    question: evaluation.question,
    answer: input.answer,
    ...scores,
    feedback,
    assessmentId,
    createdAt: now(),
  });
  return c.json({ id, ...evaluation, comparison, assessmentId, weakPointId }, 201);
});

salaryRoutes.get('/practice', async (c) => {
  const userId = c.get('userId');
  const scenario = c.req.query('scenario');
  const rows = await c.env.DB.prepare(
    `SELECT id, scenario, turn, question, answer, clarity, professionalism, strategy, overall, feedback, assessment_id AS assessmentId, created_at AS createdAt
     FROM salary_practice_attempts WHERE user_id = ? ${scenario ? 'AND scenario = ?' : ''} ORDER BY created_at DESC LIMIT 50`,
  )
    .bind(...(scenario ? [userId, scenario] : [userId]))
    .all<Record<string, unknown>>();
  const stats = await c.env.DB.prepare(
    `SELECT scenario, COUNT(*) AS attempts, MAX(overall) AS best, AVG(overall) AS avg, MAX(created_at) AS lastAt FROM salary_practice_attempts WHERE user_id = ? GROUP BY scenario`,
  )
    .bind(userId)
    .all();
  return c.json({
    items: rows.results.map((r) => ({ ...r, feedback: JSON.parse(String(r.feedback)) })),
    stats: stats.results,
  });
});

// ---------- Roadmap ----------
salaryRoutes.get('/roadmap', async (c) => {
  const userId = c.get('userId');
  const db = c.env.DB;
  const [resume, demand, attemptsRes, points, goals, planTasks] = await Promise.all([
    latestResume(db, userId),
    jobDemand(db, userId),
    db.prepare(`SELECT kind, concept, question, score, created_at AS createdAt FROM assessment_attempts WHERE user_id = ? AND created_at >= ? LIMIT 1000`)
      .bind(userId, Date.now() - 180 * 86_400_000)
      .all<{ kind: string; concept: string; question: string; score: number; createdAt: number }>(),
    db.prepare(`SELECT id, title, concept_key AS conceptKey, status, progress FROM weak_points WHERE user_id = ?`)
      .bind(userId)
      .all<{ id: string; title: string; conceptKey: string | null; status: string; progress: number }>(),
    db.prepare(`SELECT id, title, status FROM targets WHERE user_id = ? AND status != 'completed' ORDER BY created_at DESC LIMIT 100`).bind(userId).all(),
    db.prepare(`SELECT id, title, due_date AS dueDate, status, target_id AS targetId FROM tasks WHERE user_id = ? AND title LIKE '[%] %: %' ORDER BY due_date`)
      .bind(userId)
      .all<{ id: string; title: string; dueDate: string | null; status: string; targetId: string | null }>(),
  ]);
  const demandMap = new Map(demand.skills.map((s) => [s.key, s]));
  const evidence = new Map(resume?.analysis.skills.map((s) => [s.key, s.evidence]) ?? []);
  const keys = SKILL_CATALOG.filter((s) => s.core || (demandMap.get(s.key)?.pct ?? 0) >= 20);
  const items = keys.map((def) => {
    const plan = planFor(def.key);
    const ev = resume ? evidence.get(def.key) ?? 'missing' : null;
    const assessed = assessedSkill(attemptsRes.results, def.key);
    const point = points.results.find((p) => p.conceptKey === conceptKeyOf(plan.concept) || def.re.test(p.title)) ?? null;
    const tasksFor = planTasks.results.filter((t) => t.title.includes(`] ${def.label}: `));
    let reason: string;
    let status: 'strong' | 'needs_assessment' | 'gap';
    if (ev === null) {
      reason = 'Analyse your resume to check evidence for this skill';
      status = assessed && assessed.avg >= 70 && assessed.attempts >= 2 ? 'needs_assessment' : 'gap';
    } else if (ev === 'missing') {
      reason = 'Not found on your resume';
      status = 'gap';
    } else if (ev !== 'employer') {
      reason = ev === 'project' ? 'Only shown in projects, not employer work' : 'Listed without a described use';
      status = 'gap';
    } else if (!assessed || assessed.attempts < 2) {
      reason = 'On your resume but not yet assessed in ProgressStack';
      status = 'needs_assessment';
    } else if (assessed.avg < 70) {
      reason = `Assessments average ${assessed.avg}% over ${assessed.attempts} attempts`;
      status = 'gap';
    } else {
      reason = `Employer evidence and assessments average ${assessed.avg}%`;
      status = 'strong';
    }
    if (point && point.status !== 'resolved' && status === 'strong') status = 'needs_assessment';
    return {
      key: def.key,
      label: def.label,
      core: def.core,
      demand: demandMap.get(def.key) ?? null,
      evidence: ev,
      assessed,
      weakPoint: point,
      tasks: tasksFor,
      status,
      reason,
      plan,
    };
  });
  const order = { gap: 0, needs_assessment: 1, strong: 2 };
  items.sort((a, b) => order[a.status] - order[b.status] || (b.demand?.pct ?? (b.core ? 1 : 0)) - (a.demand?.pct ?? (a.core ? 1 : 0)));
  return c.json({
    postsCount: demand.posts,
    demandSource: demand.posts ? 'job_posts' : 'core',
    hasResume: Boolean(resume),
    items,
    goals: goals.results,
    defaultGoalTitle: ROADMAP_GOAL_TITLE,
  });
});

salaryRoutes.post('/roadmap/plan', validate('json', roadmapPlanSchema), async (c) => {
  const userId = c.get('userId');
  const db = c.get('db');
  const input = c.req.valid('json');
  const def = SKILL_CATALOG.find((s) => s.key === input.skill);
  if (!def) throw fieldError('skill', 'Unknown skill');
  if (input.startDate < today(c)) throw fieldError('startDate', 'Start date cannot be in the past');
  const pending = await c.env.DB.prepare(`SELECT COUNT(*) AS n FROM tasks WHERE user_id = ? AND status = 'pending' AND title LIKE ?`)
    .bind(userId, `[%] ${def.label}: %`)
    .first<{ n: number }>();
  if ((pending?.n ?? 0) > 0) throw conflict(`${def.label} already has pending roadmap tasks`);

  const plan = planFor(def.key);
  const ts = now();
  let targetId = input.targetId ?? null;
  let goalCreated = false;
  if (targetId) await getOwned(c, targets, targetId, 'goal');
  else {
    const existing = await c.env.DB.prepare(`SELECT id FROM targets WHERE user_id = ? AND title = ? AND status != 'completed' LIMIT 1`)
      .bind(userId, ROADMAP_GOAL_TITLE)
      .first<{ id: string }>();
    if (existing) targetId = existing.id;
    else {
      targetId = newId();
      goalCreated = true;
      await db.insert(targets).values({
        id: targetId,
        userId,
        title: ROADMAP_GOAL_TITLE,
        description: 'Close the skill gaps that higher-paying backend roles ask for. Completing a skill does not guarantee a salary increase.',
        category: 'job_search',
        type: 'count',
        targetValue: 4,
        currentValue: 0,
        startDate: input.startDate,
        targetDate: addDays(input.startDate, 56),
        priority: 'high',
        status: 'in_progress',
        autoTrack: false,
        createdAt: ts,
        updatedAt: ts,
      });
    }
  }

  const key = conceptKeyOf(plan.concept);
  const [found] = await db
    .select()
    .from(weakPoints)
    .where(and(eq(weakPoints.userId, userId), eq(weakPoints.conceptKey, key)))
    .limit(1);
  const weakPointId = found?.id ?? newId();
  if (found) {
    if (!found.targetId) await db.update(weakPoints).set({ targetId, updatedAt: ts }).where(eq(weakPoints.id, found.id));
  } else {
    await db.insert(weakPoints).values({
      id: weakPointId,
      userId,
      title: plan.concept,
      conceptKey: key,
      category: plan.category,
      description: `Skill gap identified in Salary Intelligence for ${def.label}.`,
      actionPlan: `${plan.study} → ${plan.mock} → ${plan.revision} → ${plan.reassess}`,
      priority: 'high',
      status: 'not_started',
      progress: 0,
      identifiedSourceType: 'self',
      identifiedSourceText: 'Salary Intelligence roadmap',
      targetId,
      createdAt: ts,
      updatedAt: ts,
    });
  }

  const steps = [
    { title: `[Study] ${def.label}: ${plan.study}`, category: 'study', offset: 0, duration: 60 },
    { title: `[Mock] ${def.label}: ${plan.mock}`, category: 'interview', offset: 2, duration: 30 },
    { title: `[Review] ${def.label}: ${plan.revision}`, category: 'revision', offset: 4, duration: 30 },
    { title: `[Mock] ${def.label}: reassessment — ${plan.reassess}`, category: 'interview', offset: 7, duration: 45 },
  ];
  const created = steps.map((s) => ({
    id: newId(),
    userId,
    title: s.title.slice(0, 200),
    category: s.category,
    priority: 'high',
    dueDate: addDays(input.startDate, s.offset),
    durationMin: s.duration,
    status: 'pending' as const,
    done: false,
    targetId,
    createdAt: ts,
  }));
  await db.insert(tasks).values(created);
  await db.insert(weakPointLinks).values(created.map((t) => ({ id: newId(), userId, weakPointId, linkType: 'task' as const, entityId: t.id, label: t.title, createdAt: ts })));
  await logActivity(db, userId, 'created', `Planned ${def.label} skill roadmap`, 'target', targetId!);
  return c.json({ targetId, goalCreated, weakPointId, tasks: created.map((t) => ({ id: t.id, title: t.title, dueDate: t.dueDate })) }, 201);
});

// ---------- Benchmarks ----------
function checkBenchmark(merged: Record<string, unknown>, day: string) {
  const source = merged.source as SalarySource;
  if (WEB_SALARY_SOURCES.includes(source) && !merged.sourceUrl) throw fieldError('sourceUrl', 'Add the page URL so this benchmark stays traceable');
  if (typeof merged.retrievedDate === 'string' && merged.retrievedDate > day) throw fieldError('retrievedDate', 'Retrieved date cannot be in the future');
  const nums = ['minAnnual', 'medianAnnual', 'maxAnnual'].map((k) => merged[k]).filter((n) => typeof n === 'number') as number[];
  if (!nums.length) throw fieldError('medianAnnual', 'Enter at least one of minimum, median or maximum');
  const { minAnnual: lo, medianAnnual: mid, maxAnnual: hi } = merged as { minAnnual?: number | null; medianAnnual?: number | null; maxAnnual?: number | null };
  if (lo != null && hi != null && lo > hi) throw fieldError('maxAnnual', 'Maximum must be at least the minimum');
  if (mid != null && ((lo != null && mid < lo) || (hi != null && mid > hi))) throw fieldError('medianAnnual', 'Median must sit between the minimum and maximum');
}

const benchmarkRouter = new Hono<AppEnv>();
registerCrud(benchmarkRouter, {
  table: salaryBenchmarks,
  entityType: 'salary_benchmark',
  noun: 'benchmark',
  createSchema: benchmarkSchema,
  updateSchema: benchmarkUpdateSchema,
  filters: { source: salaryBenchmarks.source, salaryType: salaryBenchmarks.salaryType },
  dateColumn: salaryBenchmarks.retrievedDate,
  sorts: { retrieved: salaryBenchmarks.retrievedDate, created: salaryBenchmarks.createdAt },
  defaultSort: 'retrieved',
  hasUpdatedAt: true,
  titleOf: (r) => `${r.role} · ${r.location}`,
  createdSummary: (r) => `Added salary benchmark for ${r.role}`,
  async prepare(c, data, existing) {
    checkBenchmark({ ...(existing ?? {}), ...data }, today(c));
    return data;
  },
  async enrich(c, rows) {
    const day = today(c);
    return rows.map((r) => ({ ...r, freshness: benchmarkFreshness(String(r.retrievedDate), day) }));
  },
});

// ---------- Offers ----------
async function appInfo(c: Ctx, ids: string[]) {
  const wanted = [...new Set(ids.filter(Boolean))];
  if (!wanted.length) return new Map<string, { status: string; role: string; company: string }>();
  const rows = await c
    .get('db')
    .select({ id: applications.id, status: applications.status, role: applications.role, company: companies.name })
    .from(applications)
    .innerJoin(companies, eq(companies.id, applications.companyId))
    .where(and(eq(applications.userId, c.get('userId')), inArray(applications.id, wanted)));
  return new Map(rows.map((r) => [r.id, r]));
}

const offerRouter = new Hono<AppEnv>();
registerCrud(offerRouter, {
  table: salaryOffers,
  entityType: 'salary_offer',
  noun: 'offer',
  createSchema: offerSchema,
  updateSchema: offerUpdateSchema,
  filters: { status: salaryOffers.status },
  sorts: { created: salaryOffers.createdAt, expiry: salaryOffers.expiryDate, company: salaryOffers.company },
  defaultSort: 'created',
  hasUpdatedAt: true,
  titleOf: (r) => `${r.company} — ${r.role}`,
  createdSummary: (r) => `Added offer from ${r.company}`,
  async prepare(c, data) {
    const d = data as Row;
    if (d.applicationId) await getOwned(c, applications, d.applicationId, 'application');
    return data;
  },
  async enrich(c, rows) {
    const day = today(c);
    const apps = await appInfo(c, rows.map((r) => r.applicationId));
    return rows.map((r) => ({
      ...r,
      yearOne: offerFirstYear(r as never),
      flags: offerFlags(r as never, day),
      application: r.applicationId ? apps.get(r.applicationId) ?? null : null,
    }));
  },
});

// ---------- Negotiation history ----------
const negotiationRouter = new Hono<AppEnv>();

negotiationRouter.post('/:id/follow-up-task', async (c) => {
  const row = await getOwned(c, salaryNegotiations, c.req.param('id'), 'negotiation');
  if (!row.nextFollowUp) throw badRequest('Set a next follow-up date first');
  if (row.followUpTaskId) {
    const t = await c.env.DB.prepare(`SELECT status FROM tasks WHERE id = ? AND user_id = ?`).bind(row.followUpTaskId, c.get('userId')).first<{ status: string }>();
    if (t?.status === 'pending') throw conflict('A follow-up task is already scheduled');
  }
  const id = newId();
  await c.get('db').insert(tasks).values({
    id,
    userId: c.get('userId'),
    title: `[Jobs] Follow up with ${row.company} about the offer`.slice(0, 200),
    category: 'application',
    priority: 'high',
    dueDate: row.nextFollowUp,
    durationMin: 15,
    status: 'pending',
    done: false,
    createdAt: now(),
  });
  await c.get('db').update(salaryNegotiations).set({ followUpTaskId: id, updatedAt: now() }).where(eq(salaryNegotiations.id, row.id));
  return c.json({ taskId: id, dueDate: row.nextFollowUp }, 201);
});

registerCrud(negotiationRouter, {
  table: salaryNegotiations,
  entityType: 'salary_negotiation',
  noun: 'negotiation',
  createSchema: negotiationSchema,
  updateSchema: negotiationUpdateSchema,
  filters: { outcome: salaryNegotiations.outcome },
  dateColumn: salaryNegotiations.discussionDate,
  sorts: { date: salaryNegotiations.discussionDate, created: salaryNegotiations.createdAt },
  defaultSort: 'date',
  hasUpdatedAt: true,
  titleOf: (r) => r.company,
  createdSummary: (r) => `Logged a salary discussion with ${r.company}`,
  async prepare(c, data) {
    const d = data as Row;
    if (d.applicationId) await getOwned(c, applications, d.applicationId, 'application');
    if (d.offerId) await getOwned(c, salaryOffers, d.offerId, 'offer');
    return data;
  },
  async enrich(c, rows) {
    const apps = await appInfo(c, rows.map((r) => r.applicationId));
    return rows.map((r) => ({ ...r, application: r.applicationId ? apps.get(r.applicationId) ?? null : null }));
  },
});

// ---------- Job descriptions (skill demand) ----------
const jobPostRouter = new Hono<AppEnv>();
registerCrud(jobPostRouter, {
  table: salaryJobPosts,
  entityType: 'salary_job_post',
  noun: 'job description',
  createSchema: jobPostSchema,
  updateSchema: jobPostUpdateSchema,
  dateColumn: salaryJobPosts.retrievedDate,
  sorts: { retrieved: salaryJobPosts.retrievedDate, created: salaryJobPosts.createdAt },
  defaultSort: 'retrieved',
  titleOf: (r) => `${r.role}${r.company ? ` · ${r.company}` : ''}`,
  async prepare(c, data, existing) {
    const d = { ...(existing ?? {}), ...(data as Row) };
    if ((data as Row).applicationId) await getOwned(c, applications, (data as Row).applicationId, 'application');
    if (typeof d.retrievedDate === 'string' && d.retrievedDate > today(c)) throw fieldError('retrievedDate', 'Date cannot be in the future');
    if (d.salaryMin != null && d.salaryMax != null && d.salaryMin > d.salaryMax) throw fieldError('salaryMax', 'Maximum must be at least the minimum');
    return data;
  },
  async enrich(_c, rows) {
    return rows.map((r) => ({ ...r, skills: SKILL_CATALOG.filter((s) => s.re.test(String(r.description))).map((s) => s.label) }));
  },
});

salaryRoutes.route('/benchmarks', benchmarkRouter);
salaryRoutes.route('/offers', offerRouter);
salaryRoutes.route('/negotiations', negotiationRouter);
salaryRoutes.route('/job-posts', jobPostRouter);
