import { sql } from 'drizzle-orm';
import { check, index, integer, primaryKey, real, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';
import {
  APPLICATION_STATUSES,
  CODE_CHANGE_STATUSES,
  COMMUNICATION_KINDS,
  ENVIRONMENTS,
  FILE_CHANGE_KINDS,
  INTERVIEW_MODES,
  INTERVIEW_STATUSES,
  JOURNAL_ITEM_KINDS,
  LOG_CATEGORIES,
  RESOURCE_TYPES,
  STUDY_STATUSES,
  TARGET_TYPES,
  TASK_STATUSES,
  WEAK_POINT_LINK_TYPES,
  WORK_MODES,
} from '@progressstack/shared';

const inList = (values: readonly string[]) => sql.raw(values.map((v) => `'${v}'`).join(','));

const id = () => text('id').primaryKey();
const userId = () =>
  text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' });
const createdAt = () => integer('created_at').notNull();
const updatedAt = () => integer('updated_at').notNull();
const bool = (name: string) => integer(name, { mode: 'boolean' }).notNull().default(false);

// ---------- Core & auth ----------
export const users = sqliteTable('users', {
  id: id(),
  fullName: text('full_name').notNull(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  avatarKey: text('avatar_key'),
  headline: text('headline'),
  location: text('location'),
  currentRole: text('current_role'),
  targetRole: text('target_role'),
  experience: text('experience'),
  careerGoal: text('career_goal'),
  bio: text('bio'),
  socialLinks: text('social_links', { mode: 'json' }).$type<Record<string, string>>(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const sessions = sqliteTable(
  'sessions',
  {
    id: id(),
    userId: userId(),
    expiresAt: integer('expires_at').notNull(),
    remember: integer('remember', { mode: 'boolean' }).notNull().default(true),
    userAgent: text('user_agent'),
    createdAt: createdAt(),
  },
  (t) => [index('idx_sessions_user').on(t.userId)],
);

/** Fixed-window counters for auth throttling; `key` is `<bucket>:<sha256(subject)>`, never a raw email/IP. */
export const rateLimits = sqliteTable(
  'rate_limits',
  {
    key: text('key').primaryKey(),
    count: integer('count').notNull(),
    resetAt: integer('reset_at').notNull(),
  },
  (t) => [index('idx_rate_limits_reset').on(t.resetAt)],
);

/** One-time password-reset tokens; only the SHA-256 of the raw token is stored. */
export const passwordResetTokens = sqliteTable(
  'password_reset_tokens',
  {
    id: id(),
    userId: userId(),
    tokenHash: text('token_hash').notNull(),
    expiresAt: integer('expires_at').notNull(),
    usedAt: integer('used_at'),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex('idx_prt_token_hash').on(t.tokenHash),
    index('idx_prt_user').on(t.userId),
    index('idx_prt_expires').on(t.expiresAt),
  ],
);

export const oauthAccounts = sqliteTable(
  'oauth_accounts',
  {
    provider: text('provider').notNull(),
    providerUserId: text('provider_user_id').notNull(),
    userId: userId(),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.provider, t.providerUserId] })],
);

export const userPreferences = sqliteTable('user_preferences', {
  userId: text('user_id')
    .primaryKey()
    .references(() => users.id, { onDelete: 'cascade' }),
  theme: text('theme').notNull().default('system'),
  primaryColor: text('primary_color').notNull().default('blue'),
  language: text('language').notNull().default('en'),
  timezone: text('timezone').notNull().default('Asia/Kolkata'),
  dateFormat: text('date_format'),
  weekStart: text('week_start').notNull().default('monday'),
  dailyStudyGoalMin: integer('daily_study_goal_min').notNull().default(360),
  dashboardWidgets: text('dashboard_widgets', { mode: 'json' }).$type<Record<string, boolean>>(),
  applicationDefaults: text('application_defaults', { mode: 'json' }).$type<Record<string, string>>(),
  notificationSettings: text('notification_settings', { mode: 'json' }).$type<Record<string, boolean>>(),
  quietHoursEnabled: bool('quiet_hours_enabled'),
  quietHoursStart: text('quiet_hours_start').notNull().default('22:00'),
  quietHoursEnd: text('quiet_hours_end').notNull().default('07:00'),
  notificationFrequency: text('notification_frequency').notNull().default('hourly'),
  timeFormat: text('time_format').notNull().default('12h'),
  density: text('density').notNull().default('comfortable'),
  fontSize: text('font_size').notNull().default('medium'),
  sidebarStyle: text('sidebar_style').notNull().default('expanded'),
  reduceMotion: bool('reduce_motion'),
  highContrast: bool('high_contrast'),
  updatedAt: updatedAt(),
});

// ---------- Job search ----------
export const companies = sqliteTable(
  'companies',
  {
    id: id(),
    userId: userId(),
    name: text('name').notNull(),
    logoKey: text('logo_key'),
    website: text('website'),
    industry: text('industry'),
    size: text('size'),
    notes: text('notes'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [uniqueIndex('uq_companies_user_name').on(t.userId, t.name)],
);

export const applications = sqliteTable(
  'applications',
  {
    id: id(),
    userId: userId(),
    companyId: text('company_id')
      .notNull()
      .references(() => companies.id, { onDelete: 'cascade' }),
    role: text('role').notNull(),
    location: text('location'),
    workMode: text('work_mode'),
    jobType: text('job_type'),
    status: text('status', { enum: APPLICATION_STATUSES }).notNull().default('applied'),
    appliedDate: text('applied_date'),
    nextStep: text('next_step'),
    nextStepDate: text('next_step_date'),
    jobUrl: text('job_url'),
    expectedCtc: text('expected_ctc'),
    source: text('source'),
    priority: text('priority'),
    progress: integer('progress').default(0),
    notes: text('notes'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index('idx_app_user_status').on(t.userId, t.status),
    index('idx_app_user_applied').on(t.userId, t.appliedDate),
    index('idx_app_user_next').on(t.userId, t.nextStepDate),
    index('idx_app_company').on(t.companyId),
    check('chk_app_status', sql`${t.status} IN (${inList(APPLICATION_STATUSES)})`),
    check('chk_app_work_mode', sql`${t.workMode} IS NULL OR ${t.workMode} IN (${inList(WORK_MODES)})`),
  ],
);

export const applicationEvents = sqliteTable(
  'application_events',
  {
    id: id(),
    userId: userId(),
    applicationId: text('application_id')
      .notNull()
      .references(() => applications.id, { onDelete: 'cascade' }),
    fromStatus: text('from_status'),
    toStatus: text('to_status'),
    note: text('note'),
    occurredAt: integer('occurred_at').notNull(),
  },
  (t) => [
    index('idx_app_events_app').on(t.applicationId, t.occurredAt),
    index('idx_app_events_user').on(t.userId, t.occurredAt),
  ],
);

export const interviews = sqliteTable(
  'interviews',
  {
    id: id(),
    userId: userId(),
    applicationId: text('application_id')
      .notNull()
      .references(() => applications.id, { onDelete: 'cascade' }),
    round: text('round').notNull(),
    mode: text('mode', { enum: INTERVIEW_MODES }).notNull().default('online'),
    scheduledAt: integer('scheduled_at').notNull(),
    durationMin: integer('duration_min'),
    interviewer: text('interviewer'),
    meetingLink: text('meeting_link'),
    prepTopics: text('prep_topics'),
    preparation: text('preparation'),
    feedback: text('feedback'),
    status: text('status', { enum: INTERVIEW_STATUSES }).notNull().default('upcoming'),
    notes: text('notes'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index('idx_int_user_time').on(t.userId, t.scheduledAt),
    index('idx_int_app').on(t.applicationId),
    check('chk_int_mode', sql`${t.mode} IN (${inList(INTERVIEW_MODES)})`),
    check('chk_int_status', sql`${t.status} IN (${inList(INTERVIEW_STATUSES)})`),
  ],
);

export const documents = sqliteTable(
  'documents',
  {
    id: id(),
    userId: userId(),
    applicationId: text('application_id').references(() => applications.id, { onDelete: 'cascade' }),
    interviewId: text('interview_id').references(() => interviews.id, { onDelete: 'cascade' }),
    kind: text('kind'),
    fileName: text('file_name').notNull(),
    r2Key: text('r2_key').notNull(),
    size: integer('size'),
    mime: text('mime'),
    createdAt: createdAt(),
  },
  (t) => [index('idx_docs_app').on(t.applicationId), index('idx_docs_int').on(t.interviewId)],
);

// ---------- Learning & productivity ----------
export const studyTopics = sqliteTable(
  'study_topics',
  {
    id: id(),
    userId: userId(),
    name: text('name').notNull(),
    category: text('category').notNull(),
    description: text('description'),
    icon: text('icon'),
    priority: text('priority'),
    status: text('status', { enum: STUDY_STATUSES }).notNull().default('not_started'),
    startDate: text('start_date'),
    targetDate: text('target_date'),
    estimatedHours: real('estimated_hours'),
    planningRole: text('planning_role', { enum: ['standalone','day','rollup','reference'] }).notNull().default('standalone'),
    dailyGoalHours: real('daily_goal_hours'),
    daysPerWeek: integer('days_per_week'),
    resourceLinks: text('resource_links', { mode: 'json' }).$type<string[]>(),
    notes: text('notes'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index('idx_topics_user').on(t.userId, t.status),
    check('chk_topic_status', sql`${t.status} IN (${inList(STUDY_STATUSES)})`),
  ],
);

export const studyMilestones = sqliteTable(
  'study_milestones',
  {
    id: id(),
    topicId: text('topic_id')
      .notNull()
      .references(() => studyTopics.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    done: bool('done'),
    dueDate: text('due_date'),
    sort: integer('sort'),
  },
  (t) => [index('idx_milestones_topic').on(t.topicId)],
);

export const dailyLogs = sqliteTable(
  'daily_logs',
  {
    id: id(),
    userId: userId(),
    logDate: text('log_date').notNull(),
    startTime: text('start_time').notNull(),
    endTime: text('end_time').notNull(),
    durationMin: integer('duration_min').notNull(),
    category: text('category', { enum: LOG_CATEGORIES }).notNull(),
    topicId: text('topic_id').references(() => studyTopics.id, { onDelete: 'set null' }),
    companyId: text('company_id').references(() => companies.id, { onDelete: 'set null' }),
    description: text('description').notNull(),
    progress: integer('progress'),
    important: bool('important'),
    createdAt: createdAt(),
  },
  (t) => [
    index('idx_log_user_date').on(t.userId, t.logDate),
    index('idx_log_topic').on(t.topicId),
    check('chk_log_category', sql`${t.category} IN (${inList(LOG_CATEGORIES)})`),
  ],
);

export const targets = sqliteTable(
  'targets',
  {
    id: id(),
    userId: userId(),
    title: text('title').notNull(),
    description: text('description'),
    category: text('category').notNull(),
    type: text('type', { enum: TARGET_TYPES }).notNull().default('count'),
    period: text('period'),
    targetValue: real('target_value').notNull(),
    currentValue: real('current_value').notNull().default(0),
    startDate: text('start_date').notNull(),
    targetDate: text('target_date').notNull(),
    priority: text('priority'),
    status: text('status').notNull().default('in_progress'),
    autoTrack: bool('auto_track'),
    notes: text('notes'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index('idx_targets_user').on(t.userId, t.targetDate),
    check('chk_target_type', sql`${t.type} IN (${inList(TARGET_TYPES)})`),
  ],
);

export const targetMilestones = sqliteTable(
  'target_milestones',
  {
    id: id(),
    targetId: text('target_id')
      .notNull()
      .references(() => targets.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    done: bool('done'),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: createdAt(),
  },
  (t) => [index('idx_tm_target').on(t.targetId)],
);

export const tasks = sqliteTable(
  'tasks',
  {
    id: id(),
    userId: userId(),
    title: text('title').notNull(),
    category: text('category'),
    priority: text('priority'),
    dueDate: text('due_date'),
    dueTime: text('due_time'),
    durationMin: integer('duration_min'),
    status: text('status', { enum: TASK_STATUSES }).notNull().default('pending'),
    done: bool('done'),
    targetId: text('target_id').references(() => targets.id, { onDelete: 'set null' }),
    studyTopicId: text('study_topic_id').references(() => studyTopics.id, { onDelete: 'set null' }),
    /** Start of the currently running timer segment; null when not running. */
    startedAt: integer('started_at'),
    actualMin: integer('actual_min').notNull().default(0),
    completedAt: integer('completed_at'),
    /** Set only for explicit skips (status `cancel`); a plain cancel leaves it null. */
    skipReason: text('skip_reason'),
    missCount: integer('miss_count').notNull().default(0),
    notes: text('notes'),
    originalDueDate: text('original_due_date'),
    recurrenceId: text('recurrence_id').references(() => scheduleRecurrences.id, { onDelete: 'set null' }),
    /** Minutes before `due_time` to send a start reminder; null = no reminder. */
    reminderMin: integer('reminder_min'),
    createdAt: createdAt(),
  },
  (t) => [
    index('idx_tasks_user_due').on(t.userId, t.dueDate),
    index('idx_tasks_user_status').on(t.userId, t.status),
    index('idx_tasks_topic').on(t.userId, t.studyTopicId),
    check('chk_task_status', sql`${t.status} IN (${inList(TASK_STATUSES)})`),
  ],
);

export const calendarEvents = sqliteTable(
  'calendar_events',
  {
    id: id(),
    userId: userId(),
    title: text('title').notNull(),
    type: text('type').notNull(),
    startsAt: integer('starts_at').notNull(),
    endsAt: integer('ends_at'),
    description: text('description'),
    createdAt: createdAt(),
  },
  (t) => [index('idx_cal_user_start').on(t.userId, t.startsAt)],
);

export const notes = sqliteTable(
  'notes',
  {
    id: id(),
    userId: userId(),
    title: text('title').notNull(),
    category: text('category').notNull(),
    content: text('content').notNull().default(''),
    pinned: bool('pinned'),
    companyId: text('company_id').references(() => companies.id, { onDelete: 'set null' }),
    applicationId: text('application_id').references(() => applications.id, { onDelete: 'set null' }),
    topicId: text('topic_id').references(() => studyTopics.id, { onDelete: 'set null' }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index('idx_notes_user').on(t.userId, t.updatedAt)],
);

export const resources = sqliteTable(
  'resources',
  {
    id: id(),
    userId: userId(),
    title: text('title').notNull(),
    description: text('description'),
    type: text('type', { enum: RESOURCE_TYPES }).notNull(),
    category: text('category'),
    url: text('url'),
    r2Key: text('r2_key'),
    durationMin: integer('duration_min'),
    pages: integer('pages'),
    thumbnailUrl: text('thumbnail_url'),
    bookmarked: bool('bookmarked'),
    isRead: bool('is_read'),
    topicId: text('topic_id').references(() => studyTopics.id, { onDelete: 'set null' }),
    notes: text('notes'),
    createdAt: createdAt(),
  },
  (t) => [
    index('idx_resources_user').on(t.userId, t.category),
    check('chk_resource_type', sql`${t.type} IN (${inList(RESOURCE_TYPES)})`),
  ],
);

// ---------- Cross-cutting ----------
export const tags = sqliteTable(
  'tags',
  {
    id: id(),
    userId: userId(),
    name: text('name').notNull(),
    color: text('color'),
  },
  (t) => [uniqueIndex('uq_tags_user_name').on(t.userId, t.name)],
);

export const taggings = sqliteTable(
  'taggings',
  {
    tagId: text('tag_id')
      .notNull()
      .references(() => tags.id, { onDelete: 'cascade' }),
    entityType: text('entity_type').notNull(),
    entityId: text('entity_id').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.tagId, t.entityType, t.entityId] }),
    index('idx_taggings_entity').on(t.entityType, t.entityId),
  ],
);

export const activities = sqliteTable(
  'activities',
  {
    id: id(),
    userId: userId(),
    action: text('action').notNull(),
    entityType: text('entity_type'),
    entityId: text('entity_id'),
    summary: text('summary').notNull(),
    createdAt: createdAt(),
  },
  (t) => [index('idx_act_user_time').on(t.userId, t.createdAt)],
);

export const notifications = sqliteTable(
  'notifications',
  {
    id: id(),
    userId: userId(),
    kind: text('kind').notNull(),
    title: text('title').notNull(),
    link: text('link'),
    dedupeKey: text('dedupe_key'),
    readAt: integer('read_at'),
    createdAt: createdAt(),
  },
  (t) => [
    index('idx_notif_user').on(t.userId, t.createdAt),
    uniqueIndex('uq_notif_dedupe').on(t.userId, t.dedupeKey),
  ],
);

// ---------- Dev journal ----------
export const microservices = sqliteTable(
  'microservices',
  {
    id: id(),
    userId: userId(),
    name: text('name').notNull(),
    icon: text('icon'),
    color: text('color'),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex('uq_ms_user_name').on(t.userId, t.name)],
);

export const codeChanges = sqliteTable(
  'code_changes',
  {
    id: id(),
    userId: userId(),
    microserviceId: text('microservice_id')
      .notNull()
      .references(() => microservices.id, { onDelete: 'cascade' }),
    environment: text('environment', { enum: ENVIRONMENTS }).notNull(),
    title: text('title').notNull().default(''),
    purpose: text('purpose').notNull(),
    ticket: text('ticket'),
    changeType: text('change_type'),
    status: text('status', { enum: CODE_CHANGE_STATUSES }).notNull().default('in_progress'),
    sprint: text('sprint'),
    additions: integer('additions').notNull().default(0),
    deletions: integer('deletions').notNull().default(0),
    commitRef: text('commit_ref'),
    commitMessage: text('commit_message'),
    prNumber: text('pr_number'),
    additionalNotes: text('additional_notes'),
    changedAt: integer('changed_at').notNull(),
    deployedAt: integer('deployed_at'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index('idx_cc_user_time').on(t.userId, t.changedAt),
    index('idx_cc_ms').on(t.microserviceId),
    check('chk_cc_env', sql`${t.environment} IN (${inList(ENVIRONMENTS)})`),
    check('chk_cc_status', sql`${t.status} IN (${inList(CODE_CHANGE_STATUSES)})`),
  ],
);

export const codeChangeFiles = sqliteTable(
  'code_change_files',
  {
    id: id(),
    codeChangeId: text('code_change_id')
      .notNull()
      .references(() => codeChanges.id, { onDelete: 'cascade' }),
    path: text('path').notNull(),
    additions: integer('additions'),
    deletions: integer('deletions'),
    note: text('note'),
    changeKind: text('change_kind', { enum: FILE_CHANGE_KINDS }),
    diffText: text('diff_text'),
    sortOrder: integer('sort_order').notNull().default(0),
  },
  (t) => [
    index('idx_ccf_change').on(t.codeChangeId),
    check('chk_ccf_kind', sql`${t.changeKind} IS NULL OR ${t.changeKind} IN (${inList(FILE_CHANGE_KINDS)})`),
  ],
);

export const journalEntries = sqliteTable(
  'journal_entries',
  {
    id: id(),
    userId: userId(),
    entryDate: text('entry_date').notNull(),
    title: text('title').notNull(),
    body: text('body'),
    reflectionSummary: text('reflection_summary'),
    category: text('category').notNull().default('work'),
    mood: text('mood'),
    codeChangeId: text('code_change_id').references(() => codeChanges.id, { onDelete: 'set null' }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index('idx_journal_user_date').on(t.userId, t.entryDate)],
);

export const journalItems = sqliteTable(
  'journal_items',
  {
    id: id(),
    entryId: text('entry_id')
      .notNull()
      .references(() => journalEntries.id, { onDelete: 'cascade' }),
    kind: text('kind', { enum: JOURNAL_ITEM_KINDS }).notNull(),
    text: text('text').notNull(),
    done: bool('done'),
    dueDate: text('due_date'),
  },
  (t) => [
    index('idx_journal_items_entry').on(t.entryId),
    check('chk_ji_kind', sql`${t.kind} IN (${inList(JOURNAL_ITEM_KINDS)})`),
  ],
);

export const weakPoints = sqliteTable(
  'weak_points',
  {
    id: id(),
    userId: userId(),
    title: text('title').notNull(),
    category: text('category'),
    description: text('description'),
    actionPlan: text('action_plan'),
    progress: integer('progress').notNull().default(0),
    status: text('status').notNull().default('not_started'),
    priority: text('priority'),
    currentLevel: text('current_level'),
    targetLevel: text('target_level'),
    successCriteria: text('success_criteria'),
    confidenceLevel: text('confidence_level'),
    whyThisMatters: text('why_this_matters'),
    rootCause: text('root_cause'),
    identifiedSourceType: text('identified_source_type'),
    identifiedSourceText: text('identified_source_text'),
    practiceMethod: text('practice_method'),
    timeCommitment: text('time_commitment'),
    reviewFrequency: text('review_frequency'),
    nextReviewDate: text('next_review_date'),
    targetDate: text('target_date'),
    resolvedAt: integer('resolved_at'),
    resolutionNotes: text('resolution_notes'),
    additionalNotes: text('additional_notes'),
    lastPracticedAt: integer('last_practiced_at'),
    journalEntryId: text('journal_entry_id').references(() => journalEntries.id, { onDelete: 'set null' }),
    resourceId: text('resource_id').references(() => resources.id, { onDelete: 'set null' }),
    taskId: text('task_id').references(() => tasks.id, { onDelete: 'set null' }),
    studyTopicId: text('study_topic_id').references(() => studyTopics.id, { onDelete: 'set null' }),
    targetId: text('target_id').references(() => targets.id, { onDelete: 'set null' }),
    conceptKey: text('concept_key'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index('idx_weak_user').on(t.userId),
    index('idx_weak_next_review').on(t.userId, t.nextReviewDate),
    index('idx_weak_target').on(t.userId, t.targetId),
    uniqueIndex('uq_weak_concept').on(t.userId, t.conceptKey),
  ],
);

/** Progress history for weak points; improvement rate is derived from these snapshots. */
export const weakPointLogs = sqliteTable(
  'weak_point_logs',
  {
    id: id(),
    userId: userId(),
    weakPointId: text('weak_point_id')
      .notNull()
      .references(() => weakPoints.id, { onDelete: 'cascade' }),
    progress: integer('progress').notNull(),
    note: text('note'),
    createdAt: createdAt(),
  },
  (t) => [index('idx_wpl_point_time').on(t.weakPointId, t.createdAt), index('idx_wpl_user_time').on(t.userId, t.createdAt)],
);

export const weakPointActions = sqliteTable(
  'weak_point_actions',
  {
    id: id(),
    userId: userId(),
    weakPointId: text('weak_point_id')
      .notNull()
      .references(() => weakPoints.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    dueDate: text('due_date'),
    completed: bool('completed'),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index('idx_wpa_point').on(t.weakPointId)],
);

export const weakPointMilestones = sqliteTable(
  'weak_point_milestones',
  {
    id: id(),
    userId: userId(),
    weakPointId: text('weak_point_id')
      .notNull()
      .references(() => weakPoints.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    targetPercent: integer('target_percent').notNull(),
    targetDate: text('target_date'),
    completed: bool('completed'),
    completedAt: integer('completed_at'),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: createdAt(),
  },
  (t) => [index('idx_wpm_point').on(t.weakPointId)],
);

export const weakPointLinks = sqliteTable(
  'weak_point_links',
  {
    id: id(),
    userId: userId(),
    weakPointId: text('weak_point_id')
      .notNull()
      .references(() => weakPoints.id, { onDelete: 'cascade' }),
    linkType: text('link_type', { enum: WEAK_POINT_LINK_TYPES }).notNull(),
    entityId: text('entity_id'),
    label: text('label'),
    url: text('url'),
    createdAt: createdAt(),
  },
  (t) => [
    index('idx_wplnk_point').on(t.weakPointId),
    check('chk_wplnk_type', sql`${t.linkType} IN (${inList(WEAK_POINT_LINK_TYPES)})`),
  ],
);

// ---------- Communication practice ----------
/**
 * One row per practice entry. Kind-specific columns are nullable; `done` means practiced/learned/completed.
 */
export const communicationEntries = sqliteTable(
  'communication_entries',
  {
    id: id(),
    userId: userId(),
    kind: text('kind', { enum: COMMUNICATION_KINDS }).notNull(),
    title: text('title').notNull(),
    body: text('body'),
    example: text('example'),
    category: text('category'),
    topic: text('topic'),
    situation: text('situation'),
    tone: text('tone'),
    status: text('status'),
    priority: text('priority'),
    difficulty: text('difficulty'),
    confidenceLevel: text('confidence_level'),
    source: text('source'),
    favorite: bool('favorite'),
    done: bool('done'),
    durationMin: integer('duration_min'),
    entryDate: text('entry_date').notNull(),
    nextReviewDate: text('next_review_date'),
    notes: text('notes'),
    weakPointId: text('weak_point_id').references(() => weakPoints.id, { onDelete: 'set null' }),
    journalEntryId: text('journal_entry_id').references(() => journalEntries.id, { onDelete: 'set null' }),
    studyTopicId: text('study_topic_id').references(() => studyTopics.id, { onDelete: 'set null' }),
    taskId: text('task_id').references(() => tasks.id, { onDelete: 'set null' }),
    interviewId: text('interview_id').references(() => interviews.id, { onDelete: 'set null' }),
    originalSentence: text('original_sentence'),
    improvedSentence: text('improved_sentence'),
    nativeMeaning: text('native_meaning'),
    usageContext: text('usage_context'),
    grammarPoint: text('grammar_point'),
    grammarExplanation: text('grammar_explanation'),
    commonMistakes: text('common_mistakes', { mode: 'json' }).$type<string[]>(),
    alternativeSentences: text('alternative_sentences', { mode: 'json' }).$type<string[]>(),
    originalThought: text('original_thought'),
    improvedEnglish: text('improved_english'),
    reflection: text('reflection'),
    word: text('word'),
    meaning: text('meaning'),
    pronunciation: text('pronunciation'),
    partOfSpeech: text('part_of_speech'),
    exampleSentence: text('example_sentence'),
    ownSentence: text('own_sentence'),
    synonyms: text('synonyms', { mode: 'json' }).$type<string[]>(),
    antonyms: text('antonyms', { mode: 'json' }).$type<string[]>(),
    grammarTopic: text('grammar_topic'),
    ruleText: text('rule_text'),
    explanation: text('explanation'),
    correctExample: text('correct_example'),
    incorrectExample: text('incorrect_example'),
    correctedVersion: text('corrected_version'),
    practiceNotes: text('practice_notes'),
    speakingTopic: text('speaking_topic'),
    speakingPrompt: text('speaking_prompt'),
    wordsSpoken: integer('words_spoken'),
    pauseCount: integer('pause_count'),
    fillerWordsCount: integer('filler_words_count'),
    pronunciationScore: integer('pronunciation_score'),
    fluencyScore: integer('fluency_score'),
    grammarScore: integer('grammar_score'),
    confidenceBefore: text('confidence_before'),
    confidenceAfter: text('confidence_after'),
    whatWentWell: text('what_went_well'),
    whatToImprove: text('what_to_improve'),
    nextPracticeGoal: text('next_practice_goal'),
    audioKey: text('audio_key'),
    audioMime: text('audio_mime'),
    audioSize: integer('audio_size'),
    audioDurationSec: integer('audio_duration_sec'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index('idx_comm_user_kind').on(t.userId, t.kind, t.createdAt),
    index('idx_comm_user_date').on(t.userId, t.entryDate),
    index('idx_comm_next_review').on(t.userId, t.nextReviewDate),
    check('chk_comm_kind', sql`${t.kind} IN (${inList(COMMUNICATION_KINDS)})`),
  ],
);

/** A repeating schedule. Occurrences are tasks generated up to `generatedUntil`, so deleted ones are not recreated. */
export const scheduleRecurrences = sqliteTable(
  'schedule_recurrences',
  {
    id: id(),
    userId: userId(),
    title: text('title').notNull(),
    category: text('category').notNull(),
    priority: text('priority'),
    daysOfWeek: text('days_of_week').notNull(),
    startTime: text('start_time').notNull(),
    durationMin: integer('duration_min').notNull(),
    startDate: text('start_date').notNull(),
    endDate: text('end_date'),
    targetId: text('target_id').references(() => targets.id, { onDelete: 'set null' }),
    studyTopicId: text('study_topic_id').references(() => studyTopics.id, { onDelete: 'set null' }),
    notes: text('notes'),
    /** Copied to each generated occurrence as `tasks.reminder_min`. */
    reminderMin: integer('reminder_min'),
    active: integer('active', { mode: 'boolean' }).notNull().default(true),
    generatedUntil: text('generated_until'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index('idx_recur_user').on(t.userId, t.active)],
);

export const scheduleSettings = sqliteTable('schedule_settings', {
  userId: text('user_id')
    .primaryKey()
    .references(() => users.id, { onDelete: 'cascade' }),
  autoRecover: bool('auto_recover'),
  templates: text('templates', { mode: 'json' }).notNull(),
  dayMap: text('day_map', { mode: 'json' }).notNull(),
  overrides: text('overrides', { mode: 'json' }).notNull(),
  updatedAt: updatedAt(),
});

/** A scored interview or communication attempt. Drives weak points and revision tasks. */
export const assessmentAttempts = sqliteTable(
  'assessment_attempts',
  {
    id: id(),
    userId: userId(),
    kind: text('kind').notNull(),
    question: text('question').notNull(),
    category: text('category'),
    difficulty: text('difficulty'),
    myAnswer: text('my_answer'),
    expectedAnswer: text('expected_answer'),
    score: integer('score').notNull(),
    concept: text('concept').notNull(),
    weakPointId: text('weak_point_id').references(() => weakPoints.id, { onDelete: 'set null' }),
    targetId: text('target_id').references(() => targets.id, { onDelete: 'set null' }),
    studyTopicId: text('study_topic_id').references(() => studyTopics.id, { onDelete: 'set null' }),
    revisionTaskId: text('revision_task_id').references(() => tasks.id, { onDelete: 'set null' }),
    dedupeKey: text('dedupe_key'),
    createdAt: createdAt(),
  },
  (t) => [
    index('idx_assessment_user').on(t.userId, t.createdAt),
    index('idx_assessment_weak').on(t.weakPointId, t.createdAt),
    uniqueIndex('uq_assessment_dedupe').on(t.userId, t.dedupeKey),
  ],
);

// ---------- Salary Intelligence (owner-only; amounts are annual rupees) ----------
export const salaryProfiles = sqliteTable('salary_profiles', {
  userId: text('user_id')
    .primaryKey()
    .references(() => users.id, { onDelete: 'cascade' }),
  currentCompany: text('current_company'),
  currentTitle: text('current_title'),
  experienceYears: real('experience_years'),
  currentCtc: integer('current_ctc'),
  fixedAnnual: integer('fixed_annual'),
  variableAnnual: integer('variable_annual'),
  annualBonus: integer('annual_bonus'),
  otherBenefits: text('other_benefits'),
  noticePeriodDays: integer('notice_period_days'),
  currentLocation: text('current_location'),
  preferredLocations: text('preferred_locations', { mode: 'json' }).$type<string[]>(),
  preferredRoles: text('preferred_roles', { mode: 'json' }).$type<string[]>(),
  minAcceptable: integer('min_acceptable'),
  targetCtc: integer('target_ctc'),
  aspirationalCtc: integer('aspirational_ctc'),
  lastIncrementPct: real('last_increment_pct'),
  lastIncrementDate: text('last_increment_date'),
  expectedJoiningDate: text('expected_joining_date'),
  monthlyDeductions: integer('monthly_deductions'),
  /** False until the owner confirms the values; unconfirmed figures are shown as assumptions. */
  confirmed: bool('confirmed'),
  confirmedAt: integer('confirmed_at'),
  updatedAt: updatedAt(),
});

/** Dated market snapshots. Never merged across salary types; stale rows are excluded from estimates. */
export const salaryBenchmarks = sqliteTable(
  'salary_benchmarks',
  {
    id: id(),
    userId: userId(),
    source: text('source').notNull(),
    sourceUrl: text('source_url'),
    retrievedDate: text('retrieved_date').notNull(),
    periodLabel: text('period_label'),
    salaryType: text('salary_type').notNull(),
    role: text('role').notNull(),
    company: text('company'),
    companyType: text('company_type'),
    location: text('location').notNull(),
    experienceMin: real('experience_min'),
    experienceMax: real('experience_max'),
    level: text('level'),
    specialization: text('specialization'),
    minAnnual: integer('min_annual'),
    medianAnnual: integer('median_annual'),
    maxAnnual: integer('max_annual'),
    sampleSize: integer('sample_size'),
    confidence: text('confidence').notNull().default('low'),
    limitations: text('limitations'),
    notes: text('notes'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index('idx_bench_user').on(t.userId, t.retrievedDate)],
);

export const salaryOffers = sqliteTable(
  'salary_offers',
  {
    id: id(),
    userId: userId(),
    applicationId: text('application_id').references(() => applications.id, { onDelete: 'set null' }),
    company: text('company').notNull(),
    role: text('role').notNull(),
    location: text('location'),
    workMode: text('work_mode'),
    fixedAnnual: integer('fixed_annual').notNull(),
    variableAnnual: integer('variable_annual'),
    joiningBonus: integer('joining_bonus'),
    joiningBonusClawback: text('joining_bonus_clawback'),
    retentionBonus: integer('retention_bonus'),
    retentionAfterMonths: integer('retention_after_months'),
    equityAnnualValue: integer('equity_annual_value'),
    equityNotes: text('equity_notes'),
    vestingSchedule: text('vesting_schedule'),
    benefits: text('benefits'),
    joiningConstraints: text('joining_constraints'),
    wlbNotes: text('wlb_notes'),
    expiryDate: text('expiry_date'),
    status: text('status').notNull().default('received'),
    pros: text('pros', { mode: 'json' }).$type<string[]>(),
    cons: text('cons', { mode: 'json' }).$type<string[]>(),
    notes: text('notes'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index('idx_offers_user').on(t.userId, t.status)],
);

export const salaryNegotiations = sqliteTable(
  'salary_negotiations',
  {
    id: id(),
    userId: userId(),
    company: text('company').notNull(),
    applicationId: text('application_id').references(() => applications.id, { onDelete: 'set null' }),
    offerId: text('offer_id').references(() => salaryOffers.id, { onDelete: 'set null' }),
    recruiterName: text('recruiter_name'),
    discussionDate: text('discussion_date').notNull(),
    initialExpectation: integer('initial_expectation'),
    companyBudget: integer('company_budget'),
    firstOffer: integer('first_offer'),
    counterOffer: integer('counter_offer'),
    finalOffer: integer('final_offer'),
    nextFollowUp: text('next_follow_up'),
    followUpTaskId: text('follow_up_task_id').references(() => tasks.id, { onDelete: 'set null' }),
    outcome: text('outcome').notNull().default('open'),
    notes: text('notes'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index('idx_negotiations_user').on(t.userId, t.discussionDate)],
);

export const salaryJobPosts = sqliteTable(
  'salary_job_posts',
  {
    id: id(),
    userId: userId(),
    company: text('company'),
    role: text('role').notNull(),
    url: text('url'),
    location: text('location'),
    retrievedDate: text('retrieved_date').notNull(),
    salaryMin: integer('salary_min'),
    salaryMax: integer('salary_max'),
    salaryType: text('salary_type'),
    description: text('description').notNull(),
    applicationId: text('application_id').references(() => applications.id, { onDelete: 'set null' }),
    createdAt: createdAt(),
  },
  (t) => [index('idx_job_posts_user').on(t.userId, t.retrievedDate)],
);

export const salaryResumes = sqliteTable(
  'salary_resumes',
  {
    id: id(),
    userId: userId(),
    fileKey: text('file_key'),
    fileName: text('file_name'),
    fileSize: integer('file_size'),
    text: text('text').notNull(),
    analysis: text('analysis', { mode: 'json' }).notNull(),
    createdAt: createdAt(),
  },
  (t) => [index('idx_resumes_user').on(t.userId, t.createdAt)],
);

export const salaryPracticeAttempts = sqliteTable(
  'salary_practice_attempts',
  {
    id: id(),
    userId: userId(),
    scenario: text('scenario').notNull(),
    turn: integer('turn').notNull().default(0),
    question: text('question').notNull(),
    answer: text('answer').notNull(),
    clarity: integer('clarity').notNull(),
    professionalism: integer('professionalism').notNull(),
    strategy: integer('strategy').notNull(),
    overall: integer('overall').notNull(),
    feedback: text('feedback', { mode: 'json' }).notNull(),
    assessmentId: text('assessment_id').references(() => assessmentAttempts.id, { onDelete: 'set null' }),
    createdAt: createdAt(),
  },
  (t) => [index('idx_practice_user').on(t.userId, t.createdAt)],
);

// Self-care uses the same validated contract on web and mobile.
export const careEntries = sqliteTable('care_entries', {
  id: id(), userId: userId(), module: text('module').notNull(), kind: text('kind').notNull(), repeat: text('repeat').notNull().default('none'),
  title: text('title').notNull(), date: text('date').notNull(), time: text('time').notNull(),
  amount: real('amount').notNull(), status: text('status').notNull(), parentId: text('parent_id'),
  fileKey: text('file_key'), fileName: text('file_name'),
  notes: text('notes').notNull().default(''), details: text('details', { mode: 'json' }).$type<Record<string, string | number>>().notNull(),
  createdAt: createdAt(), updatedAt: updatedAt(),
}, t => [index('idx_care_user_module_date').on(t.userId, t.module, t.date), index('idx_care_parent').on(t.parentId)]);
export const careGoals = sqliteTable('care_goals', {
  userId: userId(), module: text('module').notNull(), target: real('target').notNull(), updatedAt: updatedAt(),
}, t => [primaryKey({ columns: [t.userId, t.module] })]);
export const careReminders = sqliteTable('care_reminders', {
  id: id(), userId: userId(), module: text('module').notNull(), title: text('title').notNull(),
  date: text('date').notNull(), time: text('time').notNull(), repeat: text('repeat').notNull(),
  enabled: bool('enabled'), weekdays: text('weekdays').notNull().default(''), timezone: text('timezone').notNull(), createdAt: createdAt(), updatedAt: updatedAt(),
}, t => [index('idx_care_reminder_user').on(t.userId)]);

export const learningCurricula = sqliteTable('learning_curricula', {
  userId: userId(), importKey: text('import_key').notNull(), title: text('title').notNull(),
  contentHash: text('content_hash').notNull(), manifestJson: text('manifest_json').notNull(), updatedAt: updatedAt(),
}, t => [primaryKey({columns:[t.userId,t.importKey]}), check('chk_learning_manifest_json',sql`json_valid(${t.manifestJson})`)]);
export const learningDrillDrafts = sqliteTable('learning_drill_drafts',{
  userId: userId(), drillKey:text('drill_key').notNull(),language:text('language').notNull(),
  draft:text('draft').notNull(),selfScore:integer('self_score'),updatedAt:updatedAt(),
}, t=>[primaryKey({columns:[t.userId,t.drillKey]}),check('chk_drill_score',sql`${t.selfScore} BETWEEN 0 AND 30`)]);
export const learningReviews = sqliteTable('learning_reviews',{
  id:id(), userId:userId(),concept:text('concept').notNull(),prompt:text('prompt').notNull(),answer:text('answer').notNull(),
  dueDate:text('due_date').notNull(),step:integer('step').notNull().default(0),version:integer('version').notNull().default(0),updatedAt:updatedAt(),
  sourceKind:text('source_kind',{enum:['mcq','coding','interview','manual']}).notNull().default('mcq'),sourceKey:text('source_key'),archivedAt:integer('archived_at'),
},t=>[index('idx_learning_reviews_due').on(t.userId,t.dueDate),uniqueIndex('idx_review_source').on(t.userId,t.sourceKey).where(sql`${t.sourceKey} IS NOT NULL`),index('idx_review_active_due').on(t.userId,t.archivedAt,t.dueDate)]);

export const revisionEvents=sqliteTable('revision_events',{
 id:id(),userId:userId(),cardId:text('card_id').notNull().references(()=>learningReviews.id,{onDelete:'cascade'}),cardVersion:integer('card_version').notNull(),rating:text('rating',{enum:['again','hard','good','easy']}).notNull(),sourceKind:text('source_kind',{enum:['mcq','coding','interview','manual']}).notNull(),ratedDate:text('rated_date').notNull(),previousStep:integer('previous_step').notNull(),nextStep:integer('next_step').notNull(),nextDueDate:text('next_due_date').notNull(),createdAt:createdAt()
},t=>[uniqueIndex('revision_events_card_version').on(t.cardId,t.cardVersion),index('idx_revision_events_day').on(t.userId,t.ratedDate)]);

export const codingAttempts=sqliteTable('coding_attempts',{
 id:id(),userId:userId(),mode:text('mode',{enum:['practice','timed']}).notNull(),packKey:text('pack_key').notNull(),title:text('title').notNull(),
 problemIds:text('problem_ids').notNull(),answersJson:text('answers_json').notNull().default('{}'),status:text('status',{enum:['in_progress','submitted','expired']}).notNull().default('in_progress'),
 score:integer('score'),version:integer('version').notNull().default(0),createdAt:createdAt(),deadlineAt:integer('deadline_at'),submittedAt:integer('submitted_at'),updatedAt:updatedAt()
},t=>[index('idx_coding_attempts_user').on(t.userId,t.updatedAt),uniqueIndex('idx_coding_active_pack').on(t.userId,t.mode,t.packKey).where(sql`${t.status}='in_progress'`)]);
export const interviewPracticeSessions=sqliteTable('interview_practice_sessions',{
 id:id(),userId:userId(),packKey:text('pack_key').notNull(),title:text('title').notNull(),questionIds:text('question_ids').notNull(),answersJson:text('answers_json').notNull().default('{}'),
 status:text('status',{enum:['in_progress','submitted','expired']}).notNull().default('in_progress'),score:integer('score'),version:integer('version').notNull().default(0),
 createdAt:createdAt(),deadlineAt:integer('deadline_at').notNull(),submittedAt:integer('submitted_at'),updatedAt:updatedAt()
},t=>[index('idx_interview_practice_user').on(t.userId,t.updatedAt),uniqueIndex('idx_interview_practice_active_pack').on(t.userId,t.packKey).where(sql`${t.status}='in_progress'`)]);
export const interviewAiFeedback=sqliteTable('interview_ai_feedback',{
 sessionId:text('session_id').notNull().references(()=>interviewPracticeSessions.id,{onDelete:'cascade'}),questionId:text('question_id').notNull(),userId:userId(),
 status:text('status',{enum:['pending','complete','failed']}).notNull(),resultJson:text('result_json'),model:text('model').notNull(),createdAt:createdAt(),updatedAt:updatedAt()
},t=>[primaryKey({columns:[t.sessionId,t.questionId]}),index('idx_interview_feedback_user').on(t.userId,t.createdAt)]);

export const interviewCoachSessions=sqliteTable('interview_coach_sessions',{
 id:text('id').primaryKey(),userId:userId(),profile:text('profile').notNull(),role:text('role').notNull(),context:text('context').notNull(),mode:text('mode',{enum:['guided','ai']}).notNull(),
 planJson:text('plan_json').notNull(),turnsJson:text('turns_json').notNull(),status:text('status',{enum:['active','complete','expired']}).notNull(),version:integer('version').notNull().default(1),
 pendingAt:integer('pending_at'),createdAt:createdAt(),deadlineAt:integer('deadline_at').notNull(),updatedAt:updatedAt()
},t=>[index('coach_session_history').on(t.userId,t.createdAt),uniqueIndex('coach_one_active').on(t.userId).where(sql`${t.status}='active'`)]);
export const interviewCoachUsage=sqliteTable('interview_coach_usage',{
 id:text('id').primaryKey(),userId:userId(),sessionId:text('session_id').notNull().references(()=>interviewCoachSessions.id,{onDelete:'cascade'}),operationKey:text('operation_key').notNull(),
 kind:text('kind',{enum:['feedback','transcription']}).notNull(),status:text('status',{enum:['pending','complete','failed']}).notNull(),
 createdAt:createdAt(),updatedAt:updatedAt()
},t=>[uniqueIndex('coach_usage_operation').on(t.sessionId,t.operationKey),index('coach_usage_day').on(t.userId,t.createdAt)]);

export const revisionPreferences=sqliteTable('revision_preferences',{
 userId:text('user_id').primaryKey().references(()=>users.id,{onDelete:'cascade'}),dailyMinutes:integer('daily_minutes').notNull(),createdAt:createdAt(),updatedAt:updatedAt(),
});

export const careerPlans=sqliteTable('career_plans',{
 id:id(),userId:userId(),applicationId:text('application_id').references(()=>applications.id,{onDelete:'set null'}),
 resumeId:text('resume_id').references(()=>salaryResumes.id,{onDelete:'set null'}),jobPostId:text('job_post_id').references(()=>salaryJobPosts.id,{onDelete:'set null'}),
 company:text('company').notNull(),role:text('role').notNull(),description:text('description').notNull(),reportJson:text('report_json').notNull(),completedJson:text('completed_json').notNull().default('[]'),
 version:integer('version').notNull().default(0),archivedAt:integer('archived_at'),requestId:text('request_id').notNull(),requestHash:text('request_hash').notNull(),createdAt:createdAt(),updatedAt:updatedAt()
},t=>[uniqueIndex('idx_career_request').on(t.userId,t.requestId),index('idx_career_plans_user').on(t.userId,t.updatedAt)]);
