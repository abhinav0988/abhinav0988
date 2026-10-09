import { z } from 'zod';
import { labelOf, WORK_MODES } from './enums';
import { DATE_RE, isHttpUrl, optDate, optStr, optUrl } from './schemas';

// ---------- Enums & labels ----------
export const SALARY_SOURCES = [
  'levels_fyi',
  'glassdoor',
  'ambitionbox',
  'naukri',
  'linkedin',
  'job_posting',
  'recruiter',
  'user_offer',
  'other',
] as const;
export type SalarySource = (typeof SALARY_SOURCES)[number];
/** Sources that are published pages, so a URL is required to keep the benchmark traceable. */
export const WEB_SALARY_SOURCES: readonly SalarySource[] = ['levels_fyi', 'glassdoor', 'ambitionbox', 'naukri', 'linkedin', 'job_posting', 'other'];

/** Never compared with each other: fixed pay, cash (fixed + variable/bonus), and packages that include equity. */
export const SALARY_TYPES = ['fixed', 'total_cash', 'total_comp'] as const;
export type SalaryType = (typeof SALARY_TYPES)[number];
export const COMPANY_TYPES = ['product', 'service', 'startup', 'gcc', 'mnc', 'other'] as const;
export const BENCHMARK_CONFIDENCE = ['low', 'medium', 'high'] as const;
export const OFFER_STATUSES = ['verbal', 'received', 'negotiating', 'accepted', 'declined', 'expired', 'withdrawn'] as const;
export const ACTIVE_OFFER_STATUSES = ['verbal', 'received', 'negotiating'] as const;
export const NEGOTIATION_OUTCOMES = ['open', 'accepted', 'declined', 'withdrawn', 'no_response'] as const;

export const SALARY_LABELS: Record<string, string> = {
  levels_fyi: 'Levels.fyi',
  glassdoor: 'Glassdoor',
  ambitionbox: 'AmbitionBox',
  naukri: 'Naukri',
  linkedin: 'LinkedIn',
  job_posting: 'Public job posting',
  recruiter: 'Recruiter-provided',
  user_offer: 'Verified offer',
  other: 'Other',
  fixed: 'Fixed salary',
  total_cash: 'Total cash (fixed + variable)',
  total_comp: 'Total comp incl. equity',
  product: 'Product',
  service: 'IT services',
  startup: 'Startup',
  gcc: 'GCC / captive centre',
  mnc: 'MNC',
  verbal: 'Verbal offer',
  received: 'Offer letter received',
  negotiating: 'Negotiating',
  accepted: 'Accepted',
  declined: 'Declined',
  expired: 'Expired',
  withdrawn: 'Withdrawn',
  open: 'Open',
  no_response: 'No response',
};
export const salaryLabel = (v: string | null | undefined) => (v ? SALARY_LABELS[v] ?? labelOf(v) : '');

// ---------- Money helpers ----------
export const LAKH = 100_000;
const round1 = (n: number) => Math.round(n * 10) / 10;
export const toLpa = (rupees: number) => round1(rupees / LAKH);
export const fromLpa = (lpa: number) => Math.round(lpa * LAKH);
export function fmtLpa(rupees: number | null | undefined): string {
  if (rupees === null || rupees === undefined || !Number.isFinite(rupees)) return '—';
  const l = rupees / LAKH;
  return `₹${Number.isInteger(round1(l)) ? round1(l).toFixed(0) : round1(l).toFixed(1)} LPA`;
}
export function fmtInr(rupees: number | null | undefined): string {
  if (rupees === null || rupees === undefined || !Number.isFinite(rupees)) return '—';
  return `₹${Math.round(rupees).toLocaleString('en-IN')}`;
}

/** Percentage change from current to expected, to one decimal. Null when the base is missing or not positive. */
export function pctIncrease(current: number | null | undefined, expected: number | null | undefined): number | null {
  if (typeof current !== 'number' || typeof expected !== 'number') return null;
  if (!Number.isFinite(current) || !Number.isFinite(expected) || current <= 0 || expected < 0) return null;
  return Math.round(((expected - current) / current) * 10000) / 100;
}

export type CompensationMath = {
  expected: number;
  fixed: number;
  variable: number;
  pct: number | null;
  annualDiff: number | null;
  monthlyGross: number;
  takeHome: number | null;
  error: string | null;
};

/**
 * Splits an expected CTC into fixed and variable parts and derives monthly figures.
 * Monthly gross uses fixed pay only because variable pay is not paid monthly.
 * Take-home is only produced when the user supplies their own monthly deductions (PF, professional tax, TDS).
 */
export function compensationMath(input: {
  current: number | null | undefined;
  expected: number;
  variablePct?: number | null;
  monthlyDeductions?: number | null;
}): CompensationMath {
  const empty = { expected: 0, fixed: 0, variable: 0, pct: null, annualDiff: null, monthlyGross: 0, takeHome: null };
  if (!Number.isFinite(input.expected) || input.expected <= 0) return { ...empty, error: 'Enter an expected CTC above zero' };
  const vp = input.variablePct ?? 0;
  if (!Number.isFinite(vp) || vp < 0 || vp > 100) return { ...empty, expected: input.expected, error: 'Variable share must be between 0 and 100%' };
  const variable = Math.round((input.expected * vp) / 100);
  const fixed = input.expected - variable;
  const monthlyGross = Math.round(fixed / 12);
  let takeHome: number | null = null;
  let error: string | null = null;
  if (input.monthlyDeductions !== null && input.monthlyDeductions !== undefined) {
    if (!Number.isFinite(input.monthlyDeductions) || input.monthlyDeductions < 0) error = 'Monthly deductions cannot be negative';
    else if (input.monthlyDeductions > monthlyGross) error = 'Monthly deductions are higher than monthly gross pay';
    else takeHome = monthlyGross - input.monthlyDeductions;
  }
  const current = typeof input.current === 'number' && input.current > 0 ? input.current : null;
  return {
    expected: input.expected,
    fixed,
    variable,
    pct: pctIncrease(current, input.expected),
    annualDiff: current === null ? null : input.expected - current,
    monthlyGross,
    takeHome,
    error,
  };
}

