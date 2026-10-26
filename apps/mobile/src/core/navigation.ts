import { CARE_MODULES } from '@progressstack/shared';
import type { Href } from 'expo-router';

/** API `entity_type` (activities, search index) → generic resource key. */
const ENTITY_RESOURCE: Record<string, string> = {
  company: 'companies',
  application: 'applications',
  interview: 'interviews',
  study_topic: 'study-topics',
  daily_log: 'daily-logs',
  target: 'targets',
  task: 'tasks',
  note: 'notes',
  resource: 'resources',
  code_change: 'code-changes',
  journal_entry: 'journal',
  microservice: 'microservices',
  weak_point: 'weak-points',
  calendar_event: 'calendar-events',
  communication_entry: 'communication',
  salary_benchmark: 'salary-benchmarks',
  salary_job_post: 'salary-job-posts',
  salary_offer: 'salary-offers',
  salary_negotiation: 'salary-negotiations',
};

/** Website paths (used in server-generated notification links) → mobile destinations. */
const WEB_RESOURCE: Record<string, string> = {
  companies: 'companies',
  applications: 'applications',
  interviews: 'interviews',
  'study-plan': 'study-topics',
  'daily-log': 'daily-logs',
  targets: 'targets',
  tasks: 'tasks',
  notes: 'notes',
  resources: 'resources',
  'code-changes': 'code-changes',
  journal: 'journal',
  'weak-points': 'weak-points',
  communication: 'communication',
};
const WEB_SCREEN: Record<string, string> = {
  '': '/',
  dashboard: '/',
  schedule: '/schedule',
  calendar: '/calendar',
  analytics: '/analytics',
  dev: '/dev',
  'salary-intelligence': '/salary',
  settings: '/settings',
};
const SALARY_TABS = new Set(['profile', 'market', 'practice', 'offers', 'roadmap']);

export function entityHref(entityType: string | null | undefined, entityId: string | null | undefined): Href | null {
  if (!entityType) return null;
  if (entityType === 'salary_profile') return '/salary';
  const key = ENTITY_RESOURCE[entityType];
  if (!key) return null;
  return (entityId ? `/r/${key}/${entityId}` : `/r/${key}`) as Href;
}

export function webLinkToHref(link: string | null | undefined): Href | null {
  if (!link || !link.startsWith('/')) return null;
  const [path, search = ''] = link.split('?');
  const segment = path.split('/').filter(Boolean)[0] ?? '';
  const params = new URLSearchParams(search);
  const resource = WEB_RESOURCE[segment];
  if (resource) {
    const id = params.get('id');
    if (!id && params.get('new') === '1') return `/r/${resource}/edit` as Href;
    return (id ? `/r/${resource}/${id}` : `/r/${resource}`) as Href;
  }
  if (segment === 'schedule' && params.get('tab') === 'missed') return '/schedule/missed';
  if (segment === 'salary-intelligence') {
    const tab = params.get('tab') ?? '';
    if (SALARY_TABS.has(tab)) return `/salary/${tab}` as Href;
  }
  if (segment === 'self-care') {
    if(path==='/self-care/reports'&&['health','fitness','sleep','habits','appointments','study','nutrition'].includes(params.get('tab')??''))return `/self-care/report-${params.get('tab')}` as Href;
    if(path==='/self-care/habits'&&params.get('reminder'))return `/self-care/habit-reminder?id=${encodeURIComponent(params.get('reminder')!)}` as Href;
    const entry = params.get('entry');
    if (entry) return `${path==='/self-care/appointments'?'/self-care/appointment-details':'/self-care/detail'}?id=${encodeURIComponent(entry)}` as Href;
    const tracker = path.split('/').filter(Boolean)[1];
    if (!tracker) return '/self-care' as Href;
    if (tracker === 'reports' || CARE_MODULES.some(m => m === tracker)) {
      const view = params.get('view');
      if(tracker==='habits'&&view==='insights')return '/self-care/habit-insights' as Href;
      if(tracker==='habits'&&view==='reminders')return '/self-care/habit-reminders' as Href;
      if(tracker==='appointments'&&view==='reminders')return '/self-care/appointment-reminders' as Href;
      if (tracker === 'sleep' && view === 'reminders') return '/self-care/sleep-settings' as Href;
      const allowed = view && ['today', 'history', 'library', 'reminders', 'upcoming', 'insights'].includes(view) ? `?view=${encodeURIComponent(view)}` : '';
      return `${path}${allowed}` as Href;
    }
    return null;
  }
  const screen = WEB_SCREEN[segment];
  return screen ? (screen as Href) : null;
}
