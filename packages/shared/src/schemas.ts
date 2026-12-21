import { z } from 'zod';
import {
  APPLICATION_SOURCES,
  APPLICATION_STATUSES,
  CALENDAR_EVENT_TYPES,
  CODE_CHANGE_STATUSES,
  CODE_CHANGE_TYPES,
  COMMUNICATION_DIFFICULTIES,
  COMMUNICATION_KINDS,
  COMMUNICATION_SOURCES,
  COMMUNICATION_STATUSES,
  CONFIDENCE_LEVELS,
  FILE_CHANGE_KINDS,
  DENSITIES,
  ENVIRONMENTS,
  EXPERIENCE_LEVELS,
  FONT_SIZES,
  IDENTIFIED_SOURCES,
  LANGUAGES,
  NOTIFICATION_FREQUENCIES,
  PARTS_OF_SPEECH,
  PRACTICE_METHODS,
  REVIEW_FREQUENCIES,
  SCHEDULE_TEMPLATE_KEYS,
  SIDEBAR_STYLES,
  SKILL_LEVELS,
  TIME_FORMATS,
  INTERVIEW_MODES,
  INTERVIEW_ROUNDS,
  INTERVIEW_STATUSES,
  JOB_TYPES,
  JOURNAL_CATEGORIES,
  JOURNAL_ITEM_KINDS,
  LOG_CATEGORIES,
  MOODS,
  NOTE_CATEGORIES,
  PRIORITIES,
  RESOURCE_CATEGORIES,
  RESOURCE_TYPES,
  STUDY_CATEGORIES,
  STUDY_STATUSES,
  TARGET_CATEGORIES,
  TARGET_PERIODS,
  TARGET_STATUSES,
  TARGET_TYPES,
  TASK_CATEGORIES,
  TASK_STATUSES,
  WEAK_POINT_CATEGORIES,
  WEAK_POINT_LINK_TYPES,
  WEAK_POINT_STATUSES,
  WORK_MODES,
} from './enums';

// Form inputs send '' for cleared fields; the API stores those as NULL.
const emptyToNull = (v: unknown) => (v === '' ? null : v);
const toNumberOrNull = (v: unknown) => {
  if (v === '' || v === null || v === undefined) return null;
  const n = Number(v);
  return Number.isNaN(n) ? null : n;
};

export const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
export const TIME_RE = /^\d{2}:\d{2}$/;

/** True for real calendar dates in YYYY-MM-DD form (rejects e.g. 2026-02-31). */
export function isValidDate(value: string): boolean {
  if (!DATE_RE.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

/** True for 24-hour HH:MM times (00:00 – 23:59). */
export function isValidTime(value: string): boolean {
  if (!TIME_RE.test(value)) return false;
  const [h, min] = value.split(':').map(Number);
  return h < 24 && min < 60;
}

/** Scheme check for http(s) URLs; blocks javascript:, data:, file: and other schemes. */
export const isHttpUrl = (value: string) => /^https?:\/\/[^\s/?#]+/i.test(value);

const dateStr = () => z.string().refine(isValidDate, 'Enter a valid date (YYYY-MM-DD)');
const timeStr = () => z.string().refine(isValidTime, 'Enter a valid time (HH:MM)');
export const httpUrl = (max = 1000) =>
  z.string().trim().max(max).url('Enter a valid URL').refine(isHttpUrl, 'Only http(s) links are allowed');

export const optStr = (max = 500) => z.preprocess(emptyToNull, z.string().trim().max(max).nullable()).optional();
export const optUrl = () => z.preprocess(emptyToNull, httpUrl().nullable()).optional();
export const optDate = () => z.preprocess(emptyToNull, dateStr().nullable()).optional();
export const optTime = () => z.preprocess(emptyToNull, timeStr().nullable()).optional();
export const optNum = (min = -1e12, max = 1e12) =>
  z.preprocess(toNumberOrNull, z.number().min(min).max(max).nullable()).optional();
export const optEnum = <T extends readonly [string, ...string[]]>(values: T) =>
  z.preprocess(emptyToNull, z.enum(values).nullable()).optional();
export const optId = () => z.preprocess(emptyToNull, z.string().min(1).max(64).nullable()).optional();
export const reqDate = () => dateStr();
export const tagsField = () => z.array(z.string().trim().min(1).max(40)).max(20).optional();

/**
 * Refinement for "start must not be after end" pairs. Only checks when both values are
 * present, so it also works on partial update payloads (the API re-checks merged rows).
 */
export const orderedRange =
  <K extends string>(startKey: K, endKey: K, message: string) =>
  (v: Partial<Record<K, unknown>>, ctx: z.RefinementCtx) => {
    const start = v[startKey];
    const end = v[endKey];
    if (start == null || end == null || start === '' || end === '') return;
    if (start > end) ctx.addIssue({ code: z.ZodIssueCode.custom, message, path: [endKey] });
  };

// ---------- Auth & account ----------
export const passwordSchema = z
  .string()
  .min(6, 'At least 6 characters')
  .max(128)
  .regex(/\d/, 'Include a number')
  .regex(/[^A-Za-z0-9]/, 'Include a special character');

export const signupSchema = z.object({
  fullName: z.string().trim().min(1, 'Full name is required').max(100),
  email: z.string().trim().toLowerCase().email(),
  password: passwordSchema,
});
export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1, 'Enter your password').max(128, 'Password must be 128 characters or fewer'),
  remember: z.boolean().default(true),
});
export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  newPassword: passwordSchema,
});
export const SOCIAL_LINK_KEYS = ['linkedin', 'github', 'portfolio', 'twitter'] as const;
export const profileSchema = z
  .object({
    fullName: z.string().trim().min(1).max(100).optional(),
    avatarKey: optStr(300),
    headline: optStr(160),
    location: optStr(100),
    currentRole: optStr(100),
    targetRole: optStr(100),
    experience: optEnum(EXPERIENCE_LEVELS),
    careerGoal: optStr(300),
    bio: optStr(2000),
    socialLinks: z
      .record(z.enum(SOCIAL_LINK_KEYS), z.preprocess(emptyToNull, httpUrl(300).nullable()))
      .optional(),
  })
  .strict();
