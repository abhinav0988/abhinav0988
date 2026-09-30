import { z } from 'zod';
import {
  APPLICATION_SOURCES,
  APPLICATION_STATUSES,
  CALENDAR_EVENT_TYPES,
  CODE_CHANGE_STATUSES,
  CODE_CHANGE_TYPES,
  ENVIRONMENTS,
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

export const optStr = (max = 500) => z.preprocess(emptyToNull, z.string().trim().max(max).nullable()).optional();
export const optUrl = () => z.preprocess(emptyToNull, z.string().trim().url().max(1000).nullable()).optional();
export const optDate = () => z.preprocess(emptyToNull, z.string().regex(DATE_RE, 'Use YYYY-MM-DD').nullable()).optional();
export const optTime = () => z.preprocess(emptyToNull, z.string().regex(TIME_RE, 'Use HH:MM').nullable()).optional();
export const optNum = (min = -1e12, max = 1e12) =>
  z.preprocess(toNumberOrNull, z.number().min(min).max(max).nullable()).optional();
export const optEnum = <T extends readonly [string, ...string[]]>(values: T) =>
  z.preprocess(emptyToNull, z.enum(values).nullable()).optional();
export const optId = () => z.preprocess(emptyToNull, z.string().min(1).max(64).nullable()).optional();
export const reqDate = () => z.string().regex(DATE_RE, 'Use YYYY-MM-DD');
export const tagsField = () => z.array(z.string().trim().min(1).max(40)).max(20).optional();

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
  password: z.string().min(1).max(128),
  remember: z.boolean().default(true),
});
export const profileSchema = z.object({
  fullName: z.string().trim().min(1).max(100).optional(),
  email: z.string().trim().toLowerCase().email().optional(),
  avatarKey: optStr(300),
});
export const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: passwordSchema,
});
export const preferencesSchema = z.object({
  theme: z.enum(['light', 'dark', 'system']).optional(),
  primaryColor: z.enum(['blue', 'violet', 'pink', 'orange', 'green', 'teal']).optional(),
  language: z.string().max(10).optional(),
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

export const applicationSchema = z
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
  })
  .refine((v) => v.companyId || v.companyName, { message: 'Company is required', path: ['companyName'] });
export const applicationUpdateSchema = applicationSchema.innerType().partial();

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
    durationMin: optNum(0, 1440),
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
export const studyTopicSchema = z.object({
  name: z.string().trim().min(1, 'Topic name is required').max(120),
  category: z.enum(STUDY_CATEGORIES),
  description: optStr(2000),
  icon: optStr(40),
  priority: optEnum(PRIORITIES),
  status: z.enum(STUDY_STATUSES).default('not_started'),
  startDate: optDate(),
  targetDate: optDate(),
  estimatedHours: optNum(0, 10000),
  dailyGoalHours: optNum(0, 24),
  daysPerWeek: optNum(0, 7),
  resourceLinks: z.array(z.string().url()).max(20).optional(),
  notes: optStr(5000),
  tags: tagsField(),
});
export const studyTopicUpdateSchema = studyTopicSchema.partial();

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
    startTime: z.string().regex(TIME_RE),
    endTime: z.string().regex(TIME_RE),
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

export const targetSchema = z.object({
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
export const targetUpdateSchema = targetSchema.partial();

export const taskSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(200),
  category: optEnum(TASK_CATEGORIES),
  priority: optEnum(PRIORITIES),
  dueDate: optDate(),
  dueTime: optTime(),
  durationMin: optNum(0, 1440),
  done: z.boolean().optional(),
  targetId: optId(),
});
export const taskUpdateSchema = taskSchema.partial();

export const calendarEventSchema = z.object({
  title: z.string().trim().min(1).max(200),
  type: z.enum(CALENDAR_EVENT_TYPES).default('personal'),
  startsAt: z.coerce.number().int().positive(),
  endsAt: optNum(0),
  description: optStr(2000),
});
export const calendarEventUpdateSchema = calendarEventSchema.partial();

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
export const noteUpdateSchema = noteSchema.partial();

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

export const codeChangeFileSchema = z.object({
  path: z.string().trim().min(1).max(300),
  additions: optNum(0, 1e6),
  deletions: optNum(0, 1e6),
  note: optStr(300),
});
export const codeChangeSchema = z.object({
  microserviceId: z.string().min(1),
  environment: z.enum(ENVIRONMENTS),
  purpose: z.string().trim().min(1, 'Purpose is required').max(500),
  ticket: optStr(60),
  changeType: optEnum(CODE_CHANGE_TYPES),
  status: z.enum(CODE_CHANGE_STATUSES).default('in_progress'),
  commitRef: optStr(80),
  prNumber: optStr(30),
  changedAt: z.coerce.number().int().positive(),
  deployedAt: optNum(0),
  files: z.array(codeChangeFileSchema).max(200).optional(),
});
export const codeChangeUpdateSchema = codeChangeSchema.partial();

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
  category: z.enum(JOURNAL_CATEGORIES).default('work'),
  mood: optEnum(MOODS),
  codeChangeId: optId(),
  items: z.array(journalItemSchema).max(100).optional(),
  tags: tagsField(),
});
export const journalEntryUpdateSchema = journalEntrySchema.partial();

export const weakPointSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: optStr(2000),
  progress: optNum(0, 100),
  status: z.enum(WEAK_POINT_STATUSES).default('not_started'),
});
export const weakPointUpdateSchema = weakPointSchema.partial();

export type SignupInput = z.infer<typeof signupSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type PreferencesInput = z.infer<typeof preferencesSchema>;