// ---------- Validation schemas ----------
const MAX_RUPEES = 1_000_000_000;
const money = () =>
  z.preprocess(
    (v) => (v === '' || v === null || v === undefined ? null : typeof v === 'string' ? Number(v) : v),
    z.number({ invalid_type_error: 'Enter an amount' }).int('Use whole rupees').min(0, 'Amount cannot be negative').max(MAX_RUPEES, 'Amount is too large').nullable(),
  ).optional();
const reqMoney = () => z.coerce.number({ invalid_type_error: 'Enter an amount' }).int('Use whole rupees').positive('Amount must be above zero').max(MAX_RUPEES, 'Amount is too large');
const optReal = (min: number, max: number) =>
  z.preprocess(
    (v) => (v === '' || v === null || v === undefined ? null : typeof v === 'string' ? Number(v) : v),
    z.number().min(min).max(max).nullable(),
  ).optional();
const optInt = (min: number, max: number) =>
  z.preprocess(
    (v) => (v === '' || v === null || v === undefined ? null : typeof v === 'string' ? Number(v) : v),
    z.number().int().min(min).max(max).nullable(),
  ).optional();
const shortList = (maxItems: number, maxLen: number) => z.array(z.string().trim().min(1).max(maxLen)).max(maxItems).optional();
const optSalaryEnum = <T extends readonly [string, ...string[]]>(values: T) =>
  z.preprocess((v) => (v === '' ? null : v), z.enum(values).nullable()).optional();

export const salaryProfileSchema = z
  .object({
    currentCompany: optStr(200),
    currentTitle: optStr(200),
    experienceYears: optReal(0, 50),
    currentCtc: money(),
    fixedAnnual: money(),
    variableAnnual: money(),
    annualBonus: money(),
    otherBenefits: optStr(1000),
    noticePeriodDays: optInt(0, 365),
    currentLocation: optStr(120),
    preferredLocations: shortList(10, 80),
    preferredRoles: shortList(10, 120),
    minAcceptable: money(),
    targetCtc: money(),
    aspirationalCtc: money(),
    lastIncrementPct: optReal(-100, 1000),
    lastIncrementDate: optDate(),
    expectedJoiningDate: optDate(),
    monthlyDeductions: money(),
    /** Values stay "unconfirmed" until the owner explicitly confirms them. */
    confirmed: z.boolean().optional(),
  })
  .superRefine((v, ctx) => {
    const issue = (path: string, message: string) => ctx.addIssue({ code: z.ZodIssueCode.custom, path: [path], message });
    if (v.currentCtc != null && v.fixedAnnual != null && v.fixedAnnual > v.currentCtc) issue('fixedAnnual', 'Fixed pay cannot exceed current CTC');
    if (v.currentCtc != null && v.fixedAnnual != null && v.variableAnnual != null && v.fixedAnnual + v.variableAnnual > v.currentCtc * 1.01) {
      issue('variableAnnual', 'Fixed plus variable is more than current CTC');
    }
    if (v.minAcceptable != null && v.targetCtc != null && v.minAcceptable > v.targetCtc) issue('targetCtc', 'Target must be at least the minimum acceptable salary');
    if (v.targetCtc != null && v.aspirationalCtc != null && v.targetCtc > v.aspirationalCtc) issue('aspirationalCtc', 'Aspirational salary must be at least the target');
  });
export type SalaryProfileInput = z.infer<typeof salaryProfileSchema>;

const benchmarkFields = z.object({
  source: z.enum(SALARY_SOURCES),
  sourceUrl: optUrl(),
  retrievedDate: z.string().regex(DATE_RE, 'Enter the date you retrieved this data'),
  periodLabel: optStr(120),
  salaryType: z.enum(SALARY_TYPES),
  role: z.string().trim().min(1, 'Role is required').max(160),
  company: optStr(160),
  companyType: optSalaryEnum(COMPANY_TYPES),
  location: z.string().trim().min(1, 'Location is required').max(120),
  experienceMin: optReal(0, 50),
  experienceMax: optReal(0, 50),
  level: optStr(80),
  specialization: optStr(120),
  minAnnual: money(),
  medianAnnual: money(),
  maxAnnual: money(),
  sampleSize: optInt(0, 10_000_000),
  confidence: z.enum(BENCHMARK_CONFIDENCE).default('low'),
  limitations: optStr(2000),
  notes: optStr(2000),
});
type BenchmarkShape = Partial<z.infer<typeof benchmarkFields>>;
function benchmarkRules(v: BenchmarkShape, ctx: z.RefinementCtx) {
  const issue = (path: string, message: string) => ctx.addIssue({ code: z.ZodIssueCode.custom, path: [path], message });
  if (v.source && WEB_SALARY_SOURCES.includes(v.source) && 'sourceUrl' in v && !v.sourceUrl) issue('sourceUrl', 'Add the page URL so this benchmark stays traceable');
  if (v.sourceUrl && !isHttpUrl(v.sourceUrl)) issue('sourceUrl', 'Enter a valid http(s) URL');
  const hasAmount = [v.minAnnual, v.medianAnnual, v.maxAnnual].some((n) => typeof n === 'number');
  if ('minAnnual' in v || 'medianAnnual' in v || 'maxAnnual' in v) {
    if (!hasAmount) issue('medianAnnual', 'Enter at least one of minimum, median or maximum');
  }
  if (v.minAnnual != null && v.maxAnnual != null && v.minAnnual > v.maxAnnual) issue('maxAnnual', 'Maximum must be at least the minimum');
  if (v.medianAnnual != null && v.minAnnual != null && v.medianAnnual < v.minAnnual) issue('medianAnnual', 'Median cannot be below the minimum');
  if (v.medianAnnual != null && v.maxAnnual != null && v.medianAnnual > v.maxAnnual) issue('medianAnnual', 'Median cannot be above the maximum');
  if (v.experienceMin != null && v.experienceMax != null && v.experienceMin > v.experienceMax) issue('experienceMax', 'Maximum experience must be at least the minimum');
}
export const benchmarkSchema = benchmarkFields.superRefine((v, ctx) => benchmarkRules({ ...v, sourceUrl: v.sourceUrl ?? null }, ctx));
export const benchmarkUpdateSchema = benchmarkFields.partial().superRefine(benchmarkRules);

