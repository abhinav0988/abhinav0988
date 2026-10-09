import { useMemo } from 'react';
import { Link } from 'react-router';
import { ChevronLeft, ChevronRight, ListFilter, Plus } from 'lucide-react';
import { SCHEDULE_KINDS, SCHEDULE_STATES, STUDY_KINDS, labelOf } from '@progressstack/shared';
import { fmtTime } from '@/lib/format';
import { targetsApi } from '@/lib/resources';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/form';
import { Card, EmptyState, PillTabs, Skeleton } from '@/components/ui/misc';
import { QueryError } from '@/components/shared/QueryState';
import { useScheduleItems, type ItemsResponse, type ScheduleItem } from './api';
import { ItemRow, KIND_META, dayLabel, datesBetween, monthRange, plannedMin, shiftDate, weekRange } from './shared';

export type CalendarView = 'day' | 'week' | 'month' | 'agenda';
export type CalendarFilters = { kind: string; targetId: string; state: string };

const HOUR_PX = 44;
const toMin = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};

function rangeFor(view: CalendarView, anchor: string, agendaTo: string, weekStartsOn: 0 | 1) {
  if (view === 'day') return { from: anchor, to: anchor };
  if (view === 'week') return weekRange(anchor, weekStartsOn);
  if (view === 'month') {
    const m = monthRange(anchor);
    return { from: weekRange(m.from, weekStartsOn).from, to: weekRange(m.to, weekStartsOn).to };
  }
  return { from: anchor, to: agendaTo };
}