/** Accounts without a password confirm sensitive changes by signing in again with their provider instead. */
const currentPasswordField = () => z.string().max(128).optional();
export const emailChangeSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  currentPassword: currentPasswordField(),
});
export const passwordChangeSchema = z.object({
  currentPassword: currentPasswordField(),
  newPassword: passwordSchema,
});
export const accountDeleteSchema = z.object({
  currentPassword: currentPasswordField(),
});
const quietTime = () => z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:MM (24-hour)');
export const preferencesSchema = z.object({
  theme: z.enum(['light', 'dark', 'system']).optional(),
  primaryColor: z.enum(['blue', 'violet', 'pink', 'orange', 'green', 'teal']).optional(),
  language: z.enum(LANGUAGES).optional(),
  timezone: z.string().max(60).optional(),
  dateFormat: z.string().max(30).optional(),
  weekStart: z.enum(['monday', 'sunday']).optional(),
  dailyStudyGoalMin: z.number().int().min(0).max(1440).optional(),
  dashboardWidgets: z.record(z.boolean()).optional(),
  applicationDefaults: z
    .object({
      jobType: z.string().max(30).optional(),
      workMode: z.string().max(30).optional(),
      location: z.string().max(100).optional(),
      expectedCtc: z.string().max(50).optional(),
    })
    .optional(),
  notificationSettings: z.record(z.boolean()).optional(),
  quietHoursEnabled: z.boolean().optional(),
  quietHoursStart: quietTime().optional(),
  quietHoursEnd: quietTime().optional(),
  notificationFrequency: z.enum(NOTIFICATION_FREQUENCIES).optional(),
  timeFormat: z.enum(TIME_FORMATS).optional(),
  density: z.enum(DENSITIES).optional(),
  fontSize: z.enum(FONT_SIZES).optional(),
  sidebarStyle: z.enum(SIDEBAR_STYLES).optional(),
  reduceMotion: z.boolean().optional(),
  highContrast: z.boolean().optional(),
});

// ---------- Job search ----------
export const companySchema = z.object({
  name: z.string().trim().min(1, 'Company name is required').max(120),
  logoKey: optStr(300),
  website: optUrl(),
  industry: optStr(80),
  size: optStr(40),
  notes: optStr(5000),
});