const offerFields = z.object({
  applicationId: z.preprocess((v) => (v === '' ? null : v), z.string().min(1).max(64).nullable()).optional(),
  company: z.string().trim().min(1, 'Company is required').max(160),
  role: z.string().trim().min(1, 'Role is required').max(160),
  location: optStr(120),
  workMode: optSalaryEnum(WORK_MODES),
  fixedAnnual: reqMoney(),
  variableAnnual: money(),
  joiningBonus: money(),
  joiningBonusClawback: optStr(500),
  retentionBonus: money(),
  retentionAfterMonths: optInt(0, 120),
  equityAnnualValue: money(),
  equityNotes: optStr(1000),
  vestingSchedule: optStr(500),
  benefits: optStr(2000),
  joiningConstraints: optStr(1000),
  wlbNotes: optStr(2000),
  expiryDate: optDate(),
  status: z.enum(OFFER_STATUSES).default('received'),
  pros: shortList(20, 300),
  cons: shortList(20, 300),
  notes: optStr(4000),
});
export const offerSchema = offerFields;
export const offerUpdateSchema = offerFields.partial();

const negotiationFields = z.object({
  company: z.string().trim().min(1, 'Company is required').max(160),
  applicationId: z.preprocess((v) => (v === '' ? null : v), z.string().min(1).max(64).nullable()).optional(),
  offerId: z.preprocess((v) => (v === '' ? null : v), z.string().min(1).max(64).nullable()).optional(),
  recruiterName: optStr(120),
  discussionDate: z.string().regex(DATE_RE, 'Enter the discussion date'),
  initialExpectation: money(),
  companyBudget: money(),
  firstOffer: money(),
  counterOffer: money(),
  finalOffer: money(),
  nextFollowUp: optDate(),
  outcome: z.enum(NEGOTIATION_OUTCOMES).default('open'),
  notes: optStr(4000),
});
export const negotiationSchema = negotiationFields;
export const negotiationUpdateSchema = negotiationFields.partial();

const jobPostFields = z.object({
  company: optStr(160),
  role: z.string().trim().min(1, 'Role is required').max(160),
  url: optUrl(),
  location: optStr(120),
  retrievedDate: z.string().regex(DATE_RE, 'Enter the date you saved this posting'),
  salaryMin: money(),
  salaryMax: money(),
  salaryType: optSalaryEnum(SALARY_TYPES),
  description: z.string().trim().min(40, 'Paste the job description (at least 40 characters)').max(20_000),
  applicationId: z.preprocess((v) => (v === '' ? null : v), z.string().min(1).max(64).nullable()).optional(),
});
export const jobPostSchema = jobPostFields.superRefine((v, ctx) => {
  if (v.salaryMin != null && v.salaryMax != null && v.salaryMin > v.salaryMax) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['salaryMax'], message: 'Maximum must be at least the minimum' });
  }
});
export const jobPostUpdateSchema = jobPostFields.partial();

export const resumeTextSchema = z.object({
  text: z.string().trim().min(200, 'Not enough text was extracted. If the PDF is scanned, paste the resume text instead.').max(60_000),
  fileName: optStr(200),
});

export const NEGOTIATION_SCENARIO_KEYS = [
  'current_ctc',
  'expected_ctc',
  'increment_high',
  'budget_lower',
  'offer_below',
  'other_offers',
  'why_deserve',
  'notice_period',
  'high_variable',
  'final_offer',
] as const;
export type NegotiationScenarioKey = (typeof NEGOTIATION_SCENARIO_KEYS)[number];

export const practiceSchema = z.object({
  scenario: z.enum(NEGOTIATION_SCENARIO_KEYS),
  turn: z.number().int().min(0).max(1),
  answer: z.string().trim().min(1, 'Type your answer first').max(3000),
  /** When true the score is recorded as a communication assessment (feeds Weak Points). */
  track: z.boolean().default(true),
});

export const roadmapPlanSchema = z
  .object({
    skill: z.string().min(1).max(40),
    startDate: z.string().regex(DATE_RE),
    targetId: z.preprocess((v) => (v === '' ? null : v), z.string().min(1).max(64).nullable()).optional(),
    createGoal: z.boolean().optional(),
  })
  .refine((v) => Boolean(v.targetId) || v.createGoal, { message: 'Pick a goal or create one', path: ['targetId'] });

// ---------- Benchmarks & market engine ----------
export const BENCHMARK_FRESH_DAYS = 180;
export const BENCHMARK_MAX_AGE_DAYS = 365;
export const MIN_BENCHMARKS = 2;
export type Freshness = 'fresh' | 'aging' | 'stale' | 'future';

export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

export function benchmarkFreshness(retrievedDate: string, today: string): Freshness {
  const age = daysBetween(retrievedDate, today);
  if (age < 0) return 'future';
  if (age <= BENCHMARK_FRESH_DAYS) return 'fresh';
  if (age <= BENCHMARK_MAX_AGE_DAYS) return 'aging';
  return 'stale';
}

export type BenchmarkLike = {
  id: string;
  source: string;
  salaryType: string;
  role: string;
  level?: string | null;
  company?: string | null;
  location: string;
  experienceMin?: number | null;
  experienceMax?: number | null;
  minAnnual?: number | null;
  medianAnnual?: number | null;
  maxAnnual?: number | null;
  retrievedDate: string;
  confidence: string;
  sampleSize?: number | null;
};

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const ANY_LOCATION = new Set(['india', 'remote', 'any', 'pan india', 'anywhere']);

