import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { AlertTriangle, BookOpen, CalendarClock, CheckCircle2, Clock, GraduationCap, ListTodo, Loader, Plus, Repeat, XCircle } from 'lucide-react';
import { STUDY_KINDS } from '@progressstack/shared';
import { fmtHours } from '@/lib/format';
import { useAuth } from '@/features/auth/AuthProvider';
import { tasksApi } from '@/lib/resources';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/form';
import { PillTabs, Skeleton, Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/misc';
import { useConfirm } from '@/components/shared/confirm';
import { QueryError } from '@/components/shared/QueryState';
import { PageHeader, StatCard, type IconTone } from '@/components/shared/StatCard';
import { useScheduleItems, type ScheduleItem } from './api';
import { CalendarTab, type CalendarFilters, type CalendarView } from './CalendarTab';
import { InsightsTab } from './InsightsTab';
import { MissedTab } from './MissedTab';
import { OverviewTab } from './OverviewTab';
import { PlansTab } from './PlansTab';
import { RecurrenceSheet } from './RecurrenceSheet';
import { ReportsTab } from './ReportsTab';
import { ReviewTab } from './ReviewTab';
import { RoutinesTab } from './RoutinesTab';
import { ScheduleTaskSheet, type SheetPreset } from './ScheduleTaskSheet';
import { monthRange, plannedMin, shiftDate, todayIn, weekRange } from './shared';

type Preset = 'today' | 'week' | 'month' | 'custom';
const TABS = ['overview', 'calendar', 'missed', 'plans', 'progress', 'reports', 'routines', 'review'] as const;
type Tab = (typeof TABS)[number];
const TAB_LABEL: Record<Tab, string> = {
  overview: 'Today',
  calendar: 'Calendar',
  missed: 'Missed & Overdue',
  plans: 'Study Plans',
  progress: 'Progress',
  reports: 'Reports',
  routines: 'Routines',
  review: 'Daily Review',
};
const STUDY = STUDY_KINDS.join(',');

function rangeOf(preset: Preset, today: string, custom: { from: string; to: string }, weekStartsOn: 0 | 1) {
  if (preset === 'today') return { from: today, to: today };
  if (preset === 'week') return weekRange(today, weekStartsOn);
  if (preset === 'month') return monthRange(today);
  return custom;
}

export function SchedulePage() {
  const { preferences } = useAuth();
  const today = todayIn(preferences?.timezone || 'Asia/Kolkata');
  const weekStartsOn = preferences?.weekStart === 'sunday' ? 0 : 1;
  const confirm = useConfirm();
  const remove = tasksApi.useRemove();
  const [params, setParams] = useSearchParams();
  const tab = (TABS as readonly string[]).includes(params.get('tab') ?? '') ? (params.get('tab') as Tab) : 'overview';
  const setTab = (t: string) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set('tab', t);
        return next;
      },
      { replace: true },
    );

  const [preset, setPreset] = useState<Preset>('week');
  const [custom, setCustom] = useState(() => weekRange(today, weekStartsOn));
  const range = rangeOf(preset, today, custom, weekStartsOn);
  const validRange = Boolean(range.from && range.to && range.from <= range.to && Date.parse(range.to) - Date.parse(range.from) <= 92 * 86_400_000);
  const stats = useScheduleItems(range.from, range.to, {}, validRange);

  const [view, setView] = useState<CalendarView>('week');
  const [anchor, setAnchor] = useState(today);
  const [agendaTo, setAgendaTo] = useState(() => shiftDate(today, 13));
  const [filters, setFilters] = useState<CalendarFilters>({ kind: '', targetId: '', state: '' });

  const [sheet, setSheet] = useState<{ item?: ScheduleItem | null; preset?: SheetPreset; heading?: string } | null>(null);
  const [recurring, setRecurring] = useState(false);

  const onEdit = (item: ScheduleItem) => setSheet({ item });
  const onDelete = async (item: ScheduleItem) => {
    if (await confirm({ message: `Delete "${item.title}"? Its history and tracked time are removed.` })) remove.mutate(item.id);
  };
  const onCreate = (date: string, time?: string) => setSheet({ preset: { dueDate: date, dueTime: time } });

  const counts = useMemo(() => {
    const items = (stats.data?.items ?? []).filter((i) => i.state !== 'cancelled');
    const study = items.filter((i) => STUDY_KINDS.includes(i.kind) && i.state !== 'skipped');
    return {
      total: items.length,
      completed: items.filter((i) => i.state === 'completed').length,
      inProgress: items.filter((i) => i.state === 'in_progress' || i.state === 'paused').length,
      pending: items.filter((i) => i.state === 'pending').length,
      missed: items.filter((i) => i.state === 'missed').length,
      overdue: items.filter((i) => i.overdue).length,
      plannedStudy: study.reduce((s, i) => s + plannedMin(i), 0),
      doneStudy: study.reduce((s, i) => s + (i.state === 'completed' ? i.liveMin || plannedMin(i) : i.liveMin), 0),
    };
  }, [stats.data]);

  const drill = (state: string, kind = '') => {
    setFilters({ kind, targetId: '', state });
    setView('agenda');
    setAnchor(range.from);
    setAgendaTo(range.to);
    setTab('calendar');
  };

  const cards: { key: string; label: string; value: string | number; sub?: string; tone: IconTone; icon: React.ReactNode; onClick: () => void }[] = [
    { key: 'total', label: 'Total tasks', value: counts.total, tone: 'blue', icon: <ListTodo />, onClick: () => drill('') },
    { key: 'completed', label: 'Completed', value: counts.completed, tone: 'green', icon: <CheckCircle2 />, onClick: () => drill('completed') },
    { key: 'progress', label: 'In progress', value: counts.inProgress, tone: 'indigo', icon: <Loader />, onClick: () => drill('in_progress,paused') },
    { key: 'pending', label: 'Pending', value: counts.pending, tone: 'amber', icon: <Clock />, onClick: () => drill('pending') },
    { key: 'missed', label: 'Missed', value: counts.missed, tone: 'red', icon: <XCircle />, onClick: () => drill('missed') },
    {
      key: 'overdue',
      label: 'Overdue',
      value: counts.overdue,
      sub: stats.data && stats.data.overdueTotal !== counts.overdue ? `${stats.data.overdueTotal} across all dates` : undefined,
      tone: 'orange',
      icon: <AlertTriangle />,
      onClick: () => setTab('missed'),
    },
    { key: 'planned', label: 'Study hours planned', value: fmtHours(counts.plannedStudy), tone: 'violet', icon: <BookOpen />, onClick: () => drill('', STUDY) },
    { key: 'done', label: 'Study hours completed', value: fmtHours(counts.doneStudy), tone: 'teal', icon: <GraduationCap />, onClick: () => drill('completed', STUDY) },
  ];

  return (
    <>
      <PageHeader
        title="My Schedule"
        subtitle="Plan the day around office hours, track what actually happened, and recover missed work."
        actions={
          <>
            <Button variant="outline" onClick={() => setRecurring(true)}>
              <Repeat /> Add recurring
            </Button>
            <Button variant="outline" onClick={() => setSheet({ preset: { category: 'study', dueDate: today, durationMin: 60 }, heading: 'Add study session' })}>
              <BookOpen /> Add study session
            </Button>
            <Button variant="gradient" onClick={() => setSheet({ preset: { dueDate: today } })}>
              <Plus /> Add task
            </Button>
          </>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <PillTabs<Preset>
          value={preset}
          onChange={setPreset}
          items={[
            { value: 'today', label: 'Today' },
            { value: 'week', label: 'This week' },
            { value: 'month', label: 'This month' },
            { value: 'custom', label: 'Custom' },
          ]}
        />
        {preset === 'custom' && (
          <div className="flex items-center gap-2">
            <Input type="date" aria-label="From" value={custom.from} onChange={(e) => setCustom({ ...custom, from: e.target.value })} className="w-40" />
            <span className="text-sm text-muted-foreground">to</span>
            <Input type="date" aria-label="To" value={custom.to} onChange={(e) => setCustom({ ...custom, to: e.target.value })} className="w-40" />
          </div>
        )}
      </div>

      {!validRange ? (
        <p className="mb-5 text-sm text-red-500">Pick a start date on or before the end date, within 92 days.</p>
      ) : stats.isError ? (
        <div className="mb-5">
          <QueryError error={stats.error} onRetry={() => stats.refetch()} />
        </div>
      ) : (
        <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
          {cards.map((c) =>
            stats.isLoading ? (
              <Skeleton key={c.key} className="h-20" />
            ) : (
              <button key={c.key} type="button" onClick={c.onClick} className="rounded-2xl text-left transition hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none">
                <StatCard icon={c.icon} label={c.label} value={c.value} sub={c.sub} tone={c.tone} className={cn('h-full', c.key === 'missed' && counts.missed > 0 && 'ring-1 ring-red-300 dark:ring-red-500/40')} />
              </button>
            ),
          )}
        </div>
      )}

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="scrollbar-thin mb-5 overflow-x-auto">
          {TABS.map((t) => (
            <TabsTrigger key={t} value={t} className="whitespace-nowrap">
              {t === 'missed' && <CalendarClock className="mr-1 inline size-4" />}
              {TAB_LABEL[t]}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="overview">
          <OverviewTab today={today} onEdit={onEdit} onDelete={onDelete} />
        </TabsContent>
        <TabsContent value="calendar">
          <CalendarTab
            view={view}
            setView={(v) => {
              setView(v);
              if (v === 'agenda') setAgendaTo(shiftDate(anchor, 13));
            }}
            anchor={anchor}
            setAnchor={(d) => {
              const span = Math.max(0, Math.round((Date.parse(agendaTo) - Date.parse(anchor)) / 86_400_000));
              setAnchor(d);
              if (view === 'agenda') setAgendaTo(shiftDate(d, span));
            }}
            agendaTo={agendaTo}
            weekStartsOn={weekStartsOn}
            filters={filters}
            setFilters={setFilters}
            onEdit={onEdit}
            onDelete={onDelete}
            onCreate={onCreate}
          />
        </TabsContent>
        <TabsContent value="missed">
          <MissedTab />
        </TabsContent>
        <TabsContent value="plans">
          <PlansTab />
        </TabsContent>
        <TabsContent value="progress">
          <InsightsTab />
        </TabsContent>
        <TabsContent value="reports">
          <ReportsTab today={today} />
        </TabsContent>
        <TabsContent value="routines">
          <RoutinesTab />
        </TabsContent>
        <TabsContent value="review">
          <ReviewTab today={today} />
        </TabsContent>
      </Tabs>

      <ScheduleTaskSheet open={Boolean(sheet)} onOpenChange={(o) => !o && setSheet(null)} item={sheet?.item} preset={sheet?.preset} heading={sheet?.heading} />
      <RecurrenceSheet open={recurring} onOpenChange={setRecurring} />
    </>
  );
}
