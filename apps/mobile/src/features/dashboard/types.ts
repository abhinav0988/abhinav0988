import type { Activity, Target } from '@progressstack/shared';

export type DashTask = { id: string; title: string; category: string | null; priority: string | null; dueTime: string | null; durationMin: number | null; status: string; done: boolean };
export type DashApp = { id: string; role: string; status: string; appliedDate: string | null; companyName: string };
export type DashTopic = {
  id: string;
  name: string;
  category: string;
  status: string;
  estimatedHours: number | null;
  completedMinutes: number;
  milestonesTotal: number;
  milestonesDone: number;
};
export type DashInterview = { id: string; round: string; mode: string; scheduledAt: number; role: string; companyName: string };
export type CatMinutes = { category: string; minutes: number };

/** `GET /dashboard` */
export type DashboardData = {
  today: string;
  kpis: {
    companiesApplied: number;
    companiesThisWeek: number;
    offers: number;
    offersThisMonth: number;
    rejected: number;
    interviews: number;
    upcomingInterviews: number;
    studyTodayMin: number;
    studyMonthMin: number;
    studyGoalMin: number;
  };
  todayTasks: DashTask[];
  todayTime: CatMinutes[];
  recentApplications: DashApp[];
  topics: DashTopic[];
  targets: Target[];
  weekTime: CatMinutes[];
  upcomingInterviews: DashInterview[];
  statusCounts: Record<string, number>;
  recentActivities: Activity[];
};

/** Same keys and order as the website's Settings > Preferences widget list. */
export const DASHBOARD_WIDGETS = [
  { key: 'kpis', label: 'Key metrics' },
  { key: 'schedule', label: "Today's schedule" },
  { key: 'studyGoal', label: 'Study goal' },
  { key: 'quickActions', label: 'Quick actions' },
  { key: 'recentApplications', label: 'Recent applications' },
  { key: 'topics', label: 'Study topics progress' },
  { key: 'targets', label: 'Active goals' },
  { key: 'timeDistribution', label: 'Time distribution' },
  { key: 'upcomingInterviews', label: 'Upcoming interviews' },
  { key: 'statusChart', label: 'Application status' },
  { key: 'calendar', label: 'Calendar' },
  { key: 'activities', label: 'Recent activities' },
] as const;

export const TIME_CATEGORIES = [
  { key: 'study', label: 'Study', color: '#3B82F6' },
  { key: 'job_search', label: 'Applications', color: '#8B5CF6' },
  { key: 'interview_prep', label: 'Interview Prep', color: '#F59E0B' },
  { key: 'other', label: 'Other', color: '#94A3B8' },
];

export const STATUS_GROUPS = [
  { key: 'applied', label: 'Applied', statuses: ['applied', 'oa'], color: '#3B82F6' },
  { key: 'interview', label: 'Interview', statuses: ['technical', 'hr'], color: '#8B5CF6' },
  { key: 'selected', label: 'Selected', statuses: ['offer', 'selected'], color: '#10B981' },
  { key: 'rejected', label: 'Rejected', statuses: ['rejected', 'withdrawn'], color: '#EF4444' },
];