const applicationFields = z
  .object({
    companyId: optId(),
    companyName: optStr(120),
    companyWebsite: optUrl(),
    companyLogoKey: optStr(300),
    role: z.string().trim().min(1, 'Role is required').max(120),
    location: optStr(120),
    workMode: optEnum(WORK_MODES),
    jobType: optEnum(JOB_TYPES),
    status: z.enum(APPLICATION_STATUSES).default('applied'),
    appliedDate: optDate(),
    nextStep: optStr(200),
    nextStepDate: optDate(),
    jobUrl: optUrl(),
    expectedCtc: optStr(50),
    source: optEnum(APPLICATION_SOURCES),
    priority: optEnum(PRIORITIES),
    progress: optNum(0, 100),
    notes: optStr(5000),
    tags: tagsField(),
  });
const applicationRange = orderedRange('appliedDate', 'nextStepDate', 'Next step date cannot be before the applied date');
export const applicationSchema = applicationFields
  .refine((v) => v.companyId || v.companyName, { message: 'Company is required', path: ['companyName'] })
  .superRefine(applicationRange);
export const applicationUpdateSchema = applicationFields.partial().superRefine(applicationRange);

export const applicationStatusSchema = z.object({
  status: z.enum(APPLICATION_STATUSES),
  note: optStr(500),
});

export const interviewSchema = z
  .object({
    applicationId: optId(),
    companyName: optStr(120),
    role: optStr(120),
    round: z.enum(INTERVIEW_ROUNDS),
    mode: z.enum(INTERVIEW_MODES).default('online'),
    scheduledAt: z.coerce.number().int().positive(),
    durationMin: optNum(1, 1440),
    interviewer: optStr(120),
    meetingLink: optUrl(),
    prepTopics: optStr(500),
    preparation: optStr(10000),
    feedback: optStr(10000),
    status: z.enum(INTERVIEW_STATUSES).default('upcoming'),
    notes: optStr(5000),
    tags: tagsField(),
  })
  .refine((v) => v.applicationId || (v.companyName && v.role), {
    message: 'Pick an application or enter company and role',
    path: ['companyName'],
  });
export const interviewUpdateSchema = interviewSchema.innerType().partial();

// ---------- Learning & productivity ----------
const studyTopicFields = z.object({
  name: z.string().trim().min(1, 'Topic name is required').max(120),
  category: z.enum(STUDY_CATEGORIES),
  description: optStr(2000),
  icon: optStr(40),
  priority: optEnum(PRIORITIES),
  status: z.enum(STUDY_STATUSES).default('not_started'),
  startDate: optDate(),
  targetDate: optDate(),
  estimatedHours: optNum(0, 10000),
  planningRole: z.enum(['standalone','day','rollup','reference']).optional(),
  dailyGoalHours: optNum(0, 24),
  daysPerWeek: optNum(0, 7),
  resourceLinks: z.array(httpUrl()).max(20).optional(),
  notes: optStr(5000),
  tags: tagsField(),
});
const topicRange = orderedRange('startDate', 'targetDate', 'Target date must be on or after the start date');
export const studyTopicSchema = studyTopicFields.superRefine(topicRange);
export const studyTopicUpdateSchema = studyTopicFields.partial().extend({ version: z.number().int().optional() }).superRefine(topicRange);

export const milestoneSchema = z.object({
  title: z.string().trim().min(1).max(200),
  done: z.boolean().optional(),
  dueDate: optDate(),
  sort: optNum(0, 10000),
});
export const milestoneUpdateSchema = milestoneSchema.partial();

export const dailyLogSchema = z
  .object({
    logDate: reqDate(),
    startTime: timeStr(),
    endTime: timeStr(),
    category: z.enum(LOG_CATEGORIES),
    topicId: optId(),
    companyId: optId(),
    description: z.string().trim().min(1, 'Description is required').max(2000),
    progress: optNum(0, 100),
    important: z.boolean().optional(),
    tags: tagsField(),
  })
  .refine((v) => v.endTime > v.startTime, { message: 'End time must be after start time', path: ['endTime'] });
export const dailyLogUpdateSchema = dailyLogSchema.innerType().partial();

const targetFields = z.object({
  title: z.string().trim().min(1, 'Title is required').max(200),
  description: optStr(2000),
  category: z.enum(TARGET_CATEGORIES),
  type: z.enum(TARGET_TYPES).default('count'),
  period: optEnum(TARGET_PERIODS),
  targetValue: z.coerce.number().positive(),
  currentValue: optNum(0, 1e9),
  startDate: reqDate(),
  targetDate: reqDate(),
  priority: optEnum(PRIORITIES),
  status: z.enum(TARGET_STATUSES).default('in_progress'),
  autoTrack: z.boolean().optional(),
  notes: optStr(5000),
  tags: tagsField(),
});
const targetRange = orderedRange('startDate', 'targetDate', 'Target date must be on or after the start date');
export const targetSchema = targetFields.superRefine(targetRange);
export const targetUpdateSchema = targetFields.partial().superRefine(targetRange);

