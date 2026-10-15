import {
  CALENDAR_EVENT_TYPES,
  calendarEventSchema,
  calendarEventUpdateSchema,
  dailyLogSchema,
  dailyLogUpdateSchema,
  labelOf,
  LOG_CATEGORIES,
  NOTE_CATEGORIES,
  noteSchema,
  noteUpdateSchema,
  PRIORITIES,
  REMINDER_OFFSETS,
  RESOURCE_CATEGORIES,
  RESOURCE_TYPES,
  resourceSchema,
  resourceUpdateSchema,
  STUDY_CATEGORIES,
  STUDY_STATUSES,
  studyTopicSchema,
  studyTopicUpdateSchema,
  TARGET_CATEGORIES,
  TARGET_PERIODS,
  TARGET_STATUSES,
  TARGET_TYPES,
  targetSchema,
  targetUpdateSchema,
  TASK_CATEGORIES,
  TASK_STATUSES,
  taskSchema,
  taskUpdateSchema,
  type CalendarEventRow,
  type DailyLog,
  type Note,
  type Resource,
  type StudyTopic,
  type Target,
  type Task,
} from '@progressstack/shared';
import { TaskConflicts } from '@/features/schedule/components';
import { addDays, fmtDate, fmtDateTime, fmtMinutes, fmtTime, isoDate, pct } from '@/core/format';
import { categoryColor } from '@/theme/tokens';
import { LinkedList } from '../common/LinkedList';
import { Milestones } from '../common/Milestones';
import { enumOptions } from '../resources/form';
import { FieldList } from '../resources/ResourceDetailScreen';
import { toneOf } from '../resources/tones';
import type { ResourceConfig } from '../resources/types';
import { Badge, Card, Row, Stack, Text } from '@/ui/primitives';
import { fromMarkdown, noteText, toMarkdown } from './noteContent';
import { NoteView } from './NoteView';
import { PlanDays } from './PlanDays';
import { ResourceExtras, ResourceSummary } from './ResourceExtras';

export const studyTopics: ResourceConfig<StudyTopic> = {
  key: 'study-topics',
  endpoint: '/study-topics',
  title: 'Study plan',
  singular: 'Topic',
  icon: 'book-outline',
  schema: studyTopicSchema,
  updateSchema: studyTopicUpdateSchema,
  filters: [{ param: 'status', label: 'Statuses', options: enumOptions(STUDY_STATUSES) }],
  fields: [
    { name: 'name', label: 'Topic name', type: 'text', required: true },
    { name: 'category', label: 'Category', type: 'select', options: STUDY_CATEGORIES, required: true, initial: 'backend' },
    { name: 'status', label: 'Status', type: 'select', options: STUDY_STATUSES, initial: 'not_started', required: true },
    { name: 'priority', label: 'Priority', type: 'select', options: PRIORITIES },
    { name: 'description', label: 'Description', type: 'textarea' },
    { name: 'startDate', label: 'Start date', type: 'date', section: 'Plan', initial: () => isoDate() },
    { name: 'targetDate', label: 'Target date', type: 'date', section: 'Plan' },
    { name: 'estimatedHours', label: 'Estimated hours', type: 'number', section: 'Plan' },
    { name: 'dailyGoalHours', label: 'Daily goal (hours)', type: 'number', section: 'Plan' },
    { name: 'daysPerWeek', label: 'Days per week', type: 'number', section: 'Plan' },
    { name: 'resourceLinks', label: 'Resource links', type: 'list', section: 'Plan', placeholder: 'https://…' },
    { name: 'notes', label: 'Notes', type: 'textarea', section: 'Plan' },
    { name: 'tags', label: 'Tags', type: 'tags', section: 'Plan' },
  ],
  row: (t) => {
    const hours = t.completedMinutes / 60;
    return {
      title: t.name,
      subtitle: `${labelOf(t.category)} · ${fmtMinutes(t.completedMinutes)}${t.estimatedHours ? ` of ${t.estimatedHours}h` : ''}`,
      meta: t.targetDate ? `Target ${fmtDate(t.targetDate)}` : null,
      badge: { label: labelOf(t.status), tone: toneOf(t.status) },
      progress: t.estimatedHours ? pct(hours, t.estimatedHours) : null,
      color: categoryColor(t.category),
    };
  },
  DetailExtras: ({ item }) => (
    <Stack gap={18}>
      <Milestones base="/study-topics" ownerId={item.id} items={item.milestones ?? []} />
      <PlanDays type="topic" id={item.id} />
      <LinkedList resource="daily-logs" title="Time logged" query={{ topicId: item.id }} addLabel="Log time" prefill={{ topicId: item.id, category: 'study' }} />
      <LinkedList resource="resources" title="Resources" query={{ topicId: item.id }} addLabel="Add resource" />
    </Stack>
  ),
  empty: { title: 'No study topics yet', body: 'Add topics to plan what to learn and track hours against them.' },
};