export function locationMatches(benchLocation: string, wanted: string[]): boolean {
  const b = norm(benchLocation);
  if (!wanted.length || ANY_LOCATION.has(b)) return true;
  const aliases: Record<string, string> = { bangalore: 'bengaluru', gurgaon: 'gurugram', bombay: 'mumbai', madras: 'chennai' };
  const canon = (s: string) => aliases[s] ?? s;
  const bc = canon(b);
  return wanted.some((w) => {
    const wc = canon(norm(w));
    return wc === bc || bc.includes(wc) || wc.includes(bc);
  });
}

/** Role families the market filter understands. A benchmark can belong to several (e.g. "Backend Engineer" at "SDE-2"). */
export const MARKET_ROLES = ['nodejs_developer', 'backend_developer', 'backend_engineer', 'sde_backend', 'sde1', 'sde2'] as const;
export type MarketRole = (typeof MARKET_ROLES)[number];
export const MARKET_ROLE_LABELS: Record<MarketRole, string> = {
  nodejs_developer: 'Node.js Developer',
  backend_developer: 'Backend Developer',
  backend_engineer: 'Backend Engineer',
  sde_backend: 'Software Engineer — Backend',
  sde1: 'SDE-1',
  sde2: 'SDE-2',
};
const SWE = '(?:software (?:development )?engineer|software developer|sde|swe)';
const ROLE_PATTERNS: Record<MarketRole, RegExp> = {
  nodejs_developer: /\bnode ?js\b|\bnode (?:developer|engineer)\b/,
  backend_developer: /\bback ?end (?:developer|dev)\b/,
  backend_engineer: /\bback ?end engineer\b/,
  sde_backend: new RegExp(`\\b${SWE}\\b.*\\bback ?end\\b|\\bback ?end\\b.*\\b${SWE}\\b`),
  sde1: new RegExp(`\\b${SWE} ?(?:1|i)\\b`),
  sde2: new RegExp(`\\b${SWE} ?(?:2|ii)\\b`),
};

/** Role families matched by a benchmark's free-text role and level. */
export function marketRolesOf(role: string, level?: string | null): MarketRole[] {
  const text = norm(`${role} ${level ?? ''}`);
  return MARKET_ROLES.filter((r) => ROLE_PATTERNS[r].test(text));
}

export const parseMarketRoles = (raw: string | null | undefined): MarketRole[] =>
  (raw ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter((s): s is MarketRole => (MARKET_ROLES as readonly string[]).includes(s));

export type Exclusion = { id: string; reason: string };

export function selectComparable(
  benchmarks: BenchmarkLike[],
  opts: { years: number | null; locations: string[]; salaryType: SalaryType; today: string; roles?: MarketRole[] },
): { used: BenchmarkLike[]; excluded: Exclusion[] } {
  const used: BenchmarkLike[] = [];
  const excluded: Exclusion[] = [];
  const roles = opts.roles ?? [];
  for (const b of benchmarks) {
    const fresh = benchmarkFreshness(b.retrievedDate, opts.today);
    if (b.salaryType !== opts.salaryType) excluded.push({ id: b.id, reason: `${salaryLabel(b.salaryType)} is not comparable with ${salaryLabel(opts.salaryType)}` });
    else if (roles.length && !marketRolesOf(b.role, b.level).some((r) => roles.includes(r))) excluded.push({ id: b.id, reason: 'Role is outside the selected roles' });
    else if (fresh === 'stale') excluded.push({ id: b.id, reason: `Retrieved more than ${BENCHMARK_MAX_AGE_DAYS} days ago` });
    else if (fresh === 'future') excluded.push({ id: b.id, reason: 'Retrieved date is in the future' });
    else if (opts.years !== null && b.experienceMin != null && opts.years < b.experienceMin - 1) excluded.push({ id: b.id, reason: 'Experience band is above yours' });
    else if (opts.years !== null && b.experienceMax != null && opts.years > b.experienceMax + 1) excluded.push({ id: b.id, reason: 'Experience band is below yours' });
    else if (!locationMatches(b.location, opts.locations)) excluded.push({ id: b.id, reason: 'Location is outside your current and preferred locations' });
    else if (b.minAnnual == null && b.medianAnnual == null && b.maxAnnual == null) excluded.push({ id: b.id, reason: 'No salary figure recorded' });
    else used.push(b);
  }
  return { used, excluded };
}

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
};

export type MarketRange = { low: number; mid: number; high: number; count: number };

/** Median of each benchmark's low, middle and high. Missing ends fall back to the figures that exist. */
export function marketRange(used: BenchmarkLike[]): MarketRange | null {
  if (used.length < MIN_BENCHMARKS) return null;
  const lows: number[] = [];
  const mids: number[] = [];
  const highs: number[] = [];
  for (const b of used) {
    const vals = [b.minAnnual, b.medianAnnual, b.maxAnnual].filter((n): n is number => typeof n === 'number');
    const lo = b.minAnnual ?? Math.min(...vals);
    const hi = b.maxAnnual ?? Math.max(...vals);
    const mid = b.medianAnnual ?? Math.round((lo + hi) / 2);
    lows.push(lo);
    mids.push(mid);
    highs.push(hi);
  }
  const low = median(lows);
  const mid = Math.max(low, median(mids));
  const high = Math.max(mid, median(highs));
  return { low, mid, high, count: used.length };
}

export type Scenario = {
  key: 'conservative' | 'target' | 'stretch';
  label: string;
  annual: number;
  pct: number | null;
  annualDiff: number | null;
  monthlyGross: number;
  belowCurrent: boolean;
  evidence: string[];
  assumptions: string[];
};