/** Allowed "remind me before start" offsets, in minutes. */
export const REMINDER_OFFSETS = [5, 10, 15, 30, 60] as const;
const optReminder = () =>
  z
    .preprocess(
      toNumberOrNull,
      z
        .number()
        .refine((n) => (REMINDER_OFFSETS as readonly number[]).includes(n), 'Choose 5, 10, 15, 30 or 60 minutes')
        .nullable(),
    )
    .optional();

export const taskSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(200),
  category: optEnum(TASK_CATEGORIES),
  priority: optEnum(PRIORITIES),
  dueDate: optDate(),
  dueTime: optTime(),
  durationMin: optNum(0, 1440),
  status: z.enum(TASK_STATUSES).default('pending'),
  /** Kept in sync with status (`complete` ↔ true) for dashboard aggregations. */
  done: z.boolean().optional(),
  targetId: optId(),
  studyTopicId: optId(),
  notes: optStr(2000),
  reminderMin: optReminder(),
});
export const taskUpdateSchema = taskSchema.partial();

// ---------- My Schedule ----------
export const SCHEDULE_ACTIONS = ['start', 'pause', 'resume', 'complete', 'skip', 'cancel', 'reopen', 'reschedule', 'notes'] as const;
export const scheduleActionSchema = z
  .object({
    action: z.enum(SCHEDULE_ACTIONS),
    date: optDate(),
    time: optTime(),
    reason: optStr(500),
    notes: optStr(2000),
  })
  .superRefine((v, ctx) => {
    if (v.action === 'reschedule' && !v.date) ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Pick a new date', path: ['date'] });
    if (v.action === 'skip' && !v.reason) ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Give a reason for skipping', path: ['reason'] });
  });

export const recoveryApplySchema = z.object({
  items: z
    .array(z.object({ taskId: z.string().min(1).max(64), date: dateStr(), time: optTime() }))
    .min(1)
    .max(100),
});

export const recoveryQuerySchema = z.object({ weekendOnly: z.enum(['0', '1']).optional() });

export const conflictCheckSchema = z.object({
  date: dateStr(),
  time: timeStr(),
  durationMin: z.coerce.number().int().min(1).max(1440).default(30),
  excludeTaskId: optId(),
});

const daysOfWeek = z.array(z.number().int().min(0).max(6)).min(1).max(7);
const recurrenceFields = z.object({
  title: z.string().trim().min(1, 'Title is required').max(200),
  category: z.enum(TASK_CATEGORIES),
  priority: optEnum(PRIORITIES),
  daysOfWeek,
  startTime: timeStr(),
  durationMin: z.coerce.number().int().min(5).max(720),
  startDate: dateStr(),
  endDate: optDate(),
  targetId: optId(),
  studyTopicId: optId(),
  notes: optStr(2000),
  reminderMin: optReminder(),
  active: z.boolean().optional(),
});
const recurrenceRange = orderedRange('startDate', 'endDate', 'End date must be on or after the start date');
export const recurrenceSchema = recurrenceFields.superRefine(recurrenceRange);
export const recurrenceUpdateSchema = recurrenceFields.partial().superRefine(recurrenceRange);

const optClock = () => z.preprocess(emptyToNull, timeStr().nullable());
export const scheduleTemplateSchema = z
  .object({
    workStart: optClock(),
    workEnd: optClock(),
    commuteMin: z.coerce.number().int().min(0).max(240),
    studyStart: timeStr(),
    studyEnd: timeStr(),
    maxTasks: z.coerce.number().int().min(1).max(30),
    studyTargetMin: z.coerce.number().int().min(0).max(1440),
    blocks: z.array(z.object({ start: timeStr(), end: timeStr(), label: z.string().trim().min(1).max(60) })).max(10),
  })
  .superRefine((v, ctx) => {
    if (v.studyStart >= v.studyEnd) ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Study window must end after it starts', path: ['studyEnd'] });
    if ((v.workStart == null) !== (v.workEnd == null)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Set both work start and end, or neither', path: ['workEnd'] });
    }
    if (v.workStart && v.workEnd && v.workStart >= v.workEnd) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Work must end after it starts', path: ['workEnd'] });
    }
  });