export const dailyLogs: ResourceConfig<DailyLog> = {
  key: 'daily-logs',
  endpoint: '/daily-logs',
  title: 'Daily log',
  singular: 'Log entry',
  icon: 'time-outline',
  schema: dailyLogSchema,
  updateSchema: dailyLogUpdateSchema,
  filters: [{ param: 'category', label: 'Categories', options: enumOptions(LOG_CATEGORIES) }],
  fields: [
    { name: 'description', label: 'What did you work on?', type: 'textarea', required: true },
    { name: 'category', label: 'Category', type: 'select', options: LOG_CATEGORIES, required: true, initial: 'study' },
    { name: 'logDate', label: 'Date', type: 'date', required: true, initial: () => isoDate() },
    { name: 'startTime', label: 'Start time', type: 'time', required: true },
    { name: 'endTime', label: 'End time', type: 'time', required: true },
    { name: 'topicId', label: 'Study topic', type: 'relation', relation: 'study-topics' },
    { name: 'companyId', label: 'Company', type: 'relation', relation: 'companies', visible: (v) => v.category === 'job_search' || v.category === 'interview_prep' },
    { name: 'progress', label: 'Progress %', type: 'number' },
    { name: 'important', label: 'Mark as important', type: 'switch' },
    { name: 'tags', label: 'Tags', type: 'tags' },
  ],
  row: (l) => ({
    title: l.description,
    subtitle: `${labelOf(l.category)}${l.topicName ? ` · ${l.topicName}` : ''}${l.companyName ? ` · ${l.companyName}` : ''}`,
    meta: `${fmtDate(l.logDate)} · ${fmtTime(l.startTime)}–${fmtTime(l.endTime)}`,
    badge: { label: fmtMinutes(l.durationMin), color: categoryColor(l.category) },
    color: categoryColor(l.category),
  }),
  heading: () => 'Log entry',
  empty: { title: 'Nothing logged yet', body: 'Log study and job-search time to see daily totals and streaks.' },
};

export const targets: ResourceConfig<Target> = {
  key: 'targets',
  endpoint: '/targets',
  title: 'Goals',
  singular: 'Goal',
  icon: 'flag-outline',
  schema: targetSchema,
  updateSchema: targetUpdateSchema,
  filters: [{ param: 'category', label: 'Categories', options: enumOptions(TARGET_CATEGORIES) }],
  fields: [
    { name: 'title', label: 'Goal', type: 'text', required: true },
    { name: 'category', label: 'Category', type: 'select', options: TARGET_CATEGORIES, required: true, initial: 'study' },
    { name: 'type', label: 'Measured in', type: 'select', options: TARGET_TYPES, initial: 'count', required: true },
    { name: 'targetValue', label: 'Target value', type: 'number', required: true },
    { name: 'currentValue', label: 'Current value', type: 'number', initial: '0', visible: (v) => !v.autoTrack },
    { name: 'startDate', label: 'Start date', type: 'date', required: true, initial: () => isoDate() },
    { name: 'targetDate', label: 'Target date', type: 'date', required: true, initial: () => addDays(isoDate(), 30) },
    { name: 'period', label: 'Period', type: 'select', options: TARGET_PERIODS },
    { name: 'priority', label: 'Priority', type: 'select', options: PRIORITIES },
    { name: 'status', label: 'Status', type: 'select', options: TARGET_STATUSES, initial: 'in_progress', required: true },
    { name: 'autoTrack', label: 'Track automatically', type: 'switch', hint: 'Progress follows linked activity (applications, logged hours…)' },
    { name: 'description', label: 'Description', type: 'textarea' },
    { name: 'notes', label: 'Notes', type: 'textarea' },
    { name: 'tags', label: 'Tags', type: 'tags' },
  ],
  row: (g) => ({
    title: g.title,
    subtitle: `${labelOf(g.category)} · ${g.currentValue}/${g.targetValue}${g.type === 'hours' ? 'h' : ''}`,
    meta: `Due ${fmtDate(g.targetDate)}`,
    badge: { label: labelOf(g.status), tone: toneOf(g.status) },
    progress: pct(g.currentValue, g.targetValue),
    color: categoryColor(g.category),
  }),
  // `status` in API responses is derived from progress; editing must start from the stored value.
  toForm: (g) => ({ ...g, status: (g as Target & { storedStatus?: string }).storedStatus ?? g.status }),
  DetailExtras: ({ item }) => (
    <Stack gap={18}>
      <Milestones base="/targets" ownerId={item.id} items={item.milestones ?? []} />
      <PlanDays type="target" id={item.id} />
      <LinkedList resource="tasks" title="Linked tasks" query={{ targetId: item.id }} addLabel="Add task" />
    </Stack>
  ),
  empty: { title: 'No goals yet', body: 'Set measurable goals with a deadline and track progress automatically.' },
};