export type ScenarioInput = {
  profile: {
    currentCtc: number | null;
    fixedAnnual: number | null;
    variableAnnual: number | null;
    experienceYears: number | null;
    currentLocation: string | null;
    preferredLocations: string[];
    targetCtc: number | null;
    minAcceptable: number | null;
    confirmed: boolean;
  } | null;
  benchmarks: BenchmarkLike[];
  offers: { company: string; fixedAnnual: number; variableAnnual: number | null; status: string }[];
  readiness: { interviewAvg: number | null; interviewAttempts: number; coreEvidence: number | null; coreTotal: number };
  salaryType: SalaryType;
  today: string;
  roles?: MarketRole[];
};

export type ScenarioResult = {
  status: 'ok' | 'insufficient';
  reasons: string[];
  salaryType: SalaryType;
  roles: MarketRole[];
  current: number | null;
  currentLabel: string;
  market: MarketRange | null;
  used: string[];
  excluded: Exclusion[];
  scenarios: Scenario[];
  manualTarget: { annual: number; pct: number | null; position: string } | null;
  verified: string[];
  assumptions: string[];
};

/**
 * Builds conservative / target / stretch figures from comparable, dated benchmarks.
 * Current pay is only used to express the change; it never sets the market figure.
 */
export function salaryScenarios(input: ScenarioInput): ScenarioResult {
  const p = input.profile;
  const reasons: string[] = [];
  const verified: string[] = [];
  const assumptions: string[] = [];
  const years = p?.experienceYears ?? null;
  const locations = [p?.currentLocation, ...(p?.preferredLocations ?? [])].filter((s): s is string => Boolean(s));

  let current: number | null = null;
  let currentLabel = 'Current CTC';
  if (p) {
    if (input.salaryType === 'fixed') {
      if (p.fixedAnnual) {
        current = p.fixedAnnual;
        currentLabel = 'Current fixed pay';
      } else if (p.currentCtc) {
        current = p.currentCtc;
        currentLabel = 'Current CTC (fixed pay not entered)';
        assumptions.push('Fixed pay is not entered, so the change is measured against your total CTC.');
      }
    } else {
      current = p.currentCtc;
    }
    if (current) (p.confirmed ? verified : assumptions).push(`${currentLabel}: ${fmtLpa(current)}${p.confirmed ? ' (confirmed by you)' : ' (not yet confirmed)'}`);
    if (years !== null) (p.confirmed ? verified : assumptions).push(`Experience: ${years} years${p.confirmed ? '' : ' (not yet confirmed)'}`);
  }
  if (!p) reasons.push('Add your salary profile.');
  else if (!current) reasons.push('Enter your current CTC in My Profile.');

  const roles = input.roles ?? [];
  const { used, excluded } = selectComparable(input.benchmarks, { years, locations, salaryType: input.salaryType, today: input.today, roles });
  const market = marketRange(used);
  if (!market) {
    const forRoles = roles.length ? ` for ${roles.map((r) => MARKET_ROLE_LABELS[r]).join(' / ')}` : '';
    reasons.push(
      `Only ${used.length} comparable ${salaryLabel(input.salaryType).toLowerCase()} benchmark${used.length === 1 ? '' : 's'}${forRoles} from the last ${BENCHMARK_MAX_AGE_DAYS} days; at least ${MIN_BENCHMARKS} are needed.`,
    );
  }

  const base: ScenarioResult = {
    status: 'insufficient',
    reasons,
    salaryType: input.salaryType,
    roles,
    current,
    currentLabel,
    market,
    used: used.map((b) => b.id),
    excluded,
    scenarios: [],
    manualTarget: null,
    verified,
    assumptions,
  };
  if (!market) return base;

  const aging = used.filter((b) => benchmarkFreshness(b.retrievedDate, input.today) === 'aging').length;
  const sources = [...new Set(used.map((b) => salaryLabel(b.source)))].join(', ');
  const common = [`Median across ${market.count} comparable benchmarks (${sources})`];
  if (aging) assumptions.push(`${aging} benchmark${aging === 1 ? ' is' : 's are'} 6–12 months old; pay may have moved since.`);
  const lowConf = used.filter((b) => b.confidence === 'low').length;
  if (lowConf) assumptions.push(`${lowConf} benchmark${lowConf === 1 ? ' is' : 's are'} marked low confidence.`);

  const activeOffers = input.offers.filter((o) => (ACTIVE_OFFER_STATUSES as readonly string[]).includes(o.status));
  const offerValue = (o: (typeof activeOffers)[number]) => (input.salaryType === 'fixed' ? o.fixedAnnual : o.fixedAnnual + (o.variableAnnual ?? 0));
  const bestOffer = activeOffers.length ? activeOffers.reduce((a, b) => (offerValue(b) > offerValue(a) ? b : a)) : null;

  const r = input.readiness;
  const readinessNote =
    r.interviewAttempts >= 3 && r.interviewAvg !== null
      ? `Recent interview assessments average ${r.interviewAvg}% over ${r.interviewAttempts} attempts`
      : 'Fewer than 3 recent interview assessments, so interview performance is not assessed';
  const coreNote = r.coreEvidence !== null ? `${r.coreEvidence} of ${r.coreTotal} core backend skills have employer evidence on your resume` : 'Resume not analysed yet';

  const mk = (key: Scenario['key'], label: string, annual: number, evidence: string[], extra: string[] = []): Scenario => {
    const m = compensationMath({ current, expected: annual });
    return {
      key,
      label,
      annual,
      pct: m.pct,
      annualDiff: m.annualDiff,
      monthlyGross: m.monthlyGross,
      belowCurrent: current !== null && annual < current,
      evidence,
      assumptions: extra,
    };
  };

  let conservative = market.low;
  const consEvidence = [...common, `Lower end of the comparable range: ${fmtLpa(market.low)}`];
  if (bestOffer && offerValue(bestOffer) > conservative) {
    conservative = offerValue(bestOffer);
    consEvidence.push(`Raised to your active ${bestOffer.company} offer (${fmtLpa(conservative)}), which you already hold`);
  }
  const scenarios = [
    mk('conservative', 'Conservative', conservative, consEvidence, p?.minAcceptable && conservative < p.minAcceptable ? ['Below your minimum acceptable salary'] : []),
    mk('target', 'Target', Math.max(conservative, market.mid), [...common, `Middle of the comparable range: ${fmtLpa(market.mid)}`, coreNote]),
    mk('stretch', 'Stretch', Math.max(conservative, market.high), [...common, `Upper end of the comparable range: ${fmtLpa(market.high)}`, readinessNote], [
      'Usually needs strong interview results and evidence of production ownership; treat as an ambitious ask, not an expectation.',
    ]),
  ];

  let manualTarget: ScenarioResult['manualTarget'] = null;
  // A CTC target is a total-cash figure, so it is only placed against total-cash benchmarks.
  if (p?.targetCtc && input.salaryType === 'total_cash') {
    const position =
      p.targetCtc < market.low
        ? 'below the comparable range'
        : p.targetCtc <= market.mid
          ? 'within the lower half of the comparable range'
          : p.targetCtc <= market.high
            ? 'within the upper half of the comparable range'
            : 'above the comparable range';
    manualTarget = { annual: p.targetCtc, pct: pctIncrease(current, p.targetCtc), position };
  }

  return { ...base, status: current ? 'ok' : 'insufficient', scenarios, manualTarget };
}

