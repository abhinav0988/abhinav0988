import type {
  Application,
  CalendarEventRow,
  CodeChange,
  CommunicationEntry,
  Company,
  DailyLog,
  Interview,
  JournalEntry,
  Microservice,
  Note,
  Resource,
  StudyTopic,
  Target,
  Task,
  WeakPoint,
} from '@progressstack/shared';
import { createResource } from './queries';

export const companiesApi = createResource<Company>('/companies', ['applications', 'interviews']);
export const applicationsApi = createResource<Application>('/applications', ['companies', 'interviews', 'targets']);
export const interviewsApi = createResource<Interview>('/interviews', ['applications', 'companies', 'targets']);
export const studyTopicsApi = createResource<StudyTopic>('/study-topics', ['resources', 'daily-logs']);
export const dailyLogsApi = createResource<DailyLog>('/daily-logs', ['study-topics', 'targets']);
export const targetsApi = createResource<Target>('/targets', ['tasks']);
export const tasksApi = createResource<Task>('/tasks', ['targets', 'study-topics']);
export const notesApi = createResource<Note>('/notes');
export const resourcesApi = createResource<Resource>('/resources', ['study-topics']);
export const calendarEventsApi = createResource<CalendarEventRow>('/calendar-events');
export const microservicesApi = createResource<Microservice>('/microservices', ['code-changes']);
export const codeChangesApi = createResource<CodeChange>('/code-changes', [
  'microservices',
  'journal',
  'dashboard',
  'profile-summary',
  'analytics',
  'activities',
]);
export const journalApi = createResource<JournalEntry>('/journal', ['dashboard', 'profile-summary', 'analytics', 'activities']);
export const weakPointsApi = createResource<WeakPoint>('/weak-points', [
  'dashboard',
  'profile-summary',
  'analytics',
  'activities',
  'communication',
]);
export const communicationApi = createResource<CommunicationEntry>('/communication', [
  'profile-summary',
  'dashboard',
  'analytics',
  'activities',
]);