export const tasks: ResourceConfig<Task> = {
  key: 'tasks',
  endpoint: '/tasks',
  title: 'Tasks',
  singular: 'Task',
  icon: 'checkbox-outline',
  schema: taskSchema,
  updateSchema: taskUpdateSchema,
  filters: [{ param: 'status', label: 'Statuses', options: enumOptions(TASK_STATUSES) }],
  fields: [
    { name: 'title', label: 'Task', type: 'text', required: true },
    { name: 'category', label: 'Category', type: 'select', options: TASK_CATEGORIES },
    { name: 'priority', label: 'Priority', type: 'select', options: PRIORITIES },
    { name: 'dueDate', label: 'Due date', type: 'date', initial: () => isoDate() },
    { name: 'dueTime', label: 'Start time', type: 'time' },
    { name: 'durationMin', label: 'Duration (minutes)', type: 'number' },
    {
      name: 'reminderMin',
      label: 'Reminder',
      type: 'select',
      options: REMINDER_OFFSETS.map((m) => ({ value: String(m), label: m === 60 ? '1 hour before' : `${m} minutes before` })),
      visible: (v) => !!v.dueTime,
    },
    { name: 'status', label: 'Status', type: 'select', options: TASK_STATUSES, initial: 'pending', required: true },
    { name: 'targetId', label: 'Goal', type: 'relation', relation: 'targets' },
    { name: 'studyTopicId', label: 'Study topic', type: 'relation', relation: 'study-topics' },
    { name: 'notes', label: 'Notes', type: 'textarea' },
  ],
  toPayload: (v) => ({ ...v, ...(v.status !== undefined ? { done: v.status === 'complete' } : {}) }),
  FormExtras: TaskConflicts,
  row: (t) => ({
    title: t.title,
    subtitle: [labelOf(t.category ?? ''), t.priority ? `${labelOf(t.priority)} priority` : ''].filter(Boolean).join(' · ') || null,
    meta: t.dueDate ? `${fmtDate(t.dueDate)}${t.dueTime ? ` · ${fmtTime(t.dueTime)}` : ''}` : 'No due date',
    badge: { label: labelOf(t.status), tone: toneOf(t.status) },
    color: categoryColor(t.category),
  }),
  empty: { title: 'No tasks', body: 'Add tasks with a due time to see them on My Schedule.' },
};

function NoteBody({ item }: { item: Note }) {
  return (
    <Stack>
      <Text variant="heading">{item.title}</Text>
      <Row>
        <Badge label={labelOf(item.category)} tone="primary" />
        {item.pinned ? <Badge label="Pinned" tone="warning" /> : null}
      </Row>
      <Card>
        <NoteView content={item.content} />
      </Card>
      <FieldList config={notes as ResourceConfig} item={item as unknown as Record<string, unknown>} />
    </Stack>
  );
}

