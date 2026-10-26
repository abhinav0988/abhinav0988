import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { addDays, format, parseISO } from 'date-fns';
import { BookOpen, Briefcase, CalendarDays, ChevronLeft, ChevronRight, Clock, NotebookPen, Pencil, Plus, Star, Trash2, Users } from 'lucide-react';
import { LOG_CATEGORIES, dailyLogSchema, type DailyLog } from '@progressstack/shared';
import { fmtDate, fmtMinutes, fmtTime, pct, relativeDay, todayStr } from '@/lib/format';
import { companiesApi, dailyLogsApi, studyTopicsApi, targetsApi, tasksApi } from '@/lib/resources';
import { useUrlDrawer } from '@/lib/useUrlState';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Checkbox, Input, toOptions } from '@/components/ui/form';
import { Card, CardHeader, EmptyState, Progress, Skeleton } from '@/components/ui/misc';
import { StatusBadge, TagList, colorFor } from '@/components/shared/badges';
import { BarChart, DonutChart } from '@/components/shared/charts';
import { useConfirm } from '@/components/shared/confirm';
import { FormSheet, formDefaults, type FieldDef } from '@/components/shared/FormSheet';
import { MiniCalendar } from '@/components/shared/MiniCalendar';
import { QueryError } from '@/components/shared/QueryState';
import { PageHeader, StatCard } from '@/components/shared/StatCard';

const CATEGORY_ICON: Record<string, React.ReactNode> = {
  study: <BookOpen />,
  job_search: <Briefcase />,
  interview_prep: <Users />,
  other: <NotebookPen />,
};

const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

/** Minutes per hour-of-day and category, splitting sessions that span hour boundaries. */
function hourlyBreakdown(logs: DailyLog[]) {
  const rows = new Map<number, Record<string, number>>();
  let minHour = 8;
  let maxHour = 20;
  for (const l of logs) {
    const start = toMin(l.startTime);
    const end = toMin(l.endTime);
    minHour = Math.min(minHour, Math.floor(start / 60));
    maxHour = Math.max(maxHour, Math.ceil(end / 60) - 1);
    for (let h = Math.floor(start / 60); h * 60 < end; h++) {
      const overlap = Math.min(end, (h + 1) * 60) - Math.max(start, h * 60);
      if (overlap <= 0) continue;
      const row = rows.get(h) ?? {};
      row[l.category] = (row[l.category] ?? 0) + overlap;
      rows.set(h, row);
    }
  }
  return Array.from({ length: maxHour - minHour + 1 }, (_, i) => {
    const h = minHour + i;
    return { hour: format(new Date(2000, 0, 1, h), 'ha'), ...Object.fromEntries(LOG_CATEGORIES.map((c) => [c, rows.get(h)?.[c] ?? 0])) };
  });
}

function LogFormSheet({ open, onOpenChange, log, date }: { open: boolean; onOpenChange: (o: boolean) => void; log?: DailyLog | null; date: string }) {
  const save = dailyLogsApi.useSave();
  const { data: topics } = studyTopicsApi.useList({ limit: 200, sort: 'name', dir: 'asc' });
  const { data: companies } = companiesApi.useList({ limit: 500 });
  const nowHour = new Date().getHours();
  const fields: FieldDef[] = [
    { name: 'logDate', label: 'Date', type: 'date', required: true, span: 1 },
    { name: 'category', label: 'Category', type: 'select', required: true, options: toOptions(LOG_CATEGORIES), span: 1 },
    { name: 'startTime', label: 'Start Time', type: 'time', required: true, span: 1 },
    { name: 'endTime', label: 'End Time', type: 'time', required: true, span: 1 },
    {
      name: 'topicId',
      label: 'Study Topic',
      type: 'select',
      options: (topics?.items ?? []).map((t) => ({ value: t.id, label: t.name })),
      placeholder: 'None',
      hidden: (v) => v.category !== 'study' && v.category !== 'interview_prep',
    },
    {
      name: 'companyId',
      label: 'Company',
      type: 'select',
      options: (companies?.items ?? []).map((c) => ({ value: c.id, label: c.name })),
      placeholder: 'None',
      hidden: (v) => v.category === 'study',
    },
    { name: 'description', label: 'What did you work on?', type: 'textarea', required: true, placeholder: 'e.g. Solved 5 DP problems on LeetCode' },
    { name: 'progress', label: 'Progress %', type: 'number', span: 1, step: '5', optional: true },
    { name: 'important', label: 'Mark as important', type: 'checkbox', span: 1 },
    { name: 'tags', label: 'Tags', type: 'tags', optional: true },
  ];
  const pad = (n: number) => String(Math.min(23, Math.max(0, n))).padStart(2, '0');
  const defaults = formDefaults(log, {
    logDate: date,
    category: 'study',
    startTime: `${pad(nowHour - 1)}:00`,
    endTime: `${pad(nowHour)}:00`,
    topicId: '',
    companyId: '',
    description: '',
    progress: '',
    important: false,
    tags: [],
  });
  return (
    <FormSheet
      open={open}
      onOpenChange={onOpenChange}
      title="Add / Edit Log"
      icon={<Clock />}
      schema={dailyLogSchema}
      fields={fields}
      defaultValues={defaults}
      loading={save.isPending}
      submitLabel={log ? 'Save Changes' : 'Add Log'}
      className="sm:max-w-[370px]"
      onSubmit={async (data) => {
        await save.mutateAsync({ id: log?.id, data });
        onOpenChange(false);
      }}
    />
  );
}

