import { labelOf, PRIORITIES, recurrenceSchema, recurrenceUpdateSchema, REMINDER_OFFSETS, TASK_CATEGORIES } from '@progressstack/shared';
import { api } from '@/core/api/client';
import { fmtDate, fmtTime, isoDate } from '@/core/format';
import { ApiError } from '@/core/api/client';
import type { ResourceConfig } from '@/features/resources/types';
import { categoryColor } from '@/theme/tokens';
import { notify } from '@/ui/confirm';
import { TaskConflicts } from './components';
import type { Recurrence } from './types';

export const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** Recurring schedules: `/schedule/recurrences` has no `GET /:id` and returns `{ items }` without paging. */
export const recurrences: ResourceConfig<Recurrence & { generated?: number }> = {
  key: 'recurrences',
  endpoint: '/schedule/recurrences',
  title: 'Recurring schedules',
  singular: 'Recurring schedule',
  icon: 'repeat-outline',
  schema: recurrenceSchema,
  updateSchema: recurrenceUpdateSchema,
  searchable: false,
  noDetail: true,
  fetchItem: async (id) => {
    const { items } = await api.get<{ items: Recurrence[] }>('/schedule/recurrences');
    const found = items.find((r) => r.id === id);
    if (!found) throw new ApiError(404, 'Recurring schedule not found');
    return found;
  },
  onSaved: (saved) => {
    if (typeof saved.generated === 'number') notify('Saved', `${saved.generated} upcoming occurrence${saved.generated === 1 ? '' : 's'} scheduled.`);
  },
  fields: [
    { name: 'title', label: 'Title', type: 'text', required: true, placeholder: 'e.g. [English] Speaking practice' },
    { name: 'category', label: 'Category', type: 'select', options: TASK_CATEGORIES, required: true, initial: 'study' },
    { name: 'priority', label: 'Priority', type: 'select', options: PRIORITIES, initial: 'medium' },
    { name: 'daysOfWeek', label: 'Repeat on', type: 'weekdays', required: true, initial: () => [1, 2, 3, 4, 5] },
    { name: 'startTime', label: 'Start time', type: 'time', required: true, initial: '21:00' },
    { name: 'durationMin', label: 'Duration (minutes)', type: 'number', required: true, initial: 60 },
    { name: 'startDate', label: 'Start date', type: 'date', required: true, initial: () => isoDate() },
    { name: 'endDate', label: 'End date', type: 'date', hint: 'Leave empty to repeat indefinitely' },
    { name: 'reminderMin', label: 'Reminder', type: 'select', options: REMINDER_OFFSETS.map((m) => ({ value: String(m), label: m === 60 ? '1 hour before' : `${m} minutes before` })) },
    { name: 'targetId', label: 'Goal', type: 'relation', relation: 'targets' },
    { name: 'studyTopicId', label: 'Study topic', type: 'relation', relation: 'study-topics' },
    { name: 'notes', label: 'Notes', type: 'textarea' },
    { name: 'active', label: 'Active', type: 'switch', initial: true },
  ],
  FormExtras: ({ values }) => <TaskConflicts values={{ dueDate: values.startDate, dueTime: values.startTime, durationMin: values.durationMin }} />,
  deleteMessage: (r) => `Delete "${r.title}" and its upcoming occurrences that have not been started? Past and completed occurrences are kept.`,
  deletePath: (id) => `/schedule/recurrences/${id}?removeFuture=1`,
  row: (r) => ({
    title: r.title,
    subtitle: `${r.daysOfWeek.map((d) => DOW[d]).join(', ')} · ${fmtTime(r.startTime)} for ${r.durationMin} min`,
    meta: `${labelOf(r.category)} · from ${fmtDate(r.startDate)}${r.endDate ? ` to ${fmtDate(r.endDate)}` : ''}`,
    badge: r.active ? null : { label: 'Paused', tone: 'neutral' },
    color: categoryColor(r.category),
  }),
  empty: { title: 'No recurring schedules', body: 'Set up daily English practice, DSA blocks, workouts or weekly reviews once instead of adding them every day.' },
};
