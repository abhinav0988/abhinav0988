import type { Benchmark, Engine, Roadmap, ScenariosResponse, SalaryProfile, Summary } from '@/features/salary/api';

/** Test-only fixtures shaped like the real `/salary/*` responses. Values are synthetic, not anyone's data. */
export const profile: SalaryProfile = {
  currentCompany: 'Example Co',
  currentTitle: 'Backend Developer',
  experienceYears: 3,
  currentCtc: 1_000_000,
  fixedAnnual: 900_000,
  variableAnnual: 100_000,
  annualBonus: null,
  otherBenefits: null,
  noticePeriodDays: 60,
  currentLocation: 'Pune',
  preferredLocations: ['Pune'],
  preferredRoles: ['Backend Engineer'],
  minAcceptable: 1_200_000,
  targetCtc: 1_400_000,
  aspirationalCtc: 1_800_000,
  lastIncrementPct: null,
  lastIncrementDate: null,
  expectedJoiningDate: null,
  monthlyDeductions: 5_000,
  confirmed: true,
  confirmedAt: 1_760_000_000_000,
  updatedAt: 1_760_000_000_000,
};

export const benchmark: Benchmark = {
  id: 'b1',
  source: 'glassdoor',
  sourceUrl: 'https://www.glassdoor.co.in/Salaries/index.htm',
  retrievedDate: '2026-09-01',
  periodLabel: 'Last 12 months',
  salaryType: 'total_cash',
  role: 'Node.js Developer',
  company: null,
  companyType: 'product',
  location: 'Pune',
  experienceMin: 2,
  experienceMax: 5,
  level: null,
  specialization: 'Backend',
  minAnnual: 900_000,
  medianAnnual: 1_300_000,
  maxAnnual: 1_800_000,
  sampleSize: 40,
  confidence: 'medium',
  limitations: null,
  notes: null,
  freshness: 'fresh',
};

const engine: Engine = {
  status: 'ok',
  reasons: [],
  salaryType: 'total_cash',
  roles: [],
  current: 1_000_000,
  currentLabel: 'Current CTC',
  market: { low: 900_000, mid: 1_300_000, high: 1_800_000, count: 2 },
  used: ['b1'],
  excluded: [],
  scenarios: [
    { key: 'conservative', label: 'Conservative', annual: 1_200_000, pct: 20, annualDiff: 200_000, monthlyGross: 90_000, belowCurrent: false, evidence: ['Market low'], assumptions: [] },
    { key: 'target', label: 'Target', annual: 1_300_000, pct: 30, annualDiff: 300_000, monthlyGross: 97_500, belowCurrent: false, evidence: ['Market median'], assumptions: [] },
    { key: 'stretch', label: 'Stretch', annual: 1_600_000, pct: 60, annualDiff: 600_000, monthlyGross: 120_000, belowCurrent: false, evidence: ['Upper range'], assumptions: ['Strong interviews'] },
  ],
  manualTarget: null,
  verified: ['Current CTC confirmed'],
  assumptions: [],
};

export const summary: Summary = {
  today: '2026-10-10',
  profile,
  engine,
  offers: { active: 1, total: 2 },
  readiness: { done: 2, total: 5, items: [{ key: 'profile', label: 'Confirm your salary profile', done: true, detail: 'Confirmed' }] },
  latestBenchmarks: [benchmark],
  benchmarkCount: 1,
  negotiations: [],
  demand: { posts: 0, skills: [] },
  resume: null,
  practice: { scenariosPracticed: 0, attempts: 0, strongScenarios: 0 },
};

export const emptySummary: Summary = {
  ...summary,
  profile: null,
  engine: { ...engine, status: 'insufficient', reasons: ['Add at least two benchmarks.'], current: null, market: null, used: [], scenarios: [] },
  offers: { active: 0, total: 0 },
  latestBenchmarks: [],
  benchmarkCount: 0,
};

export const scenarios: ScenariosResponse = {
  items: [
    { key: 'expected_ctc', title: 'What is your expected CTC?', summary: 'Quote a researched range.', questions: ['What is your expected CTC?', 'That is above our budget. Can you reconsider?'], why: 'w', hindi: 'h' },
    { key: 'current_ctc', title: 'What is your current CTC?', summary: 'Answer honestly.', questions: ['What is your current CTC?', 'Can you share payslips?'], why: 'w', hindi: 'h' },
  ] as ScenariosResponse['items'],
  context: { hasProfile: true, confirmed: true, hasResume: false, activeOffers: 0, benchmarkCount: 1 },
};

export const roadmap: Roadmap = {
  postsCount: 0,
  demandSource: 'core',
  hasResume: true,
  items: [
    {
      key: 'redis',
      label: 'Redis caching',
      core: true,
      demand: null,
      evidence: 'missing',
      assessed: null,
      weakPoint: null,
      tasks: [],
      status: 'gap',
      reason: 'Not on your resume',
      plan: { concept: 'Redis caching', study: 'Read the caching patterns', mock: 'Mock quiz', revision: 'Revise notes', reassess: 'Retake quiz' },
    },
  ],
  goals: [],
  defaultGoalTitle: 'Backend salary growth',
};