// ---------- Offers ----------
export type OfferLike = {
  fixedAnnual: number;
  variableAnnual?: number | null;
  joiningBonus?: number | null;
  joiningBonusClawback?: string | null;
  retentionBonus?: number | null;
  retentionAfterMonths?: number | null;
  equityAnnualValue?: number | null;
  vestingSchedule?: string | null;
  expiryDate?: string | null;
  status?: string;
};

export type OfferYearOne = {
  guaranteed: number;
  conditional: number;
  equity: number;
  quotedCtc: number;
  notes: string[];
};

/** Guaranteed first-year cash is kept apart from pay that depends on performance, tenure or valuation. */
export function offerFirstYear(o: OfferLike): OfferYearOne {
  const notes: string[] = [];
  const variable = o.variableAnnual ?? 0;
  const joining = o.joiningBonus ?? 0;
  const retention = o.retentionBonus ?? 0;
  const equity = o.equityAnnualValue ?? 0;
  let conditional = variable;
  if (joining && o.joiningBonusClawback) notes.push(`Joining bonus can be clawed back: ${o.joiningBonusClawback}`);
  if (retention) {
    if (o.retentionAfterMonths != null && o.retentionAfterMonths <= 12) conditional += retention;
    else notes.push('Retention bonus is paid after the first year, so it is excluded from year-one figures');
  }
  if (variable) notes.push('Variable pay depends on performance and company payout; it is not guaranteed');
  if (equity) notes.push(`Equity is an estimate${o.vestingSchedule ? ` (vesting: ${o.vestingSchedule})` : ''} and may be illiquid`);
  return { guaranteed: o.fixedAnnual + joining, conditional, equity, quotedCtc: o.fixedAnnual + variable, notes };
}

export function offerFlags(o: OfferLike, today: string): { pros: string[]; cons: string[] } {
  const pros: string[] = [];
  const cons: string[] = [];
  const quoted = o.fixedAnnual + (o.variableAnnual ?? 0);
  const variableShare = quoted ? (o.variableAnnual ?? 0) / quoted : 0;
  if (variableShare >= 0.2) cons.push(`${Math.round(variableShare * 100)}% of the quoted CTC is variable`);
  else if (quoted) pros.push(`${Math.round((1 - variableShare) * 100)}% of the quoted CTC is fixed`);
  if (o.joiningBonus && !o.joiningBonusClawback) pros.push('Joining bonus with no clawback recorded');
  if (o.expiryDate) {
    const left = daysBetween(today, o.expiryDate);
    if (left < 0) cons.push('Offer expiry date has passed');
    else if (left <= 3) cons.push(`Expires in ${left} day${left === 1 ? '' : 's'}`);
  }
  return { pros, cons };
}

// ---------- Resume & job-description analysis ----------
export type SkillDef = { key: string; label: string; group: string; core: boolean; re: RegExp };