const templateKey = z.enum(SCHEDULE_TEMPLATE_KEYS);
export const scheduleSettingsSchema = z.object({
  autoRecover: z.boolean(),
  templates: z.object(
    Object.fromEntries(SCHEDULE_TEMPLATE_KEYS.map((k) => [k, scheduleTemplateSchema])) as Record<
      (typeof SCHEDULE_TEMPLATE_KEYS)[number],
      typeof scheduleTemplateSchema
    >,
  ),
  /** Index 0 = Sunday … 6 = Saturday. */
  dayMap: z.array(templateKey).length(7),
  overrides: z.record(z.string().refine(isValidDate), templateKey).refine((o) => Object.keys(o).length <= 120, 'Too many overrides'),
});

const calendarEventFields = z.object({
  title: z.string().trim().min(1).max(200),
  type: z.enum(CALENDAR_EVENT_TYPES).default('personal'),
  startsAt: z.coerce.number().int().positive(),
  endsAt: optNum(0, 4e12),
  description: optStr(2000),
});
const eventRange = orderedRange('startsAt', 'endsAt', 'End must be on or after the start');
export const calendarEventSchema = calendarEventFields.superRefine(eventRange);
export const calendarEventUpdateSchema = calendarEventFields.partial().superRefine(eventRange);

export const noteSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(200),
  category: z.enum(NOTE_CATEGORIES),
  content: z.string().max(200000).default(''),
  pinned: z.boolean().optional(),
  companyId: optId(),
  applicationId: optId(),
  topicId: optId(),
  tags: tagsField(),
});
export const noteUpdateSchema = noteSchema.partial().extend({version:z.number().int().nonnegative().optional()});

export const resourceSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(200),
  description: optStr(2000),
  type: z.enum(RESOURCE_TYPES),
  category: optEnum(RESOURCE_CATEGORIES),
  url: optUrl(),
  r2Key: optStr(300),
  durationMin: optNum(0, 100000),
  pages: optNum(0, 100000),
  thumbnailUrl: optUrl(),
  bookmarked: z.boolean().optional(),
  isRead: z.boolean().optional(),
  topicId: optId(),
  notes: optStr(500),
  tags: tagsField(),
});
export const resourceUpdateSchema = resourceSchema.partial();

export const tagSchema = z.object({
  name: z.string().trim().min(1).max(40),
  color: optStr(20),
});

// ---------- Dev journal ----------
export const microserviceSchema = z.object({
  name: z.string().trim().min(1).max(80),
  icon: optStr(40),
  color: optStr(20),
});
export const microserviceUpdateSchema = microserviceSchema.partial();

const stringList = (maxItems: number, maxLen: number) =>
  z.array(z.string().trim().min(1).max(maxLen)).max(maxItems).optional();

export const codeChangeFileSchema = z.object({
  path: z.string().trim().min(1).max(300),
  additions: optNum(0, 1e6),
  deletions: optNum(0, 1e6),
  note: optStr(500),
  changeKind: optEnum(FILE_CHANGE_KINDS),
  diffText: optStr(20000),
  sortOrder: optNum(0, 10000),
});
export const codeChangeSchema = z
  .object({
    microserviceId: z.string().min(1),
    environment: z.enum(ENVIRONMENTS),
    /** Optional for backward-compatible clients; API defaults from purpose when omitted. */
    title: z.string().trim().min(1, 'Title is required').max(200).optional(),
    purpose: z.string().trim().min(1, 'Purpose is required').max(1000),
    ticket: optStr(60),
    changeType: optEnum(CODE_CHANGE_TYPES),
    status: z.enum(CODE_CHANGE_STATUSES).default('in_progress'),
    sprint: optStr(80),
    commitRef: optStr(80),
    commitMessage: optStr(500),
    prNumber: optStr(30),
    additionalNotes: optStr(2000),
    changedAt: z.coerce.number().int().positive(),
    deployedAt: optNum(0, 4e12),
    tags: tagsField(),
    files: z.array(codeChangeFileSchema).max(200).optional(),
  })
  .superRefine((v, ctx) => {
    if (v.deployedAt != null && v.deployedAt > 0 && v.deployedAt < v.changedAt) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Deployed at cannot be before changed at', path: ['deployedAt'] });
    }
  });