export function CalendarTab({
  view,
  setView,
  anchor,
  setAnchor,
  agendaTo,
  weekStartsOn,
  filters,
  setFilters,
  onEdit,
  onDelete,
  onCreate,
}: {
  view: CalendarView;
  setView: (v: CalendarView) => void;
  anchor: string;
  setAnchor: (d: string) => void;
  agendaTo: string;
  weekStartsOn: 0 | 1;
  filters: CalendarFilters;
  setFilters: (f: CalendarFilters) => void;
  onEdit: (i: ScheduleItem) => void;
  onDelete: (i: ScheduleItem) => void;
  onCreate: (date: string, time?: string) => void;
}) {
  const { from, to } = rangeFor(view, anchor, agendaTo, weekStartsOn);
  const { data, isLoading, isError, error, refetch } = useScheduleItems(from, to, {
    kind: filters.kind || undefined,
    targetId: filters.targetId || undefined,
    state: filters.state || undefined,
  });
  const { data: targets } = targetsApi.useList({ limit: 200 });
  const step = view === 'day' ? 1 : view === 'week' ? 7 : view === 'agenda' ? 14 : 0;
  const move = (dir: 1 | -1) => {
    if (view === 'month') {
      const d = new Date(`${anchor}T00:00:00`);
      d.setMonth(d.getMonth() + dir, 1);
      setAnchor(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`);
    } else setAnchor(shiftDate(anchor, step * dir));
  };
  const title =
    view === 'day' ? dayLabel(anchor, 'EEEE, d MMMM yyyy') : view === 'month' ? dayLabel(anchor, 'MMMM yyyy') : `${dayLabel(from, 'd MMM')} – ${dayLabel(to, 'd MMM yyyy')}`;

  return (
    <Card>
      <div className="flex flex-wrap items-center gap-2 border-b px-3 py-3 sm:px-4">
        <PillTabs<CalendarView>
          value={view}
          onChange={setView}
          items={[
            { value: 'day', label: 'Day' },
            { value: 'week', label: 'Week' },
            { value: 'month', label: 'Month' },
            { value: 'agenda', label: 'Agenda' },
          ]}
        />
        <div className="flex items-center gap-1">
          <Button size="icon-sm" variant="ghost" onClick={() => move(-1)} aria-label="Previous">
            <ChevronLeft />
          </Button>
          <span className="min-w-40 text-center text-sm font-medium">{title}</span>
          <Button size="icon-sm" variant="ghost" onClick={() => move(1)} aria-label="Next">
            <ChevronRight />
          </Button>
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <ListFilter className="size-4 text-muted-foreground" aria-hidden />
          <div className="w-36">
            <Select
              aria-label="Filter by category"
              options={[{ value: STUDY_KINDS.join(','), label: 'All study' }, ...SCHEDULE_KINDS.map((k) => ({ value: k, label: KIND_META[k].label }))]}
              placeholder="All categories"
              value={filters.kind}
              onChange={(e) => setFilters({ ...filters, kind: e.target.value })}
            />
          </div>
          <div className="w-40">
            <Select
              aria-label="Filter by goal"
              options={(targets?.items ?? []).map((t) => ({ value: t.id, label: t.title }))}
              placeholder="All goals"
              value={filters.targetId}
              onChange={(e) => setFilters({ ...filters, targetId: e.target.value })}
            />
          </div>
          <div className="w-36">
            <Select
              aria-label="Filter by status"
              options={[
                ...SCHEDULE_STATES.map((s) => ({ value: s, label: labelOf(s) })),
                { value: 'in_progress,paused', label: 'In progress or paused' },
                { value: 'overdue', label: 'Overdue' },
              ]}
              placeholder="Any status"
              value={filters.state}
              onChange={(e) => setFilters({ ...filters, state: e.target.value })}
            />
          </div>
        </div>
      </div>
      {isError ? (
        <QueryError error={error} onRetry={() => refetch()} />
      ) : isLoading || !data ? (
        <div className="p-4">
          <Skeleton className="h-96" />
        </div>
      ) : view === 'day' ? (
        <DayView data={data} date={anchor} onEdit={onEdit} onDelete={onDelete} onCreate={onCreate} />
      ) : view === 'week' ? (
        <WeekView data={data} from={from} to={to} onEdit={onEdit} onPick={(d) => { setAnchor(d); setView('day'); }} onCreate={onCreate} />
      ) : view === 'month' ? (
        <MonthView data={data} from={from} to={to} month={anchor.slice(0, 7)} sundayFirst={weekStartsOn === 0} onPick={(d) => { setAnchor(d); setView('day'); }} />
      ) : (
        <AgendaView data={data} onEdit={onEdit} onDelete={onDelete} />
      )}
    </Card>
  );
}

function DayView({
  data,
  date,
  onEdit,
  onDelete,
  onCreate,
}: {
  data: ItemsResponse;
  date: string;
  onEdit: (i: ScheduleItem) => void;
  onDelete: (i: ScheduleItem) => void;
  onCreate: (date: string, time?: string) => void;
}) {
  const day = data.days.find((d) => d.date === date);
  const timed = data.items.filter((i) => i.dueDate === date && i.dueTime);
  const untimed = data.items.filter((i) => i.dueDate === date && !i.dueTime);
  const hours = Array.from({ length: 24 }, (_, h) => h);
  const shaded = [
    ...(day?.workStart && day.workEnd ? [{ start: toMin(day.workStart), end: toMin(day.workEnd), label: 'Office' }] : []),
    ...(day?.blocks ?? []).map((b) => ({ start: toMin(b.start), end: toMin(b.end), label: b.label })),
  ];
  // Overlapping tasks share the row width so none is hidden.
  const lanes = useMemo(() => {
    const sorted = [...timed].sort((a, b) => toMin(a.dueTime!) - toMin(b.dueTime!));
    const ends: number[] = [];
    return sorted.map((i) => {
      const s = toMin(i.dueTime!);
      let lane = ends.findIndex((e) => e <= s);
      if (lane === -1) lane = ends.length;
      ends[lane] = s + plannedMin(i);
      return { item: i, lane };
    });
  }, [timed]);
  const laneCount = Math.max(1, ...lanes.map((l) => l.lane + 1));

  return (
    <div className="p-3 sm:p-4">
      {day && (
        <p className="mb-3 text-xs text-muted-foreground">
          {labelOf(day.template)} routine · study window {fmtTime(day.studyStart)}–{fmtTime(day.studyEnd)} · max {day.maxTasks} tasks
        </p>
      )}
      {untimed.length > 0 && (
        <ul className="mb-4 space-y-2">
          {untimed.map((i) => (
            <ItemRow key={i.id} item={i} onEdit={() => onEdit(i)} onDelete={() => onDelete(i)} />
          ))}
        </ul>
      )}
      <div className="scrollbar-thin relative max-h-[640px] overflow-y-auto rounded-xl border">
        <div className="relative" style={{ height: 24 * HOUR_PX }}>
          {hours.map((h) => (
            <button
              key={h}
              type="button"
              onClick={() => onCreate(date, `${String(h).padStart(2, '0')}:00`)}
              className="absolute right-0 left-0 flex border-t text-left hover:bg-muted/30"
              style={{ top: h * HOUR_PX, height: HOUR_PX }}
              aria-label={`Add task at ${h}:00`}
            >
              <span className="w-14 shrink-0 pt-0.5 pl-2 text-[11px] text-muted-foreground">{fmtTime(`${String(h).padStart(2, '0')}:00`)}</span>
            </button>
          ))}
          {shaded.map((s, i) => (
            <div
              key={i}
              className="pointer-events-none absolute right-0 left-14 border-l-2 border-dashed border-slate-300 bg-slate-100/70 px-2 text-[11px] text-muted-foreground dark:border-slate-600 dark:bg-slate-500/10"
              style={{ top: (s.start / 60) * HOUR_PX, height: Math.max(12, ((s.end - s.start) / 60) * HOUR_PX) }}
            >
              {s.label}
            </div>
          ))}
          {data.interviews
            .filter((iv) => iv.date === date)
            .map((iv) => (
              <Link
                key={iv.id}
                to={`/interviews?id=${iv.id}`}
                className="absolute right-2 left-16 rounded-lg border-l-4 border-amber-500 bg-amber-50 px-2 py-1 text-xs font-medium dark:bg-amber-500/15"
                style={{ top: (toMin(iv.time) / 60) * HOUR_PX, height: ((iv.durationMin ?? 60) / 60) * HOUR_PX }}
              >
                Interview · {iv.company} ({iv.round})
              </Link>
            ))}
          {lanes.map(({ item, lane }) => {
            const start = toMin(item.dueTime!);
            const width = `calc((100% - 4.5rem) / ${laneCount})`;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onEdit(item)}
                className={cn(
                  'absolute overflow-hidden rounded-lg border-l-4 px-2 py-1 text-left text-xs shadow-sm transition hover:brightness-95',
                  KIND_META[item.kind].soft,
                  (item.state === 'completed' || item.state === 'skipped' || item.state === 'cancelled') && 'opacity-60',
                  item.state === 'missed' && 'ring-1 ring-red-400',
                )}
                style={{ top: (start / 60) * HOUR_PX, height: Math.max(20, (plannedMin(item) / 60) * HOUR_PX - 2), left: `calc(4rem + ${lane} * ${width})`, width }}
              >
                <span className="font-medium">{item.title}</span>
                <span className="ml-1 text-muted-foreground">· {labelOf(item.state)}</span>
              </button>
            );
          })}
          {date === data.today && (
            <div className="pointer-events-none absolute right-0 left-12 border-t-2 border-red-500" style={{ top: (data.nowMinutes / 60) * HOUR_PX }} aria-hidden />
          )}
        </div>
      </div>
    </div>
  );
}

function WeekView({
  data,
  from,
  to,
  onEdit,
  onPick,
  onCreate,
}: {
  data: ItemsResponse;
  from: string;
  to: string;
  onEdit: (i: ScheduleItem) => void;
  onPick: (d: string) => void;
  onCreate: (date: string) => void;
}) {
  const days = datesBetween(from, to);
  return (
    <div className="grid gap-2 p-3 sm:grid-cols-2 sm:p-4 lg:grid-cols-7">
      {days.map((d) => {
        const items = data.items.filter((i) => i.dueDate === d);
        const info = data.days.find((x) => x.date === d);
        const done = items.filter((i) => i.state === 'completed').length;
        return (
          <div key={d} className={cn('flex min-h-40 flex-col rounded-xl border p-2', d === data.today && 'border-primary ring-1 ring-primary/30')}>
            <div className="mb-2 flex items-center justify-between gap-1">
              <button type="button" onClick={() => onPick(d)} className="text-left text-sm font-semibold hover:text-primary">
                {dayLabel(d, 'EEE d')}
              </button>
              <Button size="icon-sm" variant="ghost" onClick={() => onCreate(d)} aria-label={`Add task on ${d}`}>
                <Plus />
              </Button>
            </div>
            {info && <p className="mb-1 text-[11px] text-muted-foreground">{labelOf(info.template)} · {done}/{items.length} done</p>}
            <ul className="space-y-1">
              {items.map((i) => (
                <li key={i.id}>
                  <button
                    type="button"
                    onClick={() => onEdit(i)}
                    className={cn(
                      'w-full rounded-md border-l-4 px-1.5 py-1 text-left text-[11px] leading-tight',
                      KIND_META[i.kind].soft,
                      (i.state === 'completed' || i.state === 'skipped' || i.state === 'cancelled') && 'line-through opacity-60',
                      i.state === 'missed' && 'ring-1 ring-red-400',
                    )}
                  >
                    {i.dueTime && <span className="font-semibold">{fmtTime(i.dueTime)} </span>}
                    {i.title}
                  </button>
                </li>
              ))}
              {data.interviews
                .filter((iv) => iv.date === d)
                .map((iv) => (
                  <li key={iv.id} className="rounded-md border-l-4 border-amber-500 bg-amber-50 px-1.5 py-1 text-[11px] dark:bg-amber-500/15">
                    {fmtTime(iv.time)} Interview · {iv.company}
                  </li>
                ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}

function MonthView({
  data,
  from,
  to,
  month,
  sundayFirst,
  onPick,
}: {
  data: ItemsResponse;
  from: string;
  to: string;
  month: string;
  sundayFirst: boolean;
  onPick: (d: string) => void;
}) {
  const days = datesBetween(from, to);
  const heads = sundayFirst ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  return (
    <div className="p-3 sm:p-4">
      <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-muted-foreground uppercase">
        {heads.map((d) => (
          <div key={d} className="py-1">
            {d}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {days.map((d) => {
          const items = data.items.filter((i) => i.dueDate === d && i.state !== 'cancelled');
          const done = items.filter((i) => i.state === 'completed').length;
          const missed = items.filter((i) => i.state === 'missed').length;
          return (
            <button
              key={d}
              type="button"
              onClick={() => onPick(d)}
              className={cn(
                'flex min-h-20 flex-col rounded-lg border p-1.5 text-left transition hover:bg-muted/40',
                !d.startsWith(month) && 'opacity-40',
                d === data.today && 'border-primary ring-1 ring-primary/30',
              )}
              aria-label={`${dayLabel(d, 'd MMMM')}: ${items.length} tasks, ${done} done, ${missed} missed`}
            >
              <span className="text-xs font-semibold">{Number(d.slice(8))}</span>
              <span className="mt-1 flex flex-wrap gap-0.5">
                {items.slice(0, 8).map((i) => (
                  <span key={i.id} className="size-1.5 rounded-full" style={{ background: KIND_META[i.kind].color }} />
                ))}
              </span>
              {items.length > 0 && (
                <span className="mt-auto text-[10px] text-muted-foreground">
                  {done}/{items.length}
                  {missed > 0 && <span className="text-red-500"> · {missed} missed</span>}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function AgendaView({ data, onEdit, onDelete }: { data: ItemsResponse; onEdit: (i: ScheduleItem) => void; onDelete: (i: ScheduleItem) => void }) {
  const byDate = useMemo(() => {
    const m = new Map<string, ScheduleItem[]>();
    for (const i of data.items) if (i.dueDate) m.set(i.dueDate, [...(m.get(i.dueDate) ?? []), i]);
    return [...m.entries()];
  }, [data.items]);
  if (!byDate.length) return <EmptyState title="No tasks match" description="Change the filters or date range, or add a task." />;
  return (
    <div className="space-y-5 p-3 sm:p-4">
      {byDate.map(([date, items]) => (
        <section key={date}>
          <h3 className={cn('mb-2 text-sm font-semibold', date === data.today && 'text-primary')}>
            {dayLabel(date, 'EEEE, d MMMM')} {date === data.today && '· Today'}
          </h3>
          <ul className="space-y-2">
            {items.map((i) => (
              <ItemRow key={i.id} item={i} onEdit={() => onEdit(i)} onDelete={() => onDelete(i)} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