export const SKILL_CATALOG: SkillDef[] = [
  { key: 'nodejs', label: 'Node.js', group: 'Runtime', core: true, re: /\bnode(\.?js)?\b/i },
  { key: 'typescript', label: 'TypeScript', group: 'Language', core: true, re: /\btypescript\b/i },
  { key: 'javascript', label: 'JavaScript', group: 'Language', core: false, re: /\bjavascript\b|\bes6\b/i },
  { key: 'express', label: 'Express.js', group: 'Framework', core: true, re: /\bexpress(\.?js)?\b/i },
  { key: 'nestjs', label: 'NestJS', group: 'Framework', core: false, re: /\bnest\.?js\b/i },
  { key: 'mongodb', label: 'MongoDB', group: 'Database', core: true, re: /\bmongo(db)?\b|\bmongoose\b/i },
  { key: 'postgresql', label: 'PostgreSQL', group: 'Database', core: true, re: /\bpostgre(s|sql)?\b|\bpsql\b/i },
  { key: 'mysql', label: 'MySQL', group: 'Database', core: false, re: /\bmysql\b/i },
  { key: 'redis', label: 'Redis', group: 'Caching', core: true, re: /\bredis\b/i },
  { key: 'rabbitmq', label: 'RabbitMQ', group: 'Messaging', core: true, re: /\brabbit\s?mq\b/i },
  { key: 'kafka', label: 'Kafka', group: 'Messaging', core: false, re: /\bkafka\b/i },
  { key: 'socketio', label: 'Socket.IO', group: 'Realtime', core: true, re: /\bsocket\.?io\b|\bwebsockets?\b/i },
  { key: 'rest', label: 'REST APIs', group: 'API', core: true, re: /\brest(ful)?\b(\s*apis?)?/i },
  { key: 'graphql', label: 'GraphQL', group: 'API', core: false, re: /\bgraphql\b/i },
  { key: 'jwt', label: 'JWT', group: 'Security', core: true, re: /\bjwt\b|json web token/i },
  { key: 'rbac', label: 'RBAC', group: 'Security', core: true, re: /\brbac\b|role[-\s]based access/i },
  { key: 'testing', label: 'Jest / Vitest', group: 'Testing', core: true, re: /\bjest\b|\bvitest\b|\bmocha\b|\bsupertest\b/i },
  { key: 'docker', label: 'Docker', group: 'DevOps', core: true, re: /\bdocker\b|\bcontaineri[sz]/i },
  { key: 'kubernetes', label: 'Kubernetes', group: 'DevOps', core: false, re: /\bkubernetes\b|\bk8s\b/i },
  { key: 'cicd', label: 'CI/CD', group: 'DevOps', core: false, re: /\bci\s?\/\s?cd\b|github actions|jenkins|gitlab ci/i },
  { key: 'aws', label: 'AWS', group: 'Cloud', core: true, re: /\baws\b|\bec2\b|\bs3\b|\blambda\b|amazon web services/i },
  { key: 'gcp', label: 'GCP', group: 'Cloud', core: false, re: /\bgcp\b|google cloud/i },
  { key: 'azure', label: 'Azure', group: 'Cloud', core: false, re: /\bazure\b/i },
  { key: 'microservices', label: 'Microservices', group: 'Architecture', core: false, re: /\bmicro[-\s]?services?\b/i },
  { key: 'system_design', label: 'System design', group: 'Architecture', core: false, re: /\bsystem design\b|\bhigh[-\s]level design\b|\bhld\b|\blld\b/i },
];
export const CORE_SKILLS = SKILL_CATALOG.filter((s) => s.core);
export const skillByKey = (key: string) => SKILL_CATALOG.find((s) => s.key === key);

export type Section = 'experience' | 'projects' | 'skills' | 'education' | 'summary' | 'other';
const HEADINGS: [RegExp, Section][] = [
  [/^(work|professional|employment|industry)?\s*(experience|history|employment)( history)?$/i, 'experience'],
  [/^(personal|academic|side|key|selected|notable)?\s*projects?$/i, 'projects'],
  [/^(technical|core|key)?\s*(skills|technologies|tech stack|competencies)( summary)?$/i, 'skills'],
  [/^(education|academics|qualifications?)$/i, 'education'],
  [/^(summary|profile|professional summary|objective|about me|career objective)$/i, 'summary'],
  [/^(certifications?|achievements|awards|publications|languages|interests|hobbies)$/i, 'other'],
];

export function splitSections(text: string): { section: Section; line: string }[] {
  let section: Section = 'summary';
  const out: { section: Section; line: string }[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/\s+/g, ' ').trim();
    if (!line) continue;
    const head = line.replace(/[:\-–—|•]+$/, '').trim();
    if (head.length <= 40) {
      const hit = HEADINGS.find(([re]) => re.test(head));
      if (hit) {
        section = hit[1];
        continue;
      }
    }
    out.push({ section, line });
  }
  return out;
}

export type Evidence = 'employer' | 'project' | 'listed';
export type SkillFinding = { key: string; label: string; group: string; core: boolean; evidence: Evidence; snippet: string | null };

const SIGNALS: Record<string, { label: string; re: RegExp }> = {
  production: { label: 'Production responsibilities', re: /\b(production|deployed|go-?live|on-?call|incidents?|uptime|sla|live users|customers)\b/i },
  performance: {
    label: 'Performance optimisation',
    re: /\b(optimi[sz]\w*|reduc\w*|improv\w*|speed(ed)? up|tun(ed|ing))\b.{0,60}\b(latency|response time|performance|quer(y|ies)|throughput|load time|memory|cpu)\b/i,
  },
  systemDesign: { label: 'System design exposure', re: /\b(architect\w*|scalab\w*|distributed|event[-\s]driven|message queue|caching layer|microservices?|load balanc\w*|sharding|high availability)\b/i },
  testing: { label: 'Testing practice', re: /\b(unit tests?|integration tests?|e2e|end-to-end tests?|test coverage|tdd|jest|vitest|mocha|supertest)\b/i },
  cloudDevops: { label: 'Cloud & DevOps', re: /\b(aws|ec2|s3|lambda|docker|kubernetes|ci\s?\/\s?cd|github actions|jenkins|gcp|azure|nginx|pm2)\b/i },
  leadership: { label: 'Leadership & ownership', re: /\b(led|lead(ing)?|owned|ownership|mentor\w*|spearhead\w*|drove|managed a team|coordinated|end-to-end ownership)\b/i },
};
export type SignalKey = keyof typeof SIGNALS;
export const SIGNAL_LABELS: Record<string, string> = Object.fromEntries(Object.entries(SIGNALS).map(([k, v]) => [k, v.label]));

const MONTHS = 'jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec';
const RANGE_RE = new RegExp(
  `\\b(${MONTHS})[a-z]*\\.?\\s*'?(\\d{2,4})\\s*(?:-|–|—|to)\\s*(?:(present|current|now|till date|date)|(${MONTHS})[a-z]*\\.?\\s*'?(\\d{2,4}))`,
  'gi',
);
const monthIndex = (m: string) => ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'].indexOf(m.slice(0, 3).toLowerCase());
const fullYear = (y: string) => (y.length === 2 ? 2000 + Number(y) : Number(y));

