import type { CareScheduleItem } from '@progressstack/shared';
import type { ScheduleKind, ScheduleState, ScheduleTemplateKey, Task } from '@progressstack/shared';

/** Response shapes of `/api/schedule/*` (mirrors apps/web/src/features/schedule/api.ts). */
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
type TimedEntry = { id: string; date: string; time: string; at: number };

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
export type PlansResponse = { today: string; goals: GoalPlan[]; topics: TopicPlan[] };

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
  daily: { date: string; scheduled: number; completed: number; missed: number; plannedStudyMin: number; actualStudyMin: number; completedStudyMin: number; englishMin: number }[];
  goals: { id: string; title: string; type: string; currentValue: number; targetValue: number; pct: number }[];
};

export type ReviewTask = { id: string; title: string; kind: ScheduleKind; state: ScheduleState; liveMin: number; skipReason: string | null };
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

export type ActionInput = { id: string; action: string; reason?: string; date?: string; time?: string | null; notes?: string | null };
