import { useMemo, useState } from 'react';
import { addMonths, eachDayOfInterval, endOfMonth, endOfWeek, format, isSameMonth, startOfMonth, startOfWeek } from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import type { CalendarItem } from '@progressstack/shared';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';
import { todayStr } from '@/lib/format';
import { colorFor } from './badges';

const DOT: Record<string, string> = {
  interview: '#8b5cf6',
  application: '#3b82f6',
  study: '#10b981',
  follow_up: '#ef4444',
  task: '#f59e0b',
  personal: '#f97316',
};

export function useCalendarRange(from: string, to: string, types?: string) {
  return useQuery({
    queryKey: ['calendar', from, to, types ?? ''],
    queryFn: () => api.get<{ items: CalendarItem[] }>('/calendar', { from, to, types }),
  });
}

export function MiniCalendar({
  selected,
  onSelect,
  month: controlledMonth,
  onMonthChange,
  className,
}: {
  selected?: string;
  onSelect?: (date: string) => void;
  month?: Date;
  onMonthChange?: (d: Date) => void;
  className?: string;
}) {
  const [innerMonth, setInnerMonth] = useState(() => (selected ? new Date(`${selected}T00:00:00`) : new Date()));
  const month = controlledMonth ?? innerMonth;
  const setMonth = (d: Date) => (onMonthChange ? onMonthChange(d) : setInnerMonth(d));

  const days = useMemo(
    () => eachDayOfInterval({ start: startOfWeek(startOfMonth(month), { weekStartsOn: 0 }), end: endOfWeek(endOfMonth(month), { weekStartsOn: 0 }) }),
    [month],
  );
  const from = format(days[0], 'yyyy-MM-dd');
  const to = format(days[days.length - 1], 'yyyy-MM-dd');
  const { data } = useCalendarRange(from, to);
  const dots = useMemo(() => {
    const m = new Map<string, string[]>();
    for (const it of data?.items ?? []) {
      const list = m.get(it.date) ?? [];
      if (!list.includes(it.type)) list.push(it.type);
      m.set(it.date, list);
    }
    return m;
  }, [data]);
  const today = todayStr();

  return (
    <div className={cn('w-full min-w-0 max-w-full select-none', className)}>
      <div className="mb-2 flex min-w-0 items-center justify-between gap-2">
        <span className="min-w-0 truncate text-sm font-semibold">{format(month, 'MMMM yyyy')}</span>
        <div className="flex shrink-0 gap-1">
          <button type="button" className="rounded-lg border p-1 hover:bg-muted" onClick={() => setMonth(addMonths(month, -1))} aria-label="Previous month">
            <ChevronLeft className="size-4" />
          </button>
          <button type="button" className="rounded-lg border p-1 hover:bg-muted" onClick={() => setMonth(addMonths(month, 1))} aria-label="Next month">
            <ChevronRight className="size-4" />
          </button>
        </div>
      </div>
      <div className="grid min-w-0 grid-cols-7 text-center text-[11px] text-muted-foreground">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
          <div key={d} className="py-1">
            {d}
          </div>
        ))}
      </div>
      <div className="grid min-w-0 grid-cols-7 gap-y-0.5 text-center text-xs">
        {days.map((d) => {
          const key = format(d, 'yyyy-MM-dd');
          const isSel = key === selected;
          return (
            <button
              type="button"
              key={key}
              onClick={() => onSelect?.(key)}
              className={cn(
                'mx-auto flex aspect-square w-full max-w-8 flex-col items-center justify-center rounded-lg transition',
                !isSameMonth(d, month) && 'text-muted-foreground/50',
                key === today && !isSel && 'font-bold text-primary',
                isSel ? 'bg-primary text-primary-foreground' : 'hover:bg-muted',
              )}
            >
              {format(d, 'd')}
              <span className="flex h-1 gap-0.5">
                {(dots.get(key) ?? []).slice(0, 3).map((t, i) => (
                  <span key={t} className="size-1 rounded-full" style={{ background: isSel ? '#fff' : (DOT[t] ?? colorFor(t, i)) }} />
                ))}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
