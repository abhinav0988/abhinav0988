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
    done: bool('done'),
    targetId: text('target_id').references(() => targets.id, { onDelete: 'set null' }),
    createdAt: createdAt(),
  },
  (t) => [index('idx_tasks_user_due').on(t.userId, t.dueDate)],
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
    purpose: text('purpose').notNull(),
    ticket: text('ticket'),
    changeType: text('change_type'),
    status: text('status', { enum: CODE_CHANGE_STATUSES }).notNull().default('in_progress'),
    additions: integer('additions').notNull().default(0),
    deletions: integer('deletions').notNull().default(0),
    commitRef: text('commit_ref'),
    prNumber: text('pr_number'),
    changedAt: integer('changed_at').notNull(),
    deployedAt: integer('deployed_at'),
    createdAt: createdAt(),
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
    category: text('category').notNull().default('work'),
    mood: text('mood'),
    codeChangeId: text('code_change_id').references(() => codeChanges.id, { onDelete: 'set null' }),
    createdAt: createdAt(),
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
    description: text('description'),
    actionPlan: text('action_plan'),
    progress: integer('progress').notNull().default(0),
    status: text('status').notNull().default('not_started'),
    priority: text('priority'),
    targetDate: text('target_date'),
    lastPracticedAt: integer('last_practiced_at'),
    journalEntryId: text('journal_entry_id').references(() => journalEntries.id, { onDelete: 'set null' }),
    resourceId: text('resource_id').references(() => resources.id, { onDelete: 'set null' }),
    taskId: text('task_id').references(() => tasks.id, { onDelete: 'set null' }),
    createdAt: createdAt(),
  },
  (t) => [index('idx_weak_user').on(t.userId)],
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

// ---------- Communication practice ----------
/**
 * `title` holds the sentence / thought title / word / speaking topic / grammar topic, `body` the
 * thought text / meaning / session notes / grammar notes. `done` means practiced, learned or completed.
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
    favorite: bool('favorite'),
    done: bool('done'),
    durationMin: integer('duration_min'),
    entryDate: text('entry_date').notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index('idx_comm_user_kind').on(t.userId, t.kind, t.createdAt),
    index('idx_comm_user_date').on(t.userId, t.entryDate),
    check('chk_comm_kind', sql`${t.kind} IN (${inList(COMMUNICATION_KINDS)})`),
  ],
);