/** Months covered by dated ranges in the experience section, with overlaps merged. */
export function experienceFromRanges(lines: string[], today: string): { years: number | null; ranges: number } {
  const [ty, tm] = today.split('-').map(Number);
  const spans: [number, number][] = [];
  for (const line of lines) {
    for (const m of line.matchAll(RANGE_RE)) {
      const start = fullYear(m[2]) * 12 + monthIndex(m[1]);
      const end = m[3] ? ty * 12 + (tm - 1) : fullYear(m[5]) * 12 + monthIndex(m[4]);
      if (Number.isFinite(start) && Number.isFinite(end) && end >= start && start > 1970 * 12) spans.push([start, end + 1]);
    }
  }
  if (!spans.length) return { years: null, ranges: 0 };
  spans.sort((a, b) => a[0] - b[0]);
  let total = 0;
  let [cs, ce] = spans[0];
  for (const [s, e] of spans.slice(1)) {
    if (s <= ce) ce = Math.max(ce, e);
    else {
      total += ce - cs;
      [cs, ce] = [s, e];
    }
  }
  total += ce - cs;
  return { years: round1(total / 12), ranges: spans.length };
}

export type ResumeAnalysis = {
  version: 1;
  skills: SkillFinding[];
  missingCore: { key: string; label: string }[];
  signals: Record<string, { label: string; found: boolean; employer: boolean; snippets: string[] }>;
  experience: { statedYears: number | null; rangeYears: number | null; ranges: number };
  alignment: { role: string; coreTotal: number; employer: number; projectOnly: number; listedOnly: number; missing: number };
  levels: string[];
  priorities: { key: string; title: string; reason: string }[];
  sectionsFound: Section[];
};

const clip = (s: string, n = 180) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

export function relevantLevels(years: number | null): string[] {
  if (years === null) return ['Add your experience to see typical levels'];
  if (years < 1) return ['Trainee / Associate Software Engineer', 'SDE-1 (entry)'];
  if (years < 3) return ['SDE-1 / Software Engineer', 'Backend Developer'];
  if (years < 5) return ['SDE-1 (senior band) or SDE-2 at product companies', 'Senior Software Engineer at many service companies', 'Backend Engineer II'];
  if (years < 8) return ['SDE-2 / Senior Backend Engineer', 'Senior Software Engineer'];
  return ['Senior / Staff Engineer', 'Tech Lead'];
}

/** Keyword evidence only: a skill is "employer" evidence when it appears under work experience, never from projects. */
export function analyzeResume(text: string, today: string): ResumeAnalysis {
  const lines = splitSections(text);
  const sectionsFound = [...new Set(lines.map((l) => l.section))];
  const hasStructure = sectionsFound.includes('experience');
  const skills: SkillFinding[] = [];
  for (const def of SKILL_CATALOG) {
    const hits = lines.filter((l) => def.re.test(l.line));
    if (!hits.length) continue;
    const exp = hits.find((h) => h.section === 'experience');
    const proj = hits.find((h) => h.section === 'projects');
    const evidence: Evidence = exp ? 'employer' : proj ? 'project' : 'listed';
    const pick = exp ?? proj ?? hits[0];
    skills.push({ key: def.key, label: def.label, group: def.group, core: def.core, evidence, snippet: clip(pick.line) });
  }
  const found = new Set(skills.map((s) => s.key));
  const missingCore = CORE_SKILLS.filter((s) => !found.has(s.key)).map((s) => ({ key: s.key, label: s.label }));

  const signals: ResumeAnalysis['signals'] = {};
  for (const [key, def] of Object.entries(SIGNALS)) {
    const hits = lines.filter((l) => def.re.test(l.line));
    signals[key] = {
      label: def.label,
      found: hits.length > 0,
      employer: hits.some((h) => h.section === 'experience'),
      snippets: hits.slice(0, 3).map((h) => clip(h.line)),
    };
  }

  const stated = [...text.matchAll(/(\d{1,2}(?:\.\d)?)\s*\+?\s*(?:years|yrs)\b/gi)].map((m) => Number(m[1])).filter((n) => n > 0 && n < 45);
  const statedYears = stated.length ? Math.max(...stated) : null;
  const expLines = lines.filter((l) => l.section === 'experience').map((l) => l.line);
  const ranged = experienceFromRanges(expLines.length ? expLines : lines.map((l) => l.line), today);

  const core = skills.filter((s) => s.core);
  const alignment = {
    role: 'Backend Engineer (Node.js)',
    coreTotal: CORE_SKILLS.length,
    employer: core.filter((s) => s.evidence === 'employer').length,
    projectOnly: core.filter((s) => s.evidence === 'project').length,
    listedOnly: core.filter((s) => s.evidence === 'listed').length,
    missing: missingCore.length,
  };

  const priorities: ResumeAnalysis['priorities'] = [];
  for (const m of missingCore) priorities.push({ key: m.key, title: m.label, reason: 'Core backend skill not found on your resume' });
  for (const s of core.filter((x) => x.evidence !== 'employer')) {
    priorities.push({
      key: s.key,
      title: s.label,
      reason: s.evidence === 'project' ? 'Only shown in projects, not employer work' : 'Listed as a skill without a described use',
    });
  }
  for (const [key, sig] of Object.entries(signals)) {
    if (!sig.employer) priorities.push({ key: `signal:${key}`, title: sig.label, reason: sig.found ? 'Mentioned, but not under work experience' : 'No evidence found on your resume' });
  }
  if (!hasStructure) priorities.unshift({ key: 'structure', title: 'Resume structure', reason: 'No "Experience" heading was detected, so employer evidence could not be separated' });

  return {
    version: 1,
    skills,
    missingCore,
    signals,
    experience: { statedYears, rangeYears: ranged.years, ranges: ranged.ranges },
    alignment,
    levels: relevantLevels(ranged.years ?? statedYears),
    priorities: priorities.slice(0, 12),
    sectionsFound,
  };
}

/** Share of saved job descriptions that mention each catalogue skill. */
export function skillDemand(descriptions: string[]): { key: string; label: string; count: number; pct: number }[] {
  if (!descriptions.length) return [];
  return SKILL_CATALOG.map((s) => {
    const count = descriptions.filter((d) => s.re.test(d)).length;
    return { key: s.key, label: s.label, count, pct: Math.round((count / descriptions.length) * 100) };
  })
    .filter((s) => s.count > 0)
    .sort((a, b) => b.count - a.count);
}
