import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { AlertTriangle, CalendarClock, CheckCircle2, History, Sparkles, SkipForward, Sofa, XCircle } from 'lucide-react';
import { fmtTime } from '@/lib/format';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, EmptyState, PillTabs, Skeleton } from '@/components/ui/misc';
import { Badge } from '@/components/shared/badges';
import { useConfirm } from '@/components/shared/confirm';
import { QueryError } from '@/components/shared/QueryState';
import { useApplyRecovery, useMissed, useTaskAction, weekendProposals, type Proposal, type ScheduleItem } from './api';
import { KIND_META, KindDot, RescheduleDialog, SkipDialog, StateBadge, dayLabel, shiftDate } from './shared';

type Group = 'all' | 'today' | 'yesterday' | 'overdue' | 'repeated' | 'unfinished' | 'revision' | 'interview' | 'communication';

function reasonOf(i: ScheduleItem) {
  if (i.state === 'paused' || i.state === 'in_progress') return 'Started but not finished';
  if (i.dueTime) return `Window ${fmtTime(i.dueTime)} passed without a start`;
  return 'Day ended without a start';
}

export function MissedTab() {
  const { data, isLoading, isError, error, refetch } = useMissed();
  const apply = useApplyRecovery();
  const action = useTaskAction();
  const confirm = useConfirm();
  const [group, setGroup] = useState<Group>('all');
  const [dialog, setDialog] = useState<{ type: 'skip' | 'cancel' | 'reschedule'; item: ScheduleItem; initial?: { date: string; time: string | null } } | null>(null);
  const [weekendBusy, setWeekendBusy] = useState<string | null>(null);

  const groups = useMemo(() => {
    const items = data?.items ?? [];
    const today = data?.today ?? '';
    const yesterday = today ? shiftDate(today, -1) : '';
    const by: Record<Group, ScheduleItem[]> = {
      all: items,
      today: items.filter((i) => i.state === 'missed' && i.dueDate === today),
      yesterday: items.filter((i) => i.dueDate === yesterday),
      overdue: items.filter((i) => i.overdue),
      repeated: items.filter((i) => (i.missCount ?? 0) >= 2),
      unfinished: items.filter((i) => i.state === 'paused' || i.state === 'in_progress'),
      revision: items.filter((i) => i.kind === 'revision'),
      interview: items.filter((i) => i.kind === 'interview'),
      communication: items.filter((i) => i.kind === 'communication'),
    };
    return by;
  }, [data]);
  const proposals = useMemo(() => new Map((data?.proposals ?? []).map((p) => [p.taskId, p])), [data]);

  if (isError) return <QueryError error={error} onRetry={() => refetch()} />;
  if (isLoading || !data) return <Skeleton className="h-96" />;

  const placeable = data.proposals.filter((p): p is Proposal & { date: string } => Boolean(p.date));
  const rows = groups[group];

  const moveToWeekend = async (item: ScheduleItem) => {
    setWeekendBusy(item.id);
    try {
      const res = await weekendProposals();
      const p = res.proposals.find((x) => x.taskId === item.id);
      if (!p?.date) toast.error(p?.reason ?? 'This task cannot be moved automatically. Use Reschedule to pick a date.');
      else setDialog({ type: 'reschedule', item, initial: { date: p.date, time: p.time } });
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setWeekendBusy(null);
    }
  };

  const tabs: { value: Group; label: string }[] = [
    { value: 'all', label: 'All' },
    { value: 'today', label: 'Missed today' },
    { value: 'yesterday', label: 'Yesterday' },
    { value: 'overdue', label: 'Overdue' },
    { value: 'repeated', label: 'Repeatedly missed' },
    { value: 'unfinished', label: 'Unfinished' },
    { value: 'revision', label: 'Revision' },
    { value: 'interview', label: 'Interview practice' },
    { value: 'communication', label: 'Communication' },
  ];

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
      <Card>
        <CardHeader
          title="Missed & overdue"
          subtitle="Tasks from the last 60 days whose time passed without a start, completion or skip. Future tasks are never marked missed."
          icon={<AlertTriangle className="size-5 text-red-500" />}
          action={
            placeable.length > 0 && (
              <Button
                variant="gradient"
                size="sm"
                loading={apply.isPending}
                onClick={async () => {
                  const ok = await confirm({
                    title: 'Apply recovery plan',
                    message: `Move ${placeable.length} task${placeable.length === 1 ? '' : 's'} to the proposed free slots? Each one keeps its original date and miss count.`,
                    confirmLabel: 'Apply',
                    destructive: false,
                  });
                  if (ok) apply.mutate(placeable.map((p) => ({ taskId: p.taskId, date: p.date, time: p.time })));
                }}
              >
                <Sparkles /> Apply all proposals ({placeable.length})
              </Button>
            )
          }
        />
        <div className="overflow-x-auto border-b px-3 pb-3 sm:px-5">
          <PillTabs<Group> value={group} onChange={setGroup} items={tabs.map((t) => ({ ...t, count: groups[t.value].length }))} />
        </div>
        {!rows.length ? (
          <EmptyState icon={<CheckCircle2 />} title="Nothing here" description="No tasks in this group need recovery." />
        ) : (
          <ul className="divide-y">
            {rows.map((i) => {
              const p = proposals.get(i.id);
              return (
                <li key={i.id} className="space-y-2 px-3 py-3 sm:px-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium break-words">{i.title}</p>
                      <dl className="mt-1 grid grid-cols-2 gap-x-4 gap-y-0.5 text-xs text-muted-foreground sm:grid-cols-3">
                        <div>
                          <dt className="inline">Original: </dt>
                          <dd className="inline">{dayLabel(i.originalDueDate ?? i.dueDate!)}</dd>
                        </div>
                        {i.originalDueDate && i.originalDueDate !== i.dueDate && (
                          <div>
                            <dt className="inline">Now due: </dt>
                            <dd className="inline">{dayLabel(i.dueDate!)}</dd>
                          </div>
                        )}
                        <div className="flex items-center gap-1">
                          <KindDot kind={i.kind} /> {KIND_META[i.kind].label}
                        </div>
                        <div>
                          <dt className="inline">Goal: </dt>
                          <dd className="inline">
                            {i.targetId ? (
                              <Link className="text-primary hover:underline" to={`/targets?id=${i.targetId}`}>
                                {i.targetTitle ?? 'Goal'}
                              </Link>
                            ) : (
                              'None'
                            )}
                          </dd>
                        </div>
                        <div>
                          <dt className="inline">Reason: </dt>
                          <dd className="inline">{reasonOf(i)}</dd>
                        </div>
                        <div>
                          <dt className="inline">Previous misses: </dt>
                          <dd className={cn('inline', (i.missCount ?? 0) >= 2 && 'font-semibold text-red-500')}>{i.missCount ?? 0}</dd>
                        </div>
                        <div className="col-span-2 sm:col-span-3">
                          <dt className="inline">Proposed: </dt>
                          <dd className="inline">
                            {p?.date ? `${dayLabel(p.date)} at ${fmtTime(p.time)} (${p.reason})` : (p?.reason ?? 'Not movable automatically (personal or started task)')}
                          </dd>
                        </div>
                      </dl>
                    </div>
                    <StateBadge item={i} />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <Button size="sm" variant="outline" onClick={() => setDialog({ type: 'reschedule', item: i, initial: p?.date ? { date: p.date, time: p.time } : undefined })}>
                      <CalendarClock /> Reschedule
                    </Button>
                    <Button size="sm" variant="gradient" disabled={action.isPending} onClick={() => action.mutate({ id: i.id, action: 'complete' })}>
                      <CheckCircle2 /> Complete now
                    </Button>
                    <Button size="sm" variant="ghost" loading={weekendBusy === i.id} onClick={() => moveToWeekend(i)}>
                      <Sofa /> Move to weekend
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setDialog({ type: 'skip', item: i })}>
                      <SkipForward /> Skip with reason
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setDialog({ type: 'cancel', item: i })}>
                      <XCircle /> Cancel
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <div className="space-y-5">
        <Card className="p-4">
          <p className="flex items-center gap-2 text-sm font-semibold">
            <History className="size-4" /> Weekly recovery report
          </p>
          <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
            <Stat label="Currently missed" value={data.report.currentlyMissed} tone="text-red-500" />
            <Stat label="Overdue" value={data.report.overdue} />
            <Stat label="Rescheduled (7 days)" value={data.report.rescheduledLast7} />
            <Stat label="Skipped (7 days)" value={data.report.skippedLast7} />
            <Stat label="Missed 2+ times" value={data.report.repeated} tone={data.report.repeated ? 'text-red-500' : undefined} />
          </dl>
          {Object.keys(data.report.byKind).length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {Object.entries(data.report.byKind).map(([k, n]) => (
                <Badge key={k}>
                  {KIND_META[k as keyof typeof KIND_META]?.label ?? k}: {n}
                </Badge>
              ))}
            </div>
          )}
        </Card>
        <Card className="p-4 text-sm">
          <p className="font-semibold">How recovery works</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground">
            <li>Proposals look up to 14 days ahead, highest priority first.</li>
            <li>Slots stay inside each day's study window and avoid office hours, breaks, interviews and other timed tasks.</li>
            <li>Days already at their task limit are skipped. Personal tasks are never moved.</li>
            <li>
              Nothing moves until you apply it{data.autoRecover ? ', except that automatic recovery is on in Routines.' : '. Automatic recovery is off (Routines tab).'}
            </li>
          </ul>
        </Card>
      </div>

      {dialog?.type === 'reschedule' && <RescheduleDialog item={dialog.item} open initial={dialog.initial} onClose={() => setDialog(null)} />}
      {(dialog?.type === 'skip' || dialog?.type === 'cancel') && <SkipDialog item={dialog.item} open cancel={dialog.type === 'cancel'} onClose={() => setDialog(null)} />}
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: number; tone?: string }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className={cn('text-xl font-bold tabular-nums', tone)}>{value}</dd>
    </div>
  );
}