function LogItem({ log, onEdit, onDelete }: { log: DailyLog; onEdit: () => void; onDelete: () => void }) {
  const save = dailyLogsApi.useSave({ silent: true });
  const color = colorFor(log.category, LOG_CATEGORIES.indexOf(log.category as (typeof LOG_CATEGORIES)[number]));
  return (
    <li className="group relative flex gap-4 pb-5 last:pb-0">
      <div className="flex w-20 shrink-0 flex-col items-end text-xs">
        <span className="font-semibold">{fmtTime(log.startTime)}</span>
        <span className="text-muted-foreground">{fmtTime(log.endTime)}</span>
      </div>
      <div className="relative flex flex-col items-center">
        <span className="flex size-8 items-center justify-center rounded-full text-white [&_svg]:size-4" style={{ background: color }}>
          {CATEGORY_ICON[log.category]}
        </span>
        <span className="mt-1 w-px flex-1 bg-border group-last:hidden" />
      </div>
      <div className="min-w-0 flex-1 rounded-xl border p-3">
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <div className="mb-1 flex flex-wrap items-center gap-2">
              <StatusBadge value={log.category} />
              <span className="text-xs text-muted-foreground">{fmtMinutes(log.durationMin)}</span>
              {log.topicName && <span className="text-xs text-muted-foreground">· {log.topicName}</span>}
              {log.companyName && <span className="text-xs text-muted-foreground">· {log.companyName}</span>}
            </div>
            <p className="text-sm whitespace-pre-wrap">{log.description}</p>
          </div>
          <button onClick={() => save.mutate({ id: log.id, data: { important: !log.important } })} aria-label="Toggle important">
            <Star className={cn('size-4', log.important ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground')} />
          </button>
          <div className="flex opacity-0 transition group-hover:opacity-100">
            <Button variant="ghost" size="icon-sm" onClick={onEdit} aria-label="Edit">
              <Pencil />
            </Button>
            <Button variant="ghost" size="icon-sm" onClick={onDelete} aria-label="Delete">
              <Trash2 />
            </Button>
          </div>
        </div>
        {(log.progress !== null || log.tags.length > 0) && (
          <div className="mt-2 flex items-center gap-3">
            {log.progress !== null && (
              <div className="flex w-40 items-center gap-2">
                <Progress value={log.progress} />
                <span className="text-xs text-muted-foreground">{log.progress}%</span>
              </div>
            )}
            <TagList tags={log.tags} />
          </div>
        )}
      </div>
    </li>
  );
}

export function DailyLogPage() {
  const confirm = useConfirm();
  const [params, setParams] = useSearchParams();
  const date = params.get('date') ?? todayStr();
  const setDate = (d: string) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set('date', d);
        return next;
      },
      { replace: true },
    );
  const shift = (n: number) => setDate(format(addDays(parseISO(date), n), 'yyyy-MM-dd'));
  const { creating, setCreating, close } = useUrlDrawer();
  const [editing, setEditing] = useState<DailyLog | null>(null);
  const { data, isLoading, isError, error, refetch } = dailyLogsApi.useList({ logDate: date, sort: 'start', dir: 'asc', limit: 200 });
  const { data: tasks } = tasksApi.useList({ dueDate: date, sort: 'time', dir: 'asc', limit: 50 });
  const { data: goals } = targetsApi.useList({ from: date, sort: 'deadline', dir: 'asc', limit: 5 });
  const remove = dailyLogsApi.useRemove();
  const saveTask = tasksApi.useSave({ silent: true });

  const logs = useMemo(() => data?.items ?? [], [data]);
  const byCat = useMemo(() => {
    const m: Record<string, number> = {};
    for (const l of logs) m[l.category] = (m[l.category] ?? 0) + l.durationMin;
    return m;
  }, [logs]);
  const total = logs.reduce((s, l) => s + l.durationMin, 0);
  const hourly = useMemo(() => hourlyBreakdown(logs), [logs]);

  return (
    <>
      <PageHeader
        title="Daily Log"
        subtitle="Track how you spend your time every day."
        actions={
          <>
            <div className="flex items-center gap-1 rounded-xl border bg-card p-1">
              <Button variant="ghost" size="icon-sm" onClick={() => shift(-1)} aria-label="Previous day">
                <ChevronLeft />
              </Button>
              <Input aria-label="Log date" type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} className="h-8 w-36 border-0" />
              <Button variant="ghost" size="icon-sm" onClick={() => shift(1)} aria-label="Next day">
                <ChevronRight />
              </Button>
              {date !== todayStr() && (
                <Button variant="soft" size="sm" onClick={() => setDate(todayStr())}>
                  Today
                </Button>
              )}
            </div>
            <Button variant="gradient" onClick={() => setCreating(true)}>
              <Plus /> Add Log
            </Button>
          </>
        }
      />

      <div className="mb-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard icon={<Clock />} label={`Total Time (${relativeDay(date)})`} value={fmtMinutes(total)} sub={`${logs.length} sessions`} tone="blue" />
        <StatCard icon={<BookOpen />} label="Study" value={fmtMinutes(byCat.study)} sub={`${pct(byCat.study ?? 0, total)}% of day`} tone="green" />
        <StatCard icon={<Briefcase />} label="Job Search" value={fmtMinutes(byCat.job_search)} sub={`${pct(byCat.job_search ?? 0, total)}% of day`} tone="violet" />
        <StatCard icon={<Users />} label="Interview Prep" value={fmtMinutes(byCat.interview_prep)} sub={`${pct(byCat.interview_prep ?? 0, total)}% of day`} tone="amber" />
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 xl:grid-cols-3">
        <div className="min-w-0 space-y-4 xl:col-span-2">
          <Card>
            <CardHeader title={`Logs for ${fmtDate(date, 'EEEE, dd MMM yyyy')}`} icon={<CalendarDays />} />
            <div className="px-5 pb-5">
              {isError ? (
                <QueryError error={error} onRetry={() => refetch()} />
              ) : isLoading ? (
                <Skeleton className="h-40" />
              ) : logs.length ? (
                <ul>
                  {logs.map((l) => (
                    <LogItem key={l.id} log={l} onEdit={() => setEditing(l)} onDelete={async () => (await confirm({ message: 'Delete this log?' })) && remove.mutate(l.id)} />
                  ))}
                </ul>
              ) : (
                <EmptyState
                  icon={<Clock />}
                  title="No logs for this day"
                  description="Record what you worked on to track your time."
                  action={
                    <Button variant="gradient" onClick={() => setCreating(true)}>
                      <Plus /> Add Log
                    </Button>
                  }
                />
              )}
            </div>
          </Card>
          <Card>
            <CardHeader title="Hourly Activity" subtitle="Minutes per hour" />
            <div className="px-3 pb-4">
              <BarChart data={hourly} xKey="hour" stacked legend series={LOG_CATEGORIES.map((c) => ({ key: c }))} formatY={(v) => `${v}m`} />
            </div>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Time Distribution" />
            <div className="px-5 pb-5">
              <DonutChart data={LOG_CATEGORIES.map((c) => ({ key: c, value: byCat[c] ?? 0 }))} centerValue={fmtMinutes(total)} centerLabel="Total" formatValue={fmtMinutes} size={130} />
            </div>
          </Card>
          <Card>
            <CardHeader title="Tasks" subtitle={`${tasks?.items.filter((t) => t.done).length ?? 0}/${tasks?.items.length ?? 0} done`} />
            <ul className="space-y-1 px-5 pb-4">
              {!tasks?.items.length && <li className="py-4 text-center text-sm text-muted-foreground">No tasks due this day.</li>}
              {tasks?.items.map((t) => (
                <li key={t.id} className="flex items-center gap-3 py-1">
                  <Checkbox
                    checked={t.done}
                    onChange={(e) => saveTask.mutate({ id: t.id, data: { status: e.target.checked ? 'complete' : 'pending' } })}
                    aria-label={t.done ? `Mark ${t.title} pending` : `Mark ${t.title} complete`}
                  />
                  <span className={cn('flex-1 truncate text-sm', t.done && 'text-muted-foreground line-through')}>{t.title}</span>
                  {t.dueTime && <span className="text-xs text-muted-foreground">{fmtTime(t.dueTime)}</span>}
                </li>
              ))}
            </ul>
          </Card>
          <Card>
            <CardHeader title="Goals" />
            <ul className="space-y-3 px-5 pb-5">
              {!goals?.items.length && <li className="py-4 text-center text-sm text-muted-foreground">No active goals.</li>}
              {goals?.items.map((g) => (
                <li key={g.id}>
                  <div className="mb-1 flex justify-between gap-2 text-sm">
                    <span className="truncate">{g.title}</span>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {g.currentValue}/{g.targetValue}
                      {g.type === 'hours' ? 'h' : ''}
                    </span>
                  </div>
                  <Progress value={pct(g.currentValue, g.targetValue)} />
                </li>
              ))}
            </ul>
          </Card>
          <Card className="p-5">
            <MiniCalendar selected={date} onSelect={setDate} />
          </Card>
        </div>
      </div>

      <LogFormSheet
        open={creating || Boolean(editing)}
        log={editing}
        date={date}
        onOpenChange={(o) => {
          if (!o) {
            setEditing(null);
            close();
          }
        }}
      />
    </>
  );
}
