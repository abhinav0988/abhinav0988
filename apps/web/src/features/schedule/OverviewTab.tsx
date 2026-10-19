import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Briefcase, CalendarCheck2, Clock, Coffee, Users } from 'lucide-react';
import { labelOf } from '@progressstack/shared';
import { fmtMinutes, fmtTime } from '@/lib/format';
import { cn } from '@/lib/utils';
import { Card, CardHeader, EmptyState, Progress, Skeleton } from '@/components/ui/misc';
import { QueryError } from '@/components/shared/QueryState';
import { useScheduleItems, type DayInfo, type ItemsResponse, type ScheduleItem } from './api';
import { ItemRow, KIND_META, StateBadge, TaskActions, dayLabel, plannedMin, shiftDate, timeRange } from './shared';
import { STUDY_KINDS } from '@progressstack/shared';

type Entry =
  | { type: 'care'; at: number; label: string; link: string }
  | { type: 'task'; at: number; item: ScheduleItem }
  | { type: 'block'; at: number; end: number; label: string; office: boolean }
  | { type: 'interview'; at: number; label: string; id: string };

const toMin = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};

function timeline(day: DayInfo | undefined, data: ItemsResponse, date: string): Entry[] {
  const out: Entry[] = [];
  if (day?.workStart && day.workEnd) out.push({ type: 'block', at: toMin(day.workStart), end: toMin(day.workEnd), label: 'Office', office: true });
  for (const b of day?.blocks ?? []) out.push({ type: 'block', at: toMin(b.start), end: toMin(b.end), label: b.label, office: false });
  for (const i of data.items.filter((x) => x.dueDate === date)) out.push({ type: 'task', at: i.dueTime ? toMin(i.dueTime) : 1440, item: i });
  for (const iv of data.interviews.filter((x) => x.date === date)) out.push({ type: 'interview', at: toMin(iv.time), label: `${iv.company} – ${iv.round}`, id: iv.id });
  for (const item of data.care ?? []) if (item.date === date) out.push({ type: 'care', at: toMin(item.time), label: `${item.title} · ${item.state}`, link: item.link });
  return out.sort((a, b) => a.at - b.at);
}

/** Ticks once a minute so running timers and "now" stay current without refetching. */
function useMinuteTick() {
  const [, setTick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTick((n) => n + 1), 60_000);
    return () => clearInterval(t);
  }, []);
}