export const codeChangeUpdateSchema = codeChangeSchema.innerType().partial();

export const journalItemSchema = z.object({
  kind: z.enum(JOURNAL_ITEM_KINDS),
  text: z.string().trim().min(1).max(500),
  done: z.boolean().optional(),
  dueDate: optDate(),
});
export const journalEntrySchema = z.object({
  entryDate: reqDate(),
  title: z.string().trim().min(1, 'Title is required').max(200),
  body: optStr(20000),
  reflectionSummary: optStr(2000),
  category: z.enum(JOURNAL_CATEGORIES).default('work'),
  mood: optEnum(MOODS),
  codeChangeId: optId(),
  items: z.array(journalItemSchema).max(100).optional(),
  tags: tagsField(),
});
export const journalEntryUpdateSchema = journalEntrySchema.partial();

export const weakPointActionSchema = z.object({
  id: optId(),
  title: z.string().trim().min(1).max(300),
  dueDate: optDate(),
  completed: z.boolean().optional(),
  sortOrder: optNum(0, 10000),
});
export const weakPointMilestoneSchema = z.object({
  id: optId(),
  title: z.string().trim().min(1).max(300),
  targetPercent: z.coerce.number().int().min(0).max(100),
  targetDate: optDate(),
  completed: z.boolean().optional(),
  completedAt: optNum(0, 4e12),
  sortOrder: optNum(0, 10000),
});
export const weakPointLinkSchema = z.object({
  id: optId(),
  linkType: z.enum(WEAK_POINT_LINK_TYPES),
  entityId: optId(),
  label: optStr(200),
  url: optUrl(),
});
export const weakPointSchema = z
  .object({
    title: z.string().trim().min(1).max(200),
    category: optEnum(WEAK_POINT_CATEGORIES),
    description: optStr(2000),
    actionPlan: optStr(5000),
    progress: optNum(0, 100),
    status: z.enum(WEAK_POINT_STATUSES).default('not_started'),
    priority: optEnum(PRIORITIES),
    currentLevel: optEnum(SKILL_LEVELS),
    targetLevel: optEnum(SKILL_LEVELS),
    successCriteria: optStr(1000),
    confidenceLevel: optEnum(CONFIDENCE_LEVELS),
    whyThisMatters: optStr(2000),
    rootCause: optStr(2000),
    identifiedSourceType: optEnum(IDENTIFIED_SOURCES),
    identifiedSourceText: optStr(200),
    practiceMethod: optEnum(PRACTICE_METHODS),
    timeCommitment: optStr(80),
    reviewFrequency: optEnum(REVIEW_FREQUENCIES),
    nextReviewDate: optDate(),
    targetDate: optDate(),
    resolvedAt: optNum(0, 4e12),
    resolutionNotes: optStr(2000),
    additionalNotes: optStr(2000),
    journalEntryId: optId(),
    resourceId: optId(),
    taskId: optId(),
    studyTopicId: optId(),
    targetId: optId(),
    tags: tagsField(),
    actions: z.array(weakPointActionSchema).max(50).optional(),
    milestones: z.array(weakPointMilestoneSchema).max(20).optional(),
    links: z.array(weakPointLinkSchema).max(50).optional(),
  })
  .superRefine((v, ctx) => {
    if (v.status === 'resolved' && v.resolvedAt == null) {
      // allowed — API may stamp resolvedAt
    }
    if (v.status !== 'resolved' && v.resolvedAt != null && v.resolvedAt > 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'resolvedAt is only valid when status is resolved',
        path: ['resolvedAt'],
      });
    }
  });
export const weakPointUpdateSchema = weakPointSchema.innerType().partial();

export const targetMilestoneSchema = z.object({
  title: z.string().trim().min(1).max(200),
  done: z.boolean().optional(),
  sortOrder: optNum(0, 10000),
});
export const targetMilestoneUpdateSchema = targetMilestoneSchema.partial();

// ---------- Communication ----------
const AUDIO_MIMES = ['audio/mpeg', 'audio/wav', 'audio/webm', 'audio/mp4', 'audio/x-wav', 'audio/wave'] as const;

