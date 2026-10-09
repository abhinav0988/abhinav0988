import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { AttemptComparison, Evaluation, Exclusion, Freshness, MarketRange, MarketRole, NegotiationScenarioKey, OfferYearOne, ResumeAnalysis, SalaryType, Scenario } from '@progressstack/shared';
import { api } from '@/lib/api';
import { useInvalidate } from '@/lib/queries';

export type SalaryProfile = {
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

export type Benchmark = {
  id: string;
  source: string;
  sourceUrl: string | null;
  retrievedDate: string;
  periodLabel: string | null;
  salaryType: SalaryType;
  role: string;
  company: string | null;
  companyType: string | null;
  location: string;
  experienceMin: number | null;
  experienceMax: number | null;
  level: string | null;
  specialization: string | null;
  minAnnual: number | null;
  medianAnnual: number | null;
  maxAnnual: number | null;
  sampleSize: number | null;
  confidence: string;
  limitations: string | null;
  notes: string | null;
  freshness: Freshness;
};

export type Engine = {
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

export type Summary = {
  today: string;
  profile: SalaryProfile | null;
  engine: Engine;
  offers: { active: number; total: number };
  readiness: { done: number; total: number; items: { key: string; label: string; done: boolean; detail: string }[] };
  latestBenchmarks: Benchmark[];
  benchmarkCount: number;
  negotiations: Negotiation[];
  demand: { posts: number; skills: { key: string; label: string; count: number; pct: number }[] };
  resume: { id: string; fileName: string | null; createdAt: number; alignment: ResumeAnalysis['alignment'] } | null;
  practice: { scenariosPracticed: number; attempts: number; strongScenarios: number };
};

export type Offer = {
  id: string;
  applicationId: string | null;
  company: string;
  role: string;
  location: string | null;
  workMode: string | null;
  fixedAnnual: number;
  variableAnnual: number | null;
  joiningBonus: number | null;
  joiningBonusClawback: string | null;
  retentionBonus: number | null;
  retentionAfterMonths: number | null;
  equityAnnualValue: number | null;
  equityNotes: string | null;
  vestingSchedule: string | null;
  benefits: string | null;
  joiningConstraints: string | null;
  wlbNotes: string | null;
  expiryDate: string | null;
  status: string;
  pros: string[] | null;
  cons: string[] | null;
  notes: string | null;
  yearOne: OfferYearOne;
  flags: { pros: string[]; cons: string[] };
  application: { status: string; role: string; company: string } | null;
};

export type Negotiation = {
  id: string;
  company: string;
  applicationId?: string | null;
  offerId?: string | null;
  recruiterName?: string | null;
  discussionDate: string;
  initialExpectation: number | null;
  companyBudget?: number | null;
  firstOffer: number | null;
  counterOffer: number | null;
  finalOffer: number | null;
  nextFollowUp: string | null;
  followUpTaskId?: string | null;
  outcome: string;
  notes?: string | null;
  application?: { status: string; role: string; company: string } | null;
};

export type JobPost = {
  id: string;
  company: string | null;
  role: string;
  url: string | null;
  location: string | null;
  retrievedDate: string;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryType: string | null;
  description: string;
  applicationId: string | null;
  skills: string[];
};

export type SkillWithAssessment = ResumeAnalysis['skills'][number] & { assessed: { attempts: number; avg: number } | null };
export type ResumeResponse = {
  resume: {
    id: string;
    fileName: string | null;
    fileSize: number | null;
    fileKey: string | null;
    createdAt: number;
    analysis: Omit<ResumeAnalysis, 'skills'> & { skills: SkillWithAssessment[] };
    needsAssessment: { key: string; label: string; assessed: { attempts: number; avg: number } | null }[];
  } | null;
  history: { id: string; fileName: string | null; fileSize: number | null; createdAt: number }[];
};

export type ScenarioInfo = { key: NegotiationScenarioKey; title: string; summary: string; questions: [string, string]; why: string; hindi: string };
export type ScenariosResponse = {
  items: ScenarioInfo[];
  context: { hasProfile: boolean; confirmed: boolean; hasResume: boolean; activeOffers: number; benchmarkCount: number };
};
export type PracticeResult = Evaluation & { id: string; comparison: AttemptComparison | null; assessmentId: string | null; weakPointId: string | null };
export type PracticeHistory = {
  items: { id: string; scenario: NegotiationScenarioKey; turn: number; question: string; answer: string; overall: number; createdAt: number; feedback: Omit<Evaluation, 'scores'> }[];
  stats: { scenario: NegotiationScenarioKey; attempts: number; best: number; avg: number; lastAt: number }[];
};

export type RoadmapItem = {
  key: string;
  label: string;
  core: boolean;
  demand: { count: number; pct: number } | null;
  evidence: 'employer' | 'project' | 'listed' | 'missing' | null;
  assessed: { attempts: number; avg: number } | null;
  weakPoint: { id: string; title: string; status: string; progress: number } | null;
  tasks: { id: string; title: string; dueDate: string | null; status: string; targetId: string | null }[];
  status: 'strong' | 'needs_assessment' | 'gap';
  reason: string;
  plan: { concept: string; study: string; mock: string; revision: string; reassess: string };
};
export type Roadmap = {
  postsCount: number;
  demandSource: 'job_posts' | 'core';
  hasResume: boolean;
  items: RoadmapItem[];
  goals: { id: string; title: string; status: string }[];
  defaultGoalTitle: string;
};

type List<T> = { items: T[]; total: number };
const opts = { placeholderData: keepPreviousData } as const;

export const useSummary = (type: SalaryType, roles: MarketRole[] = []) =>
  useQuery({
    queryKey: ['salary', 'summary', type, roles.join(',')],
    queryFn: () => api.get<Summary>('/salary/summary', roles.length ? { type, roles: roles.join(',') } : { type }),
    ...opts,
  });
export const useProfile = () =>
  useQuery({
    queryKey: ['salary', 'profile'],
    queryFn: () => api.get<{ profile: SalaryProfile | null; suggestions: { currentTitle: string | null; currentLocation: string | null; experience: string | null } }>('/salary/profile'),
  });
export const useBenchmarks = () => useQuery({ queryKey: ['salary', 'benchmarks'], queryFn: () => api.get<List<Benchmark>>('/salary/benchmarks', { limit: 200 }), ...opts });
export const useOffers = () => useQuery({ queryKey: ['salary', 'offers'], queryFn: () => api.get<List<Offer>>('/salary/offers', { limit: 100 }), ...opts });
export const useNegotiations = () => useQuery({ queryKey: ['salary', 'negotiations'], queryFn: () => api.get<List<Negotiation>>('/salary/negotiations', { limit: 100 }), ...opts });
export const useJobPosts = () => useQuery({ queryKey: ['salary', 'job-posts'], queryFn: () => api.get<List<JobPost>>('/salary/job-posts', { limit: 100 }), ...opts });
export const useResume = () => useQuery({ queryKey: ['salary', 'resume'], queryFn: () => api.get<ResumeResponse>('/salary/resume') });
export const useScenarios = () => useQuery({ queryKey: ['salary', 'scenarios'], queryFn: () => api.get<ScenariosResponse>('/salary/scenarios') });
export const usePracticeHistory = () => useQuery({ queryKey: ['salary', 'practice'], queryFn: () => api.get<PracticeHistory>('/salary/practice'), ...opts });
export const useRoadmap = () => useQuery({ queryKey: ['salary', 'roadmap'], queryFn: () => api.get<Roadmap>('/salary/roadmap'), ...opts });

function useSalaryMutation<V, R>(fn: (v: V) => Promise<R>, success?: string | ((r: R, v: V) => string | null), extra: string[] = []) {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: fn,
    onSuccess: (r, v) => {
      invalidate('salary', ...extra);
      const msg = typeof success === 'function' ? success(r, v) : success;
      if (msg) toast.success(msg);
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export const useSaveProfile = () => useSalaryMutation((data: Record<string, unknown>) => api.put<{ profile: SalaryProfile }>('/salary/profile', data), (r) => (r.profile.confirmed ? 'Profile saved and confirmed' : 'Profile saved as unconfirmed'));

/** Generic save/remove for the CRUD collections under /salary. */
export function useSalaryCrud(path: 'benchmarks' | 'offers' | 'negotiations' | 'job-posts', noun: string) {
  const save = useSalaryMutation(
    ({ id, data }: { id?: string; data: Record<string, unknown> }) => (id ? api.patch(`/salary/${path}/${id}`, data) : api.post(`/salary/${path}`, data)),
    (_r, v) => (v.id ? `${noun} updated` : `${noun} added`),
  );
  const remove = useSalaryMutation((id: string) => api.del(`/salary/${path}/${id}`), `${noun} deleted`);
  return { save, remove };
}

export const useUploadResume = () =>
  useSalaryMutation(
    (input: { file?: File | null; text: string; fileName?: string | null }) => {
      if (input.file) {
        const form = new FormData();
        form.append('file', input.file);
        form.append('text', input.text);
        return api.upload<{ id: string; analysis: ResumeAnalysis }>('/salary/resume', form);
      }
      return api.post<{ id: string; analysis: ResumeAnalysis }>('/salary/resume', { text: input.text, fileName: input.fileName ?? null });
    },
    'Resume analysed',
  );
export const useDeleteResume = () => useSalaryMutation((id: string) => api.del(`/salary/resume/${id}`), 'Resume deleted');

export const usePractice = () =>
  useSalaryMutation(
    (body: { scenario: NegotiationScenarioKey; turn: number; answer: string; track: boolean }) => api.post<PracticeResult>('/salary/practice', body),
    undefined,
    ['weak-points', 'communication', 'tasks', 'targets'],
  );

export const usePlanSkill = () =>
  useSalaryMutation(
    (body: { skill: string; startDate: string; targetId?: string | null; createGoal?: boolean }) =>
      api.post<{ targetId: string; goalCreated: boolean; weakPointId: string; tasks: { id: string; title: string; dueDate: string }[] }>('/salary/roadmap/plan', body),
    (r) => `Added ${r.tasks.length} tasks to My Schedule${r.goalCreated ? ' and created a goal' : ''}`,
    ['tasks', 'targets', 'weak-points'],
  );

export const useFollowUpTask = () =>
  useSalaryMutation((id: string) => api.post<{ taskId: string; dueDate: string }>(`/salary/negotiations/${id}/follow-up-task`), (r) => `Follow-up added to My Schedule for ${r.dueDate}`, ['tasks']);