export function OverviewTab({ today, onEdit, onDelete }: { today: string; onEdit: (i: ScheduleItem) => void; onDelete: (i: ScheduleItem) => void }) {
  useMinuteTick();
  const tomorrow = shiftDate(today, 1);
  const { data, isLoading, isError, error, refetch } = useScheduleItems(today, tomorrow);
  if (isError) return <QueryError error={error} onRetry={() => refetch()} />;
  if (isLoading || !data) return <Skeleton className="h-96" />;

  const day = data.days.find((d) => d.date === data.today);
  const entries = timeline(day, data, data.today);
  const todays = data.items.filter((i) => i.dueDate === data.today);
  const running = todays.find((i) => i.state === 'in_progress') ?? data.items.find((i) => i.state === 'in_progress');
  const nextUp = todays.find((i) => i.dueTime && (i.state === 'pending' || i.state === 'paused') && toMin(i.dueTime) + plannedMin(i) > data.nowMinutes);
  const study = todays.filter((i) => STUDY_KINDS.includes(i.kind) && i.state !== 'cancelled' && i.state !== 'skipped');
  const studyDone = study.filter((i) => i.state === 'completed').reduce((s, i) => s + (i.liveMin || plannedMin(i)), 0) +
    study.filter((i) => i.state !== 'completed').reduce((s, i) => s + i.liveMin, 0);
  const studyTarget = day?.studyTargetMin ?? 0;
  const tomorrowItems = data.items.filter((i) => i.dueDate === tomorrow && i.state !== 'cancelled' && i.state !== 'skipped');
  const tomorrowDay = data.days.find((d) => d.date === tomorrow);
  const nowIndex = entries.findIndex((e) => e.at > data.nowMinutes);

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
      <Card>
        <CardHeader
          title={`Today · ${dayLabel(data.today, 'EEEE, d MMMM')}`}
          subtitle={day ? `${labelOf(day.template)} routine · up to ${day.maxTasks} tasks · study window ${fmtTime(day.studyStart)}–${fmtTime(day.studyEnd)}` : undefined}
          icon={<CalendarCheck2 className="size-5 text-primary" />}
        />
        <div className="px-3 pb-4 sm:px-5">
          {!entries.length ? (
            <EmptyState icon={<CalendarCheck2 />} title="Nothing scheduled today" description="Add a task or study session to start planning your day." />
          ) : (
            <ol className="relative space-y-3 border-l pl-4 sm:pl-6">
              {entries.map((e, idx) => (
                <li key={e.type === 'task' ? e.item.id : `${e.type}-${idx}`} className="relative">
                  {idx === nowIndex && (
                    <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-red-600 dark:text-red-400" aria-label="Current time">
                      <span className="absolute -left-[21px] size-2.5 rounded-full bg-red-500 sm:-left-[29px]" />
                      Now · {fmtTime(`${String(Math.floor(data.nowMinutes / 60)).padStart(2, '0')}:${String(data.nowMinutes % 60).padStart(2, '0')}`)}
                    </div>
                  )}
                  {e.type === 'task' ? (
                    <ul>
                      <ItemRow item={e.item} onEdit={() => onEdit(e.item)} onDelete={() => onDelete(e.item)} />
                    </ul>
                  ) : e.type === 'block' ? (
                    <div className={cn('flex items-center gap-2 rounded-xl border border-dashed px-3 py-2 text-sm text-muted-foreground', e.office && 'bg-muted/40')}>
                      {e.office ? <Briefcase className="size-4" /> : <Coffee className="size-4" />}
                      <span className="font-medium">{e.label}</span>
                      <span className="ml-auto text-xs">
                        {fmtTime(`${String(Math.floor(e.at / 60)).padStart(2, '0')}:${String(e.at % 60).padStart(2, '0')}`)} –{' '}
                        {fmtTime(`${String(Math.floor(e.end / 60) % 24).padStart(2, '0')}:${String(e.end % 60).padStart(2, '0')}`)}
                      </span>
                    </div>
                  ) : e.type === 'care' ? (
                    <Link to={e.link} className="flex items-center gap-2 rounded-xl border border-l-4 border-l-teal-500 px-3 py-2 text-sm hover:bg-muted/40">Self-Care: {e.label} · {fmtTime(`${String(Math.floor(e.at / 60)).padStart(2, '0')}:${String(e.at % 60).padStart(2, '0')}`)}</Link>
                  ) : (
                    <Link to={`/interviews?id=${e.id}`} className="flex items-center gap-2 rounded-xl border border-l-4 border-l-amber-500 px-3 py-2 text-sm hover:bg-muted/40">
                      <Users className="size-4 text-amber-500" />
                      <span className="font-medium">Interview: {e.label}</span>
                    </Link>
                  )}
                </li>
              ))}
              {nowIndex === -1 && (
                <li className="relative flex items-center gap-2 text-xs font-semibold text-red-500">
                  <span className="absolute -left-[21px] size-2.5 rounded-full bg-red-500 sm:-left-[29px]" /> Now – the day's schedule is behind you
                </li>
              )}
            </ol>
          )}
        </div>
      </Card>

      <div className="space-y-5">
        <Card className="p-4">
          <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Right now</p>
          {running ? (
            <div className="mt-2 space-y-2">
              <p className="font-semibold break-words">{running.title}</p>
              <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <Clock className="size-4" /> {fmtMinutes(running.liveMin)} tracked of {fmtMinutes(plannedMin(running))}
              </p>
              <Progress value={(running.liveMin / plannedMin(running)) * 100} />
              <TaskActions item={running} compact />
            </div>
          ) : nextUp ? (
            <div className="mt-2 space-y-2">
              <p className="text-sm text-muted-foreground">Next up</p>
              <p className="font-semibold break-words">{nextUp.title}</p>
              <p className="text-sm text-muted-foreground">{timeRange(nextUp)}</p>
              <TaskActions item={nextUp} compact />
            </div>
          ) : (
            <p className="mt-2 text-sm text-muted-foreground">No task is running and nothing else is timed for today.</p>
          )}
        </Card>

        <Card className="p-4">
          <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Study time today</p>
          <p className="mt-1 text-2xl font-bold">
            {fmtMinutes(studyDone)} <span className="text-sm font-normal text-muted-foreground">/ {fmtMinutes(studyTarget)} target</span>
          </p>
          <Progress value={studyTarget ? (studyDone / studyTarget) * 100 : 0} className="mt-2" />
          <p className="mt-2 text-xs text-muted-foreground">
            Counts tracked time, or the planned length of study tasks you marked complete.
          </p>
        </Card>

        <Card>
          <CardHeader title="Tomorrow" subtitle={tomorrowDay ? `${dayLabel(tomorrow)} · ${labelOf(tomorrowDay.template)} routine` : dayLabel(tomorrow)} />
          <ul className="space-y-2 px-3 pb-4 sm:px-5">
            {!tomorrowItems.length && <li className="text-sm text-muted-foreground">Nothing planned yet.</li>}
            {tomorrowItems.slice(0, 8).map((i) => (
              <li key={i.id} className="flex items-center gap-2 text-sm">
                <span className="w-24 shrink-0 text-xs text-muted-foreground">{i.dueTime ? fmtTime(i.dueTime) : 'Any time'}</span>
                <span className="size-2 shrink-0 rounded-full" style={{ background: KIND_META[i.kind].color }} />
                <span className="min-w-0 flex-1 truncate">{i.title}</span>
                <StateBadge item={i} />
              </li>
            ))}
            {tomorrowItems.length > 8 && <li className="text-xs text-muted-foreground">+{tomorrowItems.length - 8} more</li>}
          </ul>
        </Card>
      </div>
    </div>
  );
}