export const communicationEntrySchema = z
  .object({
    kind: z.enum(COMMUNICATION_KINDS),
    title: z.string().trim().min(1, 'Required').max(500),
    body: optStr(5000),
    example: optStr(1000),
    category: optStr(60),
    topic: optStr(200),
    situation: optStr(200),
    tone: optStr(80),
    status: optEnum(COMMUNICATION_STATUSES),
    priority: optEnum(PRIORITIES),
    difficulty: optEnum(COMMUNICATION_DIFFICULTIES),
    confidenceLevel: optEnum(CONFIDENCE_LEVELS),
    source: optEnum(COMMUNICATION_SOURCES),
    favorite: z.boolean().optional(),
    done: z.boolean().optional(),
    durationMin: optNum(0, 600),
    entryDate: optDate(),
    nextReviewDate: optDate(),
    notes: optStr(2000),
    weakPointId: optId(),
    journalEntryId: optId(),
    studyTopicId: optId(),
    taskId: optId(),
    interviewId: optId(),
    tags: tagsField(),
    // Sentence
    originalSentence: optStr(2000),
    improvedSentence: optStr(2000),
    nativeMeaning: optStr(2000),
    usageContext: optStr(2000),
    grammarPoint: optStr(300),
    grammarExplanation: optStr(5000),
    commonMistakes: stringList(20, 500),
    alternativeSentences: stringList(20, 500),
    // Thought
    originalThought: optStr(5000),
    improvedEnglish: optStr(5000),
    reflection: optStr(5000),
    // Vocabulary
    word: optStr(200),
    meaning: optStr(2000),
    pronunciation: optStr(200),
    partOfSpeech: optEnum(PARTS_OF_SPEECH),
    exampleSentence: optStr(1000),
    ownSentence: optStr(1000),
    synonyms: stringList(20, 80),
    antonyms: stringList(20, 80),
    // Grammar
    grammarTopic: optStr(300),
    ruleText: optStr(2000),
    explanation: optStr(5000),
    correctExample: optStr(1000),
    incorrectExample: optStr(1000),
    correctedVersion: optStr(1000),
    practiceNotes: optStr(2000),
    // Speaking
    speakingTopic: optStr(300),
    speakingPrompt: optStr(2000),
    wordsSpoken: optNum(0, 1e6),
    pauseCount: optNum(0, 1e5),
    fillerWordsCount: optNum(0, 1e5),
    pronunciationScore: optNum(0, 100),
    fluencyScore: optNum(0, 100),
    grammarScore: optNum(0, 100),
    confidenceBefore: optEnum(CONFIDENCE_LEVELS),
    confidenceAfter: optEnum(CONFIDENCE_LEVELS),
    whatWentWell: optStr(2000),
    whatToImprove: optStr(2000),
    nextPracticeGoal: optStr(1000),
    audioKey: optStr(500),
    audioMime: optStr(80),
    audioSize: optNum(0, 25 * 1024 * 1024),
    audioDurationSec: optNum(0, 36000),
  })
  .superRefine((v, ctx) => {
    orderedRange('entryDate', 'nextReviewDate', 'Next review cannot be before practice date')(v, ctx);
    if (v.audioMime && !AUDIO_MIMES.includes(v.audioMime as (typeof AUDIO_MIMES)[number])) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Unsupported audio type', path: ['audioMime'] });
    }
    if (v.audioKey && !v.audioMime) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'audioMime required with audioKey', path: ['audioMime'] });
    }
  });
export const communicationEntryUpdateSchema = communicationEntrySchema.innerType().omit({ kind: true }).partial();

export const ASSESSMENT_KINDS = ['interview', 'communication'] as const;
export const ASSESSMENT_DIFFICULTIES = ['easy', 'medium', 'hard'] as const;

/** A real scored attempt. Nothing is marked mastered from this record alone. */
export const assessmentSchema = z.object({
  kind: z.enum(ASSESSMENT_KINDS),
  question: z.string().trim().min(1).max(2000),
  concept: z.string().trim().min(1).max(200),
  category: optStr(40),
  difficulty: z.enum(ASSESSMENT_DIFFICULTIES).optional(),
  myAnswer: optStr(5000),
  expectedAnswer: optStr(5000),
  score: z.coerce.number().int().min(0).max(100),
  weakPointId: optId(),
  targetId: optId(),
  studyTopicId: optId(),
  /** Retries with the same key return the original attempt and do not create another weak point. */
  dedupeKey: optStr(120),
});

export type SignupInput = z.infer<typeof signupSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type PreferencesInput = z.infer<typeof preferencesSchema>;
