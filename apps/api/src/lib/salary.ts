import {
  ACTIVE_OFFER_STATUSES,
  CORE_SKILLS,
  salaryScenarios,
  SKILL_CATALOG,
  skillDemand,
  type BenchmarkLike,
  type CoachContext,
  type ResumeAnalysis,
  type MarketRole,
  type SalaryType,
  type ScenarioResult,
} from '@progressstack/shared';
import type { Ctx } from './crud';

export type ProfileRow = {
  userId: string;
  currentCompany: string | null;
  currentTitle: string | null;
  experienceYears: number | null;
  currentCtc: number | null;
  fixedAnnual: number | null;
  variableAnnual: number | null;
  annualBonus: number | null;
  otherBenefits: string | null;
  noticePeriodDays: number | null;
  currentLocation: string | null;
  preferredLocations: string[];
  preferredRoles: string[];
  minAcceptable: number | null;
  targetCtc: number | null;
  aspirationalCtc: number | null;
  lastIncrementPct: number | null;
  lastIncrementDate: string | null;
  expectedJoiningDate: string | null;
  monthlyDeductions: number | null;
  confirmed: boolean;
  confirmedAt: number | null;
  updatedAt: number;
};

const PROFILE_SELECT = `SELECT user_id AS userId, current_company AS currentCompany, current_title AS currentTitle,
  experience_years AS experienceYears, current_ctc AS currentCtc, fixed_annual AS fixedAnnual, variable_annual AS variableAnnual,
  annual_bonus AS annualBonus, other_benefits AS otherBenefits, notice_period_days AS noticePeriodDays,
  current_location AS currentLocation, preferred_locations AS preferredLocations, preferred_roles AS preferredRoles,
  min_acceptable AS minAcceptable, target_ctc AS targetCtc, aspirational_ctc AS aspirationalCtc,
  last_increment_pct AS lastIncrementPct, last_increment_date AS lastIncrementDate, expected_joining_date AS expectedJoiningDate,
  monthly_deductions AS monthlyDeductions, confirmed, confirmed_at AS confirmedAt, updated_at AS updatedAt
  FROM salary_profiles WHERE user_id = ?`;

