import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { addDays, addMonths, eachDayOfInterval, endOfMonth, endOfWeek, format, isSameMonth, parseISO, startOfMonth, startOfWeek } from 'date-fns';
import { CalendarDays, ChevronLeft, ChevronRight, Clock, Plus } from 'lucide-react';
import { CALENDAR_EVENT_TYPES, CALENDAR_FILTER_TYPES, calendarEventSchema, labelOf, type CalendarEventRow, type CalendarItem } from '@progressstack/shared';
import { api } from '@/lib/api';
import { fmtDate, fmtTime, relativeDay, todayStr } from '@/lib/format';
import { calendarEventsApi } from '@/lib/resources';
import { useUrlDrawer } from '@/lib/useUrlState';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Checkbox, toOptions } from '@/components/ui/form';
import { Card, CardHeader } from '@/components/ui/misc';
import { useConfirm } from '@/components/shared/confirm';
import { useCalendarRange } from '@/components/shared/MiniCalendar';
import { MiniCalendar } from '@/components/shared/MiniCalendar';
import { FormSheet, formDefaults, type FieldDef } from '@/components/shared/FormSheet';
import { QueryError } from '@/components/shared/QueryState';
import { PageHeader } from '@/components/shared/StatCard';
import { useAuth } from '@/features/auth/AuthProvider';

export const EVENT_COLORS: Record<string, string> = {
  self_care: '#0d9488',
  interview: '#8b5cf6',
  application: '#3b82f6',
  study: '#10b981',
  follow_up: '#ef4444',
  task: '#f59e0b',
  personal: '#f97316',
  deadline: '#e11d48',
};

const FIELDS: FieldDef[] = [
  { name: 'title', label: 'Title', required: true, placeholder: 'e.g. Mock interview with a friend' },
  { name: 'type', label: 'Type', type: 'select', required: true, options: toOptions(CALENDAR_EVENT_TYPES), span: 1 },
  { name: 'startsAt', label: 'Starts', type: 'datetime', required: true, span: 1 },
  { name: 'endsAt', label: 'Ends', type: 'datetime', span: 1 },
  { name: 'description', label: 'Description', type: 'textarea', optional: true },
];

function EventFormSheet({ open, onOpenChange, event, date }: { open: boolean; onOpenChange: (o: boolean) => void; event?: CalendarEventRow | null; date: string }) {
  const save = calendarEventsApi.useSave();
  const remove = calendarEventsApi.useRemove();
  const confirm = useConfirm();
  const start = new Date(`${date}T10:00:00`).getTime();
  const defaults = formDefaults(event, { title: '', type: 'personal', startsAt: start, endsAt: start + 3_600_000, description: '' });
  return (
    <FormSheet
      open={open}
      onOpenChange={onOpenChange}
      title={event ? 'Edit Event' : 'Add Event'}
      icon={<CalendarDays />}
      schema={calendarEventSchema}
      fields={FIELDS}
      defaultValues={defaults}
      loading={save.isPending}
      submitLabel={event ? 'Save Changes' : 'Add Event'}
      extraFooter={
        event && (
          <Button
            variant="destructive-outline"
            className="mr-auto"
            onClick={async () => {
              if (await confirm({ message: `Delete "${event.title}"?` })) {
                await remove.mutateAsync(event.id);
                onOpenChange(false);
              }
            }}
          >
            Delete
          </Button>
        )
      }
      onSubmit={async (data) => {
        await save.mutateAsync({ id: event?.id, data });
        onOpenChange(false);
      }}
    />
  );
}

function EventChip({ item, onClick }: { item: CalendarItem; onClick: () => void }) {
  const color = EVENT_COLORS[item.type] ?? '#64748b';
  return (
    <button
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className={cn('flex w-full items-center gap-1 truncate rounded-md px-1.5 py-0.5 text-left text-[11px] font-medium', item.done && 'line-through')}
      style={{ background: `${color}1f`, color: `color-mix(in srgb, ${color} 62%, var(--foreground))` }}
      title={item.title}
    >
      {item.time && <span className="shrink-0 opacity-80">{fmtTime(item.time).replace(':00', '')}</span>}
      <span className="truncate">{item.title}</span>
    </button>
  );
}

