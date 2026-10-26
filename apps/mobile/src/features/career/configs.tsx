import {
  APPLICATION_SOURCES,
  APPLICATION_STATUSES,
  applicationSchema,
  applicationUpdateSchema,
  companySchema,
  INTERVIEW_MODES,
  INTERVIEW_ROUNDS,
  INTERVIEW_STATUSES,
  interviewSchema,
  interviewUpdateSchema,
  JOB_TYPES,
  labelOf,
  PRIORITIES,
  WORK_MODES,
  type Application,
  type CompanySummary,
  type Interview,
} from '@progressstack/shared';
import { fmtDate, fmtDateTime, isoDate } from '@/core/format';
import { AssessmentRecorder } from '../common/AssessmentRecorder';
import { Documents } from '../common/Documents';
import { LinkedList } from '../common/LinkedList';
import { enumOptions } from '../resources/form';
import { toneOf } from '../resources/tones';
import type { ResourceConfig } from '../resources/types';
import { Stack } from '@/ui/primitives';
import { ApplicationExtras } from './ApplicationExtras';
import { ApplicationSummary, InterviewSummary } from './summaries';

export const companies: ResourceConfig<CompanySummary> = {
  key: 'companies',
  endpoint: '/companies',
  title: 'Companies',
  singular: 'Company',
  icon: 'business-outline',
  schema: companySchema,
  updateSchema: companySchema.partial(),
  filters: [{ param: 'status', label: 'Statuses', options: enumOptions(['applied', 'oa', 'technical', 'hr', 'offer', 'rejected']) }],
  fields: [
    { name: 'name', label: 'Company name', type: 'text', required: true },
    { name: 'website', label: 'Website', type: 'url', placeholder: 'https://' },
    { name: 'industry', label: 'Industry', type: 'text' },
    { name: 'size', label: 'Company size', type: 'select', options: ['1-50', '51-200', '201-1000', '1000-5000', '5000-10000', '10000+'].map((v) => ({ value: v, label: v })) },
    { name: 'notes', label: 'Notes', type: 'textarea' },
  ],
  row: (c) => ({
    title: c.name,
    subtitle: c.applicationCount ? `${c.applicationCount} application${c.applicationCount === 1 ? '' : 's'}${c.latestRole ? ` · ${c.latestRole}` : ''}` : c.industry,
    meta: c.nextStep ? `Next: ${c.nextStep}${c.nextStepDate ? ` · ${fmtDate(c.nextStepDate)}` : ''}` : null,
    badge: c.latestStatus ? { label: labelOf(c.latestStatus), tone: toneOf(c.latestStatus) } : null,
  }),
  DetailExtras: ({ item }) => (
    <Stack gap={18}>
      <LinkedList resource="applications" title="Applications" query={{ companyId: item.id }} addLabel="Add application" prefill={{ companyId: item.id }} />
      <LinkedList resource="notes" title="Notes" query={{ companyId: item.id }} addLabel="Add note" prefill={{ companyId: item.id, category: 'company' }} />
    </Stack>
  ),
  empty: { title: 'No companies yet', body: 'Companies are added automatically when you track an application, or add one here.' },
};