const parseList = (v: unknown): string[] => {
  if (Array.isArray(v)) return v.map(String);
  if (typeof v !== 'string' || !v) return [];
  try {
    const parsed = JSON.parse(v);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
};

export async function loadProfile(db: D1Database, userId: string): Promise<ProfileRow | null> {
  const row = await db.prepare(PROFILE_SELECT).bind(userId).first<Record<string, unknown>>();
  if (!row) return null;
  return {
    ...(row as unknown as ProfileRow),
    preferredLocations: parseList(row.preferredLocations),
    preferredRoles: parseList(row.preferredRoles),
    confirmed: Boolean(row.confirmed),
  };
}

export type ResumeRow = { id: string; fileKey: string | null; fileName: string | null; fileSize: number | null; text: string; analysis: ResumeAnalysis; createdAt: number };

export async function latestResume(db: D1Database, userId: string): Promise<ResumeRow | null> {
  const row = await db
    .prepare(
      `SELECT id, file_key AS fileKey, file_name AS fileName, file_size AS fileSize, text, analysis, created_at AS createdAt
       FROM salary_resumes WHERE user_id = ? ORDER BY created_at DESC LIMIT 1`,
    )
    .bind(userId)
    .first<Record<string, unknown>>();
  if (!row) return null;
  return { ...(row as unknown as ResumeRow), analysis: JSON.parse(String(row.analysis)) as ResumeAnalysis };
}

export async function loadBenchmarks(db: D1Database, userId: string): Promise<(BenchmarkLike & Record<string, unknown>)[]> {
  const rows = await db
    .prepare(
      `SELECT id, source, source_url AS sourceUrl, retrieved_date AS retrievedDate, period_label AS periodLabel, salary_type AS salaryType,
              role, company, company_type AS companyType, location, experience_min AS experienceMin, experience_max AS experienceMax,
              level, specialization, min_annual AS minAnnual, median_annual AS medianAnnual, max_annual AS maxAnnual,
              sample_size AS sampleSize, confidence, limitations, notes, created_at AS createdAt
       FROM salary_benchmarks WHERE user_id = ? ORDER BY retrieved_date DESC, created_at DESC LIMIT 500`,
    )
    .bind(userId)
    .all<BenchmarkLike & Record<string, unknown>>();
  return rows.results;
}

export type OfferRow = { id: string; company: string; role: string; fixedAnnual: number; variableAnnual: number | null; status: string };

export async function loadOffers(db: D1Database, userId: string): Promise<OfferRow[]> {
  const rows = await db
    .prepare(`SELECT id, company, role, fixed_annual AS fixedAnnual, variable_annual AS variableAnnual, status FROM salary_offers WHERE user_id = ?`)
    .bind(userId)
    .all<OfferRow>();
  return rows.results;
}

type AttemptRow = { kind: string; concept: string; question: string; score: number; createdAt: number };

export async function recentAttempts(db: D1Database, userId: string, sinceMs: number): Promise<AttemptRow[]> {
  const rows = await db
    .prepare(`SELECT kind, concept, question, score, created_at AS createdAt FROM assessment_attempts WHERE user_id = ? AND created_at >= ? ORDER BY created_at DESC LIMIT 1000`)
    .bind(userId, sinceMs)
    .all<AttemptRow>();
  return rows.results;
}

/** Assessments whose concept or question mentions the skill. Salary negotiation practice is excluded. */
export function assessedSkill(attempts: AttemptRow[], key: string): { attempts: number; avg: number } | null {
  const def = SKILL_CATALOG.find((s) => s.key === key);
  if (!def) return null;
  const hits = attempts.filter((a) => !a.concept.startsWith('Salary negotiation') && def.re.test(`${a.concept} ${a.question}`));
  if (!hits.length) return null;
  return { attempts: hits.length, avg: Math.round(hits.reduce((s, a) => s + a.score, 0) / hits.length) };
}

export function interviewReadiness(attempts: AttemptRow[], sinceMs: number) {
  const recent = attempts.filter((a) => a.kind === 'interview' && a.createdAt >= sinceMs);
  return {
    interviewAttempts: recent.length,
    interviewAvg: recent.length ? Math.round(recent.reduce((s, a) => s + a.score, 0) / recent.length) : null,
  };
}

export const SALARY_TYPE_DEFAULT: SalaryType = 'total_cash';

export type SalaryContext = {
  profile: ProfileRow | null;
  resume: ResumeRow | null;
  benchmarks: Awaited<ReturnType<typeof loadBenchmarks>>;
  offers: OfferRow[];
  attempts: AttemptRow[];
  engine: ScenarioResult;
  coach: CoachContext;
};

export async function loadSalaryContext(
  c: Ctx,
  today: string,
  salaryType: SalaryType = SALARY_TYPE_DEFAULT,
  roles: MarketRole[] = [],
): Promise<SalaryContext> {
  const db = c.env.DB;
  const userId = c.get('userId');
  const since = Date.now() - 180 * 86_400_000;
  const [profile, resume, benchmarks, offers, attempts] = await Promise.all([
    loadProfile(db, userId),
    latestResume(db, userId),
    loadBenchmarks(db, userId),
    loadOffers(db, userId),
    recentAttempts(db, userId, since),
  ]);
  const readiness = interviewReadiness(attempts, Date.now() - 60 * 86_400_000);
  const engine = salaryScenarios({
    profile: profile && {
      currentCtc: profile.currentCtc,
      fixedAnnual: profile.fixedAnnual,
      variableAnnual: profile.variableAnnual,
      experienceYears: profile.experienceYears,
      currentLocation: profile.currentLocation,
      preferredLocations: profile.preferredLocations,
      targetCtc: profile.targetCtc,
      minAcceptable: profile.minAcceptable,
      confirmed: profile.confirmed,
    },
    benchmarks,
    offers,
    readiness: {
      ...readiness,
      coreEvidence: resume ? resume.analysis.alignment.employer : null,
      coreTotal: CORE_SKILLS.length,
    },
    salaryType,
    today,
    roles,
  });

  const active = offers.filter((o) => (ACTIVE_OFFER_STATUSES as readonly string[]).includes(o.status));
  const best = active.reduce<number | null>((m, o) => Math.max(m ?? 0, o.fixedAnnual + (o.variableAnnual ?? 0)), null);
  const coach: CoachContext = {
    currentCtc: profile?.currentCtc ?? null,
    fixedAnnual: profile?.fixedAnnual ?? null,
    variableAnnual: profile?.variableAnnual ?? null,
    targetCtc: profile?.targetCtc ?? null,
    minAcceptable: profile?.minAcceptable ?? null,
    experienceYears: profile?.experienceYears ?? null,
    role: profile?.preferredRoles[0] ?? profile?.currentTitle ?? null,
    location: profile?.preferredLocations[0] ?? profile?.currentLocation ?? null,
    noticeDays: profile?.noticePeriodDays ?? null,
    activeOffers: active.length,
    bestOfferAnnual: best,
    resumeSkills: resume ? resume.analysis.skills.map((s) => s.key) : null,
    resumeText: resume?.text ?? null,
    topSkills: resume ? resume.analysis.skills.filter((s) => s.evidence === 'employer').map((s) => s.label) : [],
    benchmarkCount: engine.used.length,
    marketMid: engine.market?.mid ?? null,
  };
  return { profile, resume, benchmarks, offers, attempts, engine, coach };
}

export async function jobDemand(db: D1Database, userId: string) {
  const rows = await db
    .prepare(`SELECT description FROM salary_job_posts WHERE user_id = ? ORDER BY retrieved_date DESC LIMIT 200`)
    .bind(userId)
    .all<{ description: string }>();
  return { posts: rows.results.length, skills: skillDemand(rows.results.map((r) => r.description)) };
}

// ---------- Roadmap content ----------
export type PlanSteps = { concept: string; category: string; study: string; mock: string; revision: string; reassess: string };

const PLANS: Record<string, PlanSteps> = {
  postgresql: {
    concept: 'PostgreSQL transactions and concurrency',
    category: 'databases',
    study: 'Practice transaction isolation levels and row locking (SELECT … FOR UPDATE)',
    mock: 'Explain how you would make ride acceptance concurrency-safe',
    revision: 'Complete a transaction exercise with two concurrent sessions',
    reassess: 'Solve a new concurrency problem (for example, double booking) and explain the trade-offs',
  },
  mongodb: {
    concept: 'MongoDB data modelling and indexing',
    category: 'databases',
    study: 'Schema design, compound indexes and explain() plans',
    mock: 'Explain how you would model and index an orders collection for fast queries',
    revision: 'Profile and fix one slow query using an index',
    reassess: 'Design a schema for a chat app and justify embedding versus referencing',
  },
  redis: {
    concept: 'Redis caching and invalidation',
    category: 'databases',
    study: 'Caching patterns: cache-aside, TTLs, invalidation and stampede protection',
    mock: 'Explain how you would cache a hot read API without serving stale data',
    revision: 'Implement cache-aside with invalidation for one endpoint',
    reassess: 'Design rate limiting with Redis and explain its failure modes',
  },
  rabbitmq: {
    concept: 'Message queues and idempotent consumers',
    category: 'backend',
    study: 'Queues, exchanges, acknowledgements, retries and dead-letter queues',
    mock: 'Explain how you would process payments asynchronously without losing or duplicating messages',
    revision: 'Build a consumer with retries and a dead-letter queue',
    reassess: 'Design idempotent message handling for an order workflow',
  },
  testing: {
    concept: 'Backend testing strategy',
    category: 'backend',
    study: 'Unit versus integration tests with Jest/Vitest; mocking and test databases',
    mock: 'Explain how you would test an Express endpoint that writes to a database',
    revision: 'Write integration tests for one real API route',
    reassess: 'Add tests that catch a concurrency or validation bug',
  },
  docker: {
    concept: 'Docker for backend services',
    category: 'devops_cloud',
    study: 'Dockerfiles, multi-stage builds, volumes and docker compose for local services',
    mock: 'Explain how you would containerise a Node.js API with Postgres and Redis',
    revision: 'Write a multi-stage Dockerfile and compose file for a project',
    reassess: 'Debug a container that cannot reach its database',
  },
  aws: {
    concept: 'AWS fundamentals for backend',
    category: 'devops_cloud',
    study: 'Core AWS for backend: EC2, S3, IAM, RDS and basic VPC networking',
    mock: 'Explain how you would deploy a Node.js API on AWS with a managed database',
    revision: 'Deploy a small service with S3 uploads and least-privilege IAM',
    reassess: 'Design a cost-aware, highly available deployment and explain the trade-offs',
  },
  system_design: {
    concept: 'System design fundamentals',
    category: 'system_design',
    study: 'Load balancing, caching, queues and partitioning',
    mock: 'Design a ride-hailing dispatch service and explain the bottlenecks',
    revision: 'Write a one-page design for a URL shortener with scaling notes',
    reassess: 'Design a notification system under a time limit',
  },
  typescript: {
    concept: 'TypeScript for backend services',
    category: 'backend',
    study: 'Generics, narrowing and typing Express handlers',
    mock: 'Explain how you would type a service layer and its errors',
    revision: 'Convert one JavaScript module to strict TypeScript',
    reassess: 'Solve a typing problem with generics and discriminated unions',
  },
  jwt: {
    concept: 'Authentication with JWT',
    category: 'backend',
    study: 'Access and refresh tokens, expiry, rotation and revocation',
    mock: 'Explain how you would log out a user everywhere when JWTs are stateless',
    revision: 'Implement refresh-token rotation in a sample API',
    reassess: 'Find and fix the security issues in a given JWT flow',
  },
  rbac: {
    concept: 'Role-based access control',
    category: 'backend',
    study: 'Roles, permissions and resource ownership checks',
    mock: 'Explain how you would add per-tenant roles to an existing API',
    revision: 'Add permission middleware with tests to one API',
    reassess: 'Design access rules for a multi-team admin panel',
  },
  socketio: {
    concept: 'Real-time systems with Socket.IO',
    category: 'backend',
    study: 'Rooms, acknowledgements, reconnection and scaling with an adapter',
    mock: 'Explain how you would scale Socket.IO across several servers',
    revision: 'Build a small room-based chat with reconnect handling',
    reassess: 'Design live driver-location updates for thousands of clients',
  },
};

export function planFor(key: string): PlanSteps {
  const def = SKILL_CATALOG.find((s) => s.key === key);
  const label = def?.label ?? key;
  return (
    PLANS[key] ?? {
      concept: `${label} for backend roles`,
      category: def?.group === 'Database' ? 'databases' : def?.group === 'Cloud' || def?.group === 'DevOps' ? 'devops_cloud' : 'backend',
      study: `Study ${label} fundamentals used in production backends`,
      mock: `Explain how you would use ${label} in a production service`,
      revision: `Revise your notes and redo one ${label} exercise`,
      reassess: `Answer a new ${label} interview question and compare with your last attempt`,
    }
  );
}

export const ROADMAP_GOAL_TITLE = 'Become competitive for higher-paying Backend Engineer roles';
