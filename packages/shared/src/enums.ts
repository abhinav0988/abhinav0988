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

export const TASK_CATEGORIES = [
  'application',
  'study',
  'career',
  'interview',
  'personal',
  'dsa',
  'system_design',
  'communication',
  'revision',
  'project',
  'exercise',
  'office',
] as const;
export const TASK_STATUSES = ['pending', 'complete', 'cancel'] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

/** Display categories on My Schedule. Derived from a task's category, or its title prefix for older tasks. */
export const SCHEDULE_KINDS = [
  'office',
  'study',
  'dsa',
  'system_design',
  'interview',
  'communication',
  'application',
  'project',
  'exercise',
  'personal',
  'revision',
] as const;
export type ScheduleKind = (typeof SCHEDULE_KINDS)[number];

/**
 * pending: not started and its window is still open; in_progress: timer running; paused: timer stopped with time logged;
 * missed: window passed without start, completion, or skip. Overdue is a separate flag for open tasks dated before today.
 */
export const SCHEDULE_STATES = ['pending', 'in_progress', 'paused', 'completed', 'missed', 'skipped', 'cancelled'] as const;
export type ScheduleState = (typeof SCHEDULE_STATES)[number];

/** Kinds that count toward study hours and study-plan progress. */
export const STUDY_KINDS: readonly ScheduleKind[] = ['study', 'dsa', 'system_design', 'revision', 'project', 'interview', 'communication'];

const TITLE_KINDS: [RegExp, ScheduleKind][] = [
  [/^\[dsa\b/i, 'dsa'],
  [/^\[english\b|^\[speaking\b/i, 'communication'],
  [/^\[mock\b/i, 'interview'],
  [/^\[review\b|^(revise|practice|review):/i, 'revision'],
  [/^\[build\b/i, 'project'],
  [/^\[jobs\b/i, 'application'],
  [/^\[life\b/i, 'personal'],
  [/^\[study\b/i, 'study'],
  [/system design/i, 'system_design'],
];

const CATEGORY_KINDS: Record<string, ScheduleKind> = {
  application: 'application',
  career: 'application',
  study: 'study',
  interview: 'interview',
  personal: 'personal',
};

export function scheduleKindOf(title: string, category: string | null | undefined): ScheduleKind {
  if (category && (SCHEDULE_KINDS as readonly string[]).includes(category) && !(category in CATEGORY_KINDS)) {
    return category as ScheduleKind;
  }
  for (const [re, kind] of TITLE_KINDS) if (re.test(title)) return kind;
  return CATEGORY_KINDS[category ?? ''] ?? 'personal';
}

export const SCHEDULE_TEMPLATE_KEYS = ['weekday', 'saturday', 'sunday', 'leave', 'interview', 'busy', 'recovery'] as const;
export type ScheduleTemplateKey = (typeof SCHEDULE_TEMPLATE_KEYS)[number];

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
export const CALENDAR_FILTER_TYPES = [...CALENDAR_EVENT_TYPES, 'deadline', 'self_care'] as const;
export type CalendarItemType = (typeof CALENDAR_FILTER_TYPES)[number];

export const ENVIRONMENTS = ['dev', 'uat', 'prod'] as const;
export const CODE_CHANGE_TYPES = ['feature', 'bug', 'chore', 'refactor'] as const;
export const CODE_CHANGE_STATUSES = ['in_progress', 'in_review', 'completed', 'deployed'] as const;
export const FILE_CHANGE_KINDS = ['added', 'modified', 'deleted', 'renamed'] as const;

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
export const WEAK_POINT_CATEGORIES = [
  'system_design',
  'dsa',
  'backend',
  'frontend',
  'devops_cloud',
  'databases',
  'communication',
  'behavioral',
  'other',
] as const;
export const SKILL_LEVELS = ['beginner', 'intermediate', 'advanced', 'expert'] as const;
export const CONFIDENCE_LEVELS = ['low', 'medium', 'high'] as const;
export const PRACTICE_METHODS = ['practice', 'study', 'project', 'mock_interview', 'course', 'other'] as const;
export const REVIEW_FREQUENCIES = ['daily', 'every_other_day', 'weekly', 'biweekly', 'monthly'] as const;
export const IDENTIFIED_SOURCES = ['interview', 'work', 'study', 'self', 'feedback', 'other'] as const;
export const WEAK_POINT_LINK_TYPES = [
  'resource',
  'journal_entry',
  'task',
  'study_topic',
  'interview',
  'company',
  'external',
] as const;

/** One table backs all communication practice; `kind` selects which fields are meaningful. */
export const COMMUNICATION_KINDS = ['sentence', 'thought', 'vocabulary', 'speaking', 'grammar'] as const;
export type CommunicationKind = (typeof COMMUNICATION_KINDS)[number];
export const COMMUNICATION_STATUSES = ['new', 'practicing', 'reviewing', 'mastered'] as const;
export const COMMUNICATION_DIFFICULTIES = ['easy', 'medium', 'hard'] as const;
export const COMMUNICATION_SOURCES = ['meeting', 'interview', 'self', 'course', 'article', 'other'] as const;
export const PARTS_OF_SPEECH = [
  'noun',
  'verb',
  'adjective',
  'adverb',
  'phrase',
  'idiom',
  'other',
] as const;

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
  'code_change',
  'communication',
  'weak_point',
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
  bug: 'Bug Fix',
  feature: 'Feature',
  chore: 'Chore',
  refactor: 'Refactor',
  in_progress: 'In Progress',
  in_review: 'In Review',
  completed: 'Completed',
  deployed: 'Deployed',
  added: 'Added',
  modified: 'Modified',
  deleted: 'Deleted',
  renamed: 'Renamed',
  every_other_day: 'Every other day',
  biweekly: 'Biweekly',
  mock_interview: 'Mock interview',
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
  system_design: 'System Design',
  weekday: 'Working day',
  saturday: 'Saturday',
  sunday: 'Sunday',
  leave: 'Leave / Holiday',
  busy: 'Busy office day',
  recovery: 'Recovery day',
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