export const notes: ResourceConfig<Note> = {
  key: 'notes',
  endpoint: '/notes',
  title: 'Notes',
  singular: 'Note',
  icon: 'document-text-outline',
  schema: noteSchema,
  updateSchema: noteUpdateSchema,
  filters: [{ param: 'category', label: 'Categories', options: enumOptions(NOTE_CATEGORIES) }],
  fields: [
    { name: 'title', label: 'Title', type: 'text', required: true },
    { name: 'category', label: 'Category', type: 'select', options: NOTE_CATEGORIES, required: true, initial: 'study' },
    { name: 'content', label: 'Content', type: 'textarea', hideInDetail: true, hint: 'Supports # headings, - lists, **bold**, *italic*, `code` and > quotes' },
    { name: 'pinned', label: 'Pin note', type: 'switch' },
    { name: 'companyId', label: 'Company', type: 'relation', relation: 'companies' },
    { name: 'applicationId', label: 'Application', type: 'relation', relation: 'applications' },
    { name: 'topicId', label: 'Study topic', type: 'relation', relation: 'study-topics' },
    { name: 'tags', label: 'Tags', type: 'tags' },
  ],
  toForm: (n) => ({ ...n, content: toMarkdown(n.content) }),
  toPayload: (v) => (typeof v.content === 'string' ? { ...v, content: fromMarkdown(v.content) } : v),
  row: (n) => ({
    title: n.title,
    subtitle: noteText(n.content).slice(0, 140) || null,
    meta: `${labelOf(n.category)} · updated ${fmtDateTime(n.updatedAt)}`,
    badge: n.pinned ? { label: 'Pinned', tone: 'warning' } : null,
  }),
  DetailBody: NoteBody,
  empty: { title: 'No notes yet', body: 'Capture interview learnings, study notes and ideas.' },
};

export const resources: ResourceConfig<Resource> = {
  key: 'resources',
  endpoint: '/resources',
  title: 'Resources',
  singular: 'Resource',
  icon: 'library-outline',
  schema: resourceSchema,
  updateSchema: resourceUpdateSchema,
  filters: [
    { param: 'type', label: 'Types', options: enumOptions(RESOURCE_TYPES) },
    { param: 'category', label: 'Categories', options: enumOptions(RESOURCE_CATEGORIES) },
  ],
  ListSummary: ResourceSummary,
  fields: [
    { name: 'title', label: 'Title', type: 'text', required: true },
    { name: 'type', label: 'Type', type: 'select', options: RESOURCE_TYPES, required: true, initial: 'link' },
    { name: 'url', label: 'URL', type: 'url' },
    { name: 'category', label: 'Category', type: 'select', options: RESOURCE_CATEGORIES },
    { name: 'topicId', label: 'Study topic', type: 'relation', relation: 'study-topics' },
    { name: 'description', label: 'Description', type: 'textarea' },
    { name: 'durationMin', label: 'Duration (minutes)', type: 'number', visible: (v) => v.type === 'video' },
    { name: 'pages', label: 'Pages', type: 'number', visible: (v) => v.type === 'pdf' || v.type === 'article' },
    { name: 'bookmarked', label: 'Bookmarked', type: 'switch' },
    { name: 'isRead', label: 'Completed', type: 'switch' },
    { name: 'notes', label: 'Notes', type: 'textarea' },
    { name: 'tags', label: 'Tags', type: 'tags' },
  ],
  row: (r) => ({
    title: r.title,
    subtitle: [labelOf(r.type), labelOf(r.category ?? '')].filter(Boolean).join(' · '),
    meta: r.url,
    badge: r.isRead ? { label: 'Done', tone: 'success' } : r.bookmarked ? { label: 'Saved', tone: 'primary' } : null,
  }),
  DetailExtras: ResourceExtras,
  empty: { title: 'No resources saved', body: 'Save videos, articles and PDFs you want to study.' },
};

export const calendarEvents: ResourceConfig<CalendarEventRow> = {
  key: 'calendar-events',
  endpoint: '/calendar-events',
  title: 'Events',
  singular: 'Event',
  icon: 'calendar-outline',
  schema: calendarEventSchema,
  updateSchema: calendarEventUpdateSchema,
  filters: [{ param: 'type', label: 'Types', options: enumOptions(CALENDAR_EVENT_TYPES) }],
  fields: [
    { name: 'title', label: 'Title', type: 'text', required: true },
    { name: 'type', label: 'Type', type: 'select', options: CALENDAR_EVENT_TYPES, initial: 'personal', required: true },
    { name: 'startsAt', label: 'Starts', type: 'datetime', required: true },
    { name: 'endsAt', label: 'Ends', type: 'datetime' },
    { name: 'description', label: 'Description', type: 'textarea' },
  ],
  row: (e) => ({ title: e.title, subtitle: labelOf(e.type), meta: fmtDateTime(e.startsAt), color: categoryColor(e.type) }),
  empty: { title: 'No events', body: 'Add personal events, follow-ups and deadlines to your calendar.' },
};
