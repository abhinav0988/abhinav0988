import type { CareScheduleItem } from '@progressstack/shared';
import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { ScheduleKind, ScheduleState, ScheduleTemplateKey, Task } from '@progressstack/shared';
import { api } from '@/lib/api';
import { useInvalidate } from '@/lib/queries';

export type ScheduleItem = Task & {
  kind: ScheduleKind;
  state: ScheduleState;
  overdue: boolean;
  liveMin: number;
  targetTitle: string | null;
  topicName: string | null;
};

export type Template = {
  workStart: string | null;
  workEnd: string | null;
  commuteMin: number;
  studyStart: string;
  studyEnd: string;
  maxTasks: number;
  studyTargetMin: number;
  blocks: { start: string; end: string; label: string }[];
};

export type ScheduleSettings = {
  autoRecover: boolean;
  templates: Record<ScheduleTemplateKey, Template>;
  dayMap: ScheduleTemplateKey[];
  overrides: Record<string, ScheduleTemplateKey>;
};

export type DayInfo = Template & { date: string; template: ScheduleTemplateKey };
export type TimedEntry = { id: string; date: string; time: string; at: number };

export type ItemsResponse = {
  care?: CareScheduleItem[];
  today: string;
  nowMinutes: number;
  timezone: string;
  items: ScheduleItem[];
  interviews: (TimedEntry & { round: string; status: string; company: string; role: string; durationMin: number | null })[];
  events: (TimedEntry & { title: string; type: string; endsAt: number | null })[];
  days: DayInfo[];
  overdueTotal: number;
};

export type Proposal = { taskId: string; title: string; fromDate: string | null; date: string | null; time: string | null; template: string | null; reason: string };

export type MissedResponse = {
  today: string;
  items: ScheduleItem[];
  proposals: Proposal[];
  autoRecover: boolean;
  report: { rescheduledLast7: number; skippedLast7: number; currentlyMissed: number; overdue: number; repeated: number; byKind: Record<string, number> };
};

export type Recurrence = {
  id: string;
  title: string;
  category: string;
  priority: string | null;
  daysOfWeek: number[];
  startTime: string;
  durationMin: number;
  startDate: string;
  endDate: string | null;
  targetId: string | null;
  studyTopicId: string | null;
  notes: string | null;
  reminderMin: number | null;
  active: boolean;
  generatedUntil: string | null;
};

export type PlanSummary = {
  id: string;
  totalTasks: number;
  completed: number;
  inProgress: number;
  pending: number;
  missed: number;
  skipped: number;
  revisionSessions: number;
  plannedMin: number;
  actualMin: number;
  completionPct: number;
  totalDays: number;
  dayIndex: number | null;
  daysRemaining: number | null;
  completedDays: number;
  partialDays: number;
  missedDays: number;
  upcomingDays: number;
  current: { id: string; title: string; date: string } | null;
  next: { id: string; title: string; date: string } | null;
  startDate: string | null;
  targetDate: string | null;
  status: string;
};

export type GoalPlan = PlanSummary & { title: string; category: string; type: string; targetValue: number; currentValue: number; autoTrack: boolean };
export type TopicPlan = PlanSummary & { name: string; category: string; milestonesTotal: number; milestonesDone: number; loggedMin: number; estimatedHours: number | null };

export type PlanDay = {
  date: string;
  total: number;
  completed: number;
  missed: number;
  open: number;
  status: 'completed' | 'partial' | 'missed' | 'upcoming' | 'today' | 'skipped';
  tasks: { id: string; title: string; state: ScheduleState; kind: ScheduleKind; dueTime: string | null; liveMin: number }[];
};

type Trend = { week: string; avg: number; n: number }[] | null;

export type Insights = {
  today: string;
  weakPoints: {
    total: number;
    active: number;
    improving: number;
    resolved: number;
    pendingReassessments: number;
    upcomingRevisions: { id: string; title: string; date: string; time: string | null }[];
    reviseNext: { id: string; title: string; priority: string | null; nextReviewDate: string | null; status: string } | null;
    improvement: { id: string; title: string; first: number; last: number; n: number }[];
  };
  communication: {
    planned: number;
    completed: number;
    missed: number;
    taskMinutes: number;
    entryMinutes: number;
    entriesPracticed: number;
    recentAssessments: { id: string; concept: string; score: number; createdAt: number }[];
    trend: Trend;
    next: ScheduleItem | null;
  };
  interview: {
    upcomingInterviews: { id: string; date: string; time: string; round: string; company: string; role: string }[];
    nextMock: ScheduleItem | null;
    completedMocks30: number;
    pendingMocks: number;
    needsRevision: { id: string; question: string; concept: string; score: number; weakPointId: string | null }[];
    readiness: { avgScore: number; attempts: number; passRate: number } | null;
    trend: Trend;
  };
};

export type Report = {
  period: 'week' | 'month';
  from: string;
  to: string;
  today: string;
  scheduled: number;
  completed: number;
  missed: number;
  skipped: number;
  completionRate: number | null;
  plannedStudyMin: number;
  actualStudyMin: number;
  completedStudyMin: number;
  dsaCompleted: number;
  dsaScheduled: number;
  mocksCompleted: number;
  englishMin: number;
  assessments: number;
  interviewAvg: number | null;
  studyConsistency: { activeDays: number; elapsedDays: number; pct: number } | null;
  topicsCovered: number;
  byKind: Record<string, { scheduled: number; completed: number; missed: number }>;
  attention: { kind: string; scheduled: number; completed: number; missed: number }[];
  daily: {
    date: string;
    scheduled: number;
    completed: number;
    missed: number;
    plannedStudyMin: number;
    actualStudyMin: number;
    completedStudyMin: number;
    englishMin: number;
  }[];
  goals: { id: string; title: string; type: string; currentValue: number; targetValue: number; pct: number }[];
};