export const applications: ResourceConfig<Application> = {
  key: 'applications',
  endpoint: '/applications',
  title: 'Applications',
  singular: 'Application',
  icon: 'briefcase-outline',
  schema: applicationSchema,
  updateSchema: applicationUpdateSchema,
  listQuery: { sort: 'applied' },
  filters: [{ param: 'status', label: 'Statuses', options: enumOptions(APPLICATION_STATUSES) }],
  fields: [
    { name: 'companyId', label: 'Existing company', type: 'relation', relation: 'companies', hint: 'Or type a new company name below' },
    { name: 'companyName', label: 'New company name', type: 'text', visible: (v) => !v.companyId },
    { name: 'companyWebsite', label: 'Company website', type: 'url', visible: (v) => !v.companyId },
    { name: 'role', label: 'Role', type: 'text', required: true },
    { name: 'status', label: 'Status', type: 'select', options: APPLICATION_STATUSES, initial: 'applied', required: true },
    { name: 'appliedDate', label: 'Applied date', type: 'date', initial: () => isoDate() },
    { name: 'location', label: 'Location', type: 'text' },
    { name: 'workMode', label: 'Work mode', type: 'select', options: WORK_MODES },
    { name: 'jobType', label: 'Job type', type: 'select', options: JOB_TYPES },
    { name: 'source', label: 'Source', type: 'select', options: APPLICATION_SOURCES },
    { name: 'priority', label: 'Priority', type: 'select', options: PRIORITIES },
    { name: 'expectedCtc', label: 'Expected CTC', type: 'text', placeholder: 'e.g. 12 LPA' },
    { name: 'jobUrl', label: 'Job posting URL', type: 'url' },
    { name: 'nextStep', label: 'Next step', type: 'text', section: 'Follow-up' },
    { name: 'nextStepDate', label: 'Next step date', type: 'date', section: 'Follow-up' },
    { name: 'progress', label: 'Progress %', type: 'number', section: 'Follow-up', hint: 'Leave empty to use the status default' },
    { name: 'notes', label: 'Notes', type: 'textarea', section: 'Follow-up' },
    { name: 'tags', label: 'Tags', type: 'tags', section: 'Follow-up' },
  ],
  row: (a) => ({
    title: `${a.companyName} · ${a.role}`,
    subtitle: (() => {
      const loc = (a.location || '').trim();
      const mode = labelOf(a.workMode ?? '');
      const parts = [loc, mode].filter(Boolean);
      // Avoid "Hybrid · Hybrid" when location text equals the work-mode label.
      if (parts.length === 2 && parts[0].toLowerCase() === parts[1].toLowerCase()) return parts[0];
      return parts.join(' · ') || null;
    })(),
    meta: a.appliedDate ? `Applied ${fmtDate(a.appliedDate)}` : null,
    badge: { label: labelOf(a.status), tone: toneOf(a.status) },
  }),
  DetailExtras: ApplicationExtras,
  ListSummary: ApplicationSummary,
  empty: { title: 'No applications yet', body: 'Track every job you apply to and follow it through each round.' },
};

export const interviews: ResourceConfig<Interview> = {
  key: 'interviews',
  endpoint: '/interviews',
  title: 'Interviews',
  singular: 'Interview',
  icon: 'people-outline',
  schema: interviewSchema,
  updateSchema: interviewUpdateSchema,
  filters: [{ param: 'status', label: 'Statuses', options: enumOptions(INTERVIEW_STATUSES) }],
  fields: [
    { name: 'applicationId', label: 'Application', type: 'relation', relation: 'applications', hint: 'Or enter company and role below' },
    { name: 'companyName', label: 'Company', type: 'text', visible: (v) => !v.applicationId },
    { name: 'role', label: 'Role', type: 'text', visible: (v) => !v.applicationId },
    { name: 'round', label: 'Round', type: 'select', options: INTERVIEW_ROUNDS, required: true, initial: 'technical' },
    { name: 'mode', label: 'Mode', type: 'select', options: INTERVIEW_MODES, initial: 'online', required: true },
    { name: 'scheduledAt', label: 'Date & time', type: 'datetime', required: true },
    { name: 'durationMin', label: 'Duration (minutes)', type: 'number', initial: '60' },
    { name: 'interviewer', label: 'Interviewer', type: 'text' },
    { name: 'meetingLink', label: 'Meeting link', type: 'url' },
    { name: 'status', label: 'Status', type: 'select', options: INTERVIEW_STATUSES, initial: 'upcoming', required: true },
    { name: 'prepTopics', label: 'Focus topics', type: 'text', section: 'Preparation' },
    { name: 'preparation', label: 'Preparation notes', type: 'textarea', section: 'Preparation' },
    { name: 'feedback', label: 'Feedback', type: 'textarea', section: 'Preparation' },
    { name: 'notes', label: 'Notes', type: 'textarea', section: 'Preparation' },
    { name: 'tags', label: 'Tags', type: 'tags', section: 'Preparation' },
  ],
  row: (i) => ({
    title: `${i.companyName} · ${labelOf(i.round)}`,
    subtitle: i.role,
    meta: fmtDateTime(i.scheduledAt),
    badge: { label: labelOf(i.status), tone: toneOf(i.status) },
  }),
  DetailExtras: ({ item }) => (
    <Stack gap={18}>
      <AssessmentRecorder kind="interview" label="Record question score" />
      <Documents interviewId={item.id} />
    </Stack>
  ),
  ListSummary: InterviewSummary,
  empty: { title: 'No interviews scheduled', body: 'Schedule interviews to get reminders and track preparation.' },
};
