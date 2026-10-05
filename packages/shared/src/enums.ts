export const APPLICATION_STATUSES = [
  'wishlist',
  'applied',
  'oa',
  'technical',
  'hr',
  'offer',
  'selected',
  'rejected',
  'withdrawn',
] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

/** Pipeline order used for funnel analytics and default progress %. */
export const APPLICATION_STATUS_PROGRESS: Record<ApplicationStatus, number> = {
  wishlist: 10,
  applied: 20,
  oa: 40,
  technical: 60,
  hr: 80,
  offer: 90,
  selected: 100,
  rejected: 0,
  withdrawn: 0,
};

export const WORK_MODES = ['remote', 'hybrid', 'onsite'] as const;
export const JOB_TYPES = ['full_time', 'internship', 'contract', 'part_time'] as const;
export const APPLICATION_SOURCES = ['linkedin', 'referral', 'naukri', 'indeed', 'company_site', 'other'] as const;
export const PRIORITIES = ['low', 'medium', 'high'] as const;

export const INTERVIEW_ROUNDS = ['oa', 'technical', 'hr', 'managerial', 'final'] as const;
export const INTERVIEW_MODES = ['online', 'onsite'] as const;
export const INTERVIEW_STATUSES = ['upcoming', 'completed', 'selected', 'rejected', 'cancelled'] as const;

export const STUDY_STATUSES = ['not_started', 'in_progress', 'completed'] as const;
export const STUDY_CATEGORIES = [
  'backend',
  'frontend',
  'system_design',
  'dsa',
  'devops_cloud',
  'databases',
  'testing',
  'soft_skills',
  'other',
] as const;

export const LOG_CATEGORIES = ['study', 'job_search', 'interview_prep', 'other'] as const;

export const TARGET_CATEGORIES = ['job_search', 'study', 'interview', 'projects', 'personal'] as const;
export const TARGET_TYPES = ['count', 'hours'] as const;
export const TARGET_PERIODS = ['daily', 'weekly', 'monthly', 'custom'] as const;
export const TARGET_STATUSES = ['in_progress', 'completed', 'behind', 'overdue'] as const;

export const TASK_CATEGORIES = ['application', 'study', 'career', 'interview', 'personal'] as const;

export const NOTE_CATEGORIES = ['study', 'interview', 'company', 'personal', 'ideas'] as const;

export const RESOURCE_TYPES = ['video', 'article', 'pdf', 'link'] as const;
export const RESOURCE_CATEGORIES = [
  'backend',
  'system_design',
  'devops_cloud',
  'interview_prep',
  'career_jobs',
  'others',
] as const;

export const CALENDAR_EVENT_TYPES = ['application', 'interview', 'study', 'personal', 'follow_up', 'task'] as const;
export type CalendarEventType = (typeof CALENDAR_EVENT_TYPES)[number];
/** Calendar filter types: user event types plus derived deadlines (targets, study topics). */
export const CALENDAR_FILTER_TYPES = [...CALENDAR_EVENT_TYPES, 'deadline'] as const;
export type CalendarItemType = (typeof CALENDAR_FILTER_TYPES)[number];

export const ENVIRONMENTS = ['dev', 'uat', 'prod'] as const;
export const CODE_CHANGE_TYPES = ['feature', 'bug', 'chore', 'refactor'] as const;
export const CODE_CHANGE_STATUSES = ['in_progress', 'in_review', 'completed', 'deployed'] as const;
export const FILE_CHANGE_KINDS = ['added', 'modified', 'deleted'] as const;

export const JOURNAL_CATEGORIES = [
  'work',
  'learning',
  'personal',
  'goals',
  'weak_points',
  'technology',
  'ideas',
  'others',
] as const;
export const JOURNAL_ITEM_KINDS = ['learned', 'challenge', 'next_step'] as const;
export const MOODS = ['great', 'good', 'okay', 'low', 'bad'] as const;

export const WEAK_POINT_STATUSES = ['not_started', 'in_progress', 'improving', 'resolved'] as const;

/** One table backs all communication practice; `kind` selects which fields are meaningful. */
export const COMMUNICATION_KINDS = ['sentence', 'thought', 'vocabulary', 'speaking', 'grammar'] as const;
export type CommunicationKind = (typeof COMMUNICATION_KINDS)[number];

export const TIME_FORMATS = ['12h', '24h'] as const;
export const DENSITIES = ['compact', 'comfortable', 'spacious'] as const;
export const FONT_SIZES = ['small', 'medium', 'large'] as const;
export const SIDEBAR_STYLES = ['expanded', 'collapsed'] as const;
export const EXPERIENCE_LEVELS = ['student', 'fresher', '0_1', '1_3', '3_5', '5_plus'] as const;
/** UI language codes persisted on preferences; strings remain English until full i18n lands. */
export const LANGUAGES = ['en', 'hi', 'es', 'fr', 'de', 'pt'] as const;
export type Language = (typeof LANGUAGES)[number];
export const NOTIFICATION_FREQUENCIES = ['hourly', 'daily', 'weekly'] as const;
export type NotificationFrequency = (typeof NOTIFICATION_FREQUENCIES)[number];

export const TAGGABLE_ENTITIES = [
  'application',
  'interview',
  'study_topic',
  'daily_log',
  'target',
  'note',
  'resource',
  'journal_entry',
] as const;
export type TaggableEntity = (typeof TAGGABLE_ENTITIES)[number];

const LABEL_OVERRIDES: Record<string, string> = {
  oa: 'OA Round',
  hr: 'HR Round',
  technical: 'Technical',
  dsa: 'DSA',
  uat: 'UAT',
  prod: 'PROD',
  dev: 'DEV',
  devops_cloud: 'DevOps & Cloud',
  career_jobs: 'Career & Jobs',
  company_site: 'Company Site',
  full_time: 'Full-time',
  part_time: 'Part-time',
  pdf: 'PDF',
  linkedin: 'LinkedIn',
  follow_up: 'Follow-up',
  application: 'Job Application',
  '0_1': '0–1 years',
  '1_3': '1–3 years',
  '3_5': '3–5 years',
  '5_plus': '5+ years',
  '12h': '12-hour',
  '24h': '24-hour',
  en: 'English',
  hi: 'Hindi',
  es: 'Spanish',
  fr: 'French',
  de: 'German',
  pt: 'Portuguese',
  hourly: 'Every hour',
  daily: 'Once a day',
  weekly: 'Once a week',
};

export function labelOf(value: string | null | undefined): string {
  if (!value) return '';
  if (LABEL_OVERRIDES[value]) return LABEL_OVERRIDES[value];
  return value
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}