type ReviewTask = { id: string; title: string; kind: ScheduleKind; state: ScheduleState; liveMin: number; skipReason: string | null };
export type Review = {
  date: string;
  title: string;
  entryId: string | null;
  completed: ReviewTask[];
  pending: ReviewTask[];
  missed: ReviewTask[];
  skipped: ReviewTask[];
  studyMin: number;
  tomorrowPriorities: ReviewTask[];
};

export type Conflicts = { template: ScheduleTemplateKey; conflicts: { kind: 'office' | 'block' | 'task'; label: string }[] };

const opts = { placeholderData: keepPreviousData, refetchOnWindowFocus: true } as const;

export const useScheduleItems = (from: string, to: string, filters: Record<string, string | undefined> = {}, enabled = true) =>
  useQuery({
    queryKey: ['schedule', 'items', from, to, filters],
    queryFn: () => api.get<ItemsResponse>('/schedule/items', { from, to, ...filters }),
    enabled,
    ...opts,
  });

export const useMissed = () => useQuery({ queryKey: ['schedule', 'missed'], queryFn: () => api.get<MissedResponse>('/schedule/missed'), ...opts });
export const useSettings = () => useQuery({ queryKey: ['schedule', 'settings'], queryFn: () => api.get<ScheduleSettings>('/schedule/settings') });
export const useRecurrences = () =>
  useQuery({ queryKey: ['schedule', 'recurrences'], queryFn: () => api.get<{ items: Recurrence[] }>('/schedule/recurrences') });
export const usePlans = () =>
  useQuery({ queryKey: ['schedule', 'plans'], queryFn: () => api.get<{ today: string; goals: GoalPlan[]; topics: TopicPlan[] }>('/schedule/plans'), ...opts });
export const usePlanDays = (type: 'target' | 'topic', id: string | null) =>
  useQuery({
    queryKey: ['schedule', 'plan-days', type, id],
    queryFn: () => api.get<{ today: string; days: PlanDay[] }>(`/schedule/plans/${type}/${id}/days`),
    enabled: Boolean(id),
  });
export const useInsights = () => useQuery({ queryKey: ['schedule', 'insights'], queryFn: () => api.get<Insights>('/schedule/insights'), ...opts });
export const useReport = (period: 'week' | 'month', date: string) =>
  useQuery({ queryKey: ['schedule', 'report', period, date], queryFn: () => api.get<Report>('/schedule/report', { period, date }), ...opts });
export const useReview = (date: string) => useQuery({ queryKey: ['schedule', 'review', date], queryFn: () => api.get<Review>('/schedule/review', { date }) });

export const checkConflicts = (body: { date: string; time: string; durationMin: number; excludeTaskId?: string | null }) =>
  api.post<Conflicts>('/schedule/check', body);

export const weekendProposals = () => api.get<MissedResponse>('/schedule/missed', { weekendOnly: 1 });

/** Every schedule write touches tasks, goals and topics, so they refresh together. */
function useScheduleMutation<V, R>(fn: (v: V) => Promise<R>, success?: string | ((r: R, v: V) => string | null)) {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: fn,
    onSuccess: (r, v) => {
      invalidate('tasks', 'targets', 'study-topics', 'journal');
      const msg = typeof success === 'function' ? success(r, v) : success;
      if (msg) toast.success(msg);
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export type ActionInput = { id: string; action: string; reason?: string; date?: string; time?: string | null; notes?: string | null };
const ACTION_TOAST: Record<string, string> = {
  start: 'Timer started',
  resume: 'Timer resumed',
  pause: 'Paused',
  complete: 'Marked complete',
  skip: 'Skipped',
  cancel: 'Cancelled',
  reopen: 'Reopened',
  reschedule: 'Rescheduled',
  notes: 'Notes saved',
};
export const useTaskAction = () =>
  useScheduleMutation(
    ({ id, ...body }: ActionInput) => api.post<ScheduleItem>(`/schedule/tasks/${id}/action`, body),
    (_r, v) => ACTION_TOAST[v.action] ?? null,
  );

export const useApplyRecovery = () =>
  useScheduleMutation(
    (items: { taskId: string; date: string; time?: string | null }[]) => api.post<{ applied: number; skipped: string[] }>('/schedule/recovery/apply', { items }),
    (r) => (r.applied ? `Rescheduled ${r.applied} task${r.applied === 1 ? '' : 's'}` : 'Nothing to reschedule'),
  );

export const useSaveSettings = () => useScheduleMutation((s: ScheduleSettings) => api.put<ScheduleSettings>('/schedule/settings', s), 'Routine saved');

export const useSaveRecurrence = () =>
  useScheduleMutation(
    ({ id, data }: { id?: string; data: Record<string, unknown> }) =>
      id ? api.patch<Recurrence & { generated: number }>(`/schedule/recurrences/${id}`, data) : api.post<Recurrence & { generated: number }>('/schedule/recurrences', data),
    (r) => `Saved. ${r.generated} upcoming occurrence${r.generated === 1 ? '' : 's'} scheduled`,
  );

export const useDeleteRecurrence = () =>
  useScheduleMutation(({ id, removeFuture }: { id: string; removeFuture: boolean }) => api.del(`/schedule/recurrences/${id}${removeFuture ? '?removeFuture=1' : ''}`), 'Recurring schedule deleted');

export const useLinkTopicRange = () =>
  useScheduleMutation((id: string) => api.post<{ linked: number }>(`/schedule/plans/topics/${id}/link-range`), (r) => `Linked ${r.linked} task${r.linked === 1 ? '' : 's'}`);