function ItemRow({ item, onClick }: { item: CalendarItem; onClick: () => void }) {
  const color = EVENT_COLORS[item.type] ?? '#64748b';
  return (
    <button onClick={onClick} className="flex w-full items-start gap-3 rounded-xl px-2 py-2 text-left hover:bg-muted">
      <span className="mt-1.5 size-2.5 shrink-0 rounded-full" style={{ background: color }} />
      <div className="min-w-0 flex-1">
        <p className={cn('truncate text-sm font-medium', item.done && 'text-muted-foreground line-through')}>{item.title}</p>
        {item.subtitle && <p className="truncate text-xs text-muted-foreground">{item.subtitle}</p>}
      </div>
      <span className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground">
        {item.time ? (
          <>
            <Clock className="size-3" /> {fmtTime(item.time)}
          </>
        ) : (
          'All day'
        )}
      </span>
    </button>
  );
}

export function CalendarPage() {
  const navigate = useNavigate();
  const { preferences } = useAuth();
  const weekStartsOn = preferences?.weekStart === 'monday' ? 1 : 0;
  const [params, setParams] = useSearchParams();
  const selected = params.get('date') ?? todayStr();
  const [month, setMonth] = useState(() => startOfMonth(parseISO(selected)));
  const [types, setTypes] = useState<string[]>([...CALENDAR_FILTER_TYPES]);
  const { creating, setCreating, close } = useUrlDrawer();
  const [editing, setEditing] = useState<CalendarEventRow | null>(null);

  const days = useMemo(
    () => eachDayOfInterval({ start: startOfWeek(startOfMonth(month), { weekStartsOn }), end: endOfWeek(endOfMonth(month), { weekStartsOn }) }),
    [month, weekStartsOn],
  );
  const from = format(days[0], 'yyyy-MM-dd');
  const to = format(days[days.length - 1], 'yyyy-MM-dd');
  const typeParam = types.length === CALENDAR_FILTER_TYPES.length ? undefined : types.join(',') || 'none';
  const { data, isError, error, refetch } = useCalendarRange(from, to, typeParam);
  const today = todayStr();
  const upcomingTo = format(addDays(parseISO(today), 14), 'yyyy-MM-dd');
  const { data: upcoming } = useCalendarRange(today, upcomingTo, typeParam);

  const byDate = useMemo(() => {
    const m = new Map<string, CalendarItem[]>();
    for (const it of data?.items ?? []) m.set(it.date, [...(m.get(it.date) ?? []), it]);
    return m;
  }, [data]);

  const selectDate = (d: string) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set('date', d);
        return next;
      },
      { replace: true },
    );

  const open = async (it: CalendarItem) => {
    switch (it.source) {
      case 'self-care':
        return navigate(`/self-care?entry=${encodeURIComponent(it.sourceId)}`);
      case 'interview':
        return navigate(`/interviews?id=${it.sourceId}`);
      case 'application':
        return navigate(`/applications?id=${it.sourceId}`);
      case 'task':
        return navigate(it.sourceId ? `/tasks?id=${encodeURIComponent(it.sourceId)}` : '/tasks');
      case 'study':
        return navigate(`/daily-log?date=${it.date}`);
      case 'target':
        return navigate(it.sourceId ? `/targets?id=${encodeURIComponent(it.sourceId)}` : '/targets');
      case 'study_topic':
        return navigate(`/study-plan?id=${it.sourceId}`);
      case 'event':
        return setEditing(await api.get<CalendarEventRow>(`/calendar-events/${it.sourceId}`));
    }
  };

  const toggleType = (t: string) => setTypes((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]));
  const weekdayLabels = days.slice(0, 7).map((d) => format(d, 'EEE'));
  const selectedItems = byDate.get(selected) ?? [];

  return (
    <>
      <PageHeader
        title="Calendar"
        subtitle="Interviews, applications, follow-ups, study sessions, tasks and deadlines in one place."
        actions={
          <Button variant="gradient" onClick={() => setCreating(true)}>
            <Plus /> Add Event
          </Button>
        }
      />
      <div className="mb-4 flex flex-wrap gap-2">
        {CALENDAR_FILTER_TYPES.map((t) => (
          <label key={t} className={cn('flex cursor-pointer items-center gap-2 rounded-xl border bg-card px-3 py-2 text-sm font-medium', types.includes(t) && 'border-primary/40 bg-primary-soft')}>
            <Checkbox checked={types.includes(t)} onChange={() => toggleType(t)} />
            <span className="size-2.5 rounded-full" style={{ background: EVENT_COLORS[t] }} />
            {labelOf(t)}
          </label>
        ))}
      </div>
      {isError && <QueryError error={error} onRetry={() => refetch()} className="mb-4" />}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <Card className="overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3">
            <div className="flex items-center gap-2">
              <Button variant="outline" size="icon-sm" onClick={() => setMonth(addMonths(month, -1))} aria-label="Previous month">
                <ChevronLeft />
              </Button>
              <Button variant="outline" size="icon-sm" onClick={() => setMonth(addMonths(month, 1))} aria-label="Next month">
                <ChevronRight />
              </Button>
              <h2 className="ml-1 text-lg font-semibold">{format(month, 'MMMM yyyy')}</h2>
            </div>
            <Button
              variant="soft"
              size="sm"
              onClick={() => {
                setMonth(startOfMonth(new Date()));
                selectDate(today);
              }}
            >
              Today
            </Button>
          </div>
          <div className="grid grid-cols-7 border-b bg-muted/40 text-center text-xs font-medium text-muted-foreground">
            {weekdayLabels.map((d) => (
              <div key={d} className="py-2">
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {days.map((d) => {
              const key = format(d, 'yyyy-MM-dd');
              const items = byDate.get(key) ?? [];
              const isSel = key === selected;
              return (
                <div
                  key={key}
                  onClick={() => selectDate(key)}
                  className={cn(
                    'min-h-24 cursor-pointer border-r border-b p-1.5 transition last:border-r-0 hover:bg-muted/40 sm:min-h-28 [&:nth-child(7n)]:border-r-0',
                    !isSameMonth(d, month) && 'bg-muted/20 text-muted-foreground',
                    isSel && 'bg-primary-soft/50',
                  )}
                >
                  <div className="mb-1 flex justify-end">
                    <span
                      className={cn(
                        'flex size-6 items-center justify-center rounded-full text-xs',
                        key === today && 'bg-primary font-semibold text-primary-foreground',
                      )}
                    >
                      {format(d, 'd')}
                    </span>
                  </div>
                  <div className="hidden space-y-0.5 sm:block">
                    {items.slice(0, 3).map((it) => (
                      <EventChip key={it.id} item={it} onClick={() => open(it)} />
                    ))}
                    {items.length > 3 && <p className="px-1.5 text-[11px] text-muted-foreground">+{items.length - 3} more</p>}
                  </div>
                  <div className="flex flex-wrap justify-center gap-0.5 sm:hidden">
                    {items.slice(0, 4).map((it) => (
                      <span key={it.id} className="size-1.5 rounded-full" style={{ background: EVENT_COLORS[it.type] }} />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        <div className="space-y-4">
          <Card className="p-4">
            <MiniCalendar selected={selected} onSelect={selectDate} />
          </Card>
          <Card>
            <CardHeader title={fmtDate(selected, 'EEEE, dd MMM')} subtitle={`${selectedItems.length} events`} />
            <div className="px-3 pb-4">
              {selectedItems.length ? (
                selectedItems.map((it) => <ItemRow key={it.id} item={it} onClick={() => open(it)} />)
              ) : (
                <p className="py-6 text-center text-sm text-muted-foreground">Nothing scheduled.</p>
              )}
            </div>
          </Card>
          <Card>
            <CardHeader title="Upcoming (14 days)" />
            <div className="px-3 pb-4">
              {!upcoming?.items.filter((i) => !i.done).length && <p className="py-6 text-center text-sm text-muted-foreground">No upcoming events.</p>}
              {upcoming?.items
                .filter((i) => !i.done)
                .slice(0, 8)
                .map((it) => (
                  <div key={it.id}>
                    <p className="px-2 pt-1 text-[11px] font-medium text-muted-foreground uppercase">{relativeDay(it.date)}</p>
                    <ItemRow item={it} onClick={() => open(it)} />
                  </div>
                ))}
            </div>
          </Card>
        </div>
      </div>

      <EventFormSheet
        open={creating || Boolean(editing)}
        event={editing}
        date={selected}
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
