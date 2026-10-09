import { useState } from 'react';
import { Link } from 'react-router';
import { ChevronDown, ChevronUp, GraduationCap, Link2, Target } from 'lucide-react';
import { labelOf } from '@progressstack/shared';
import { fmtHours } from '@/lib/format';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, EmptyState, PillTabs, Progress, Skeleton } from '@/components/ui/misc';
import { StatusBadge } from '@/components/shared/badges';
import { useConfirm } from '@/components/shared/confirm';
import { QueryError } from '@/components/shared/QueryState';
import { useLinkTopicRange, usePlanDays, usePlans, type PlanSummary } from './api';
import { KIND_META, dayLabel } from './shared';

const DAY_TONE: Record<string, string> = {
  completed: 'bg-emerald-500',
  partial: 'bg-amber-400',
  missed: 'bg-red-500',
  today: 'bg-primary',
  upcoming: 'bg-muted-foreground/30',
  skipped: 'bg-slate-400',
};

export function PlansTab() {
  const { data, isLoading, isError, error, refetch } = usePlans();
  const [mode, setMode] = useState<'goals' | 'topics'>('goals');
  if (isError) return <QueryError error={error} onRetry={() => refetch()} />;
  if (isLoading || !data) return <Skeleton className="h-96" />;
  const goals = data.goals.filter((g) => g.totalTasks > 0 || g.status !== 'completed');
  return (
    <div className="space-y-4">
      <PillTabs
        value={mode}
        onChange={setMode}
        items={[
          { value: 'goals', label: 'Goals', count: goals.length },
          { value: 'topics', label: 'Study topics', count: data.topics.length },
        ]}
      />
      {mode === 'goals' ? (
        !goals.length ? (
          <EmptyState icon={<Target />} title="No goals yet" description="Create a goal in Targets and link tasks to it to track plan progress here." />
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {goals.map((g) => (
              <PlanCard
                key={g.id}
                type="target"
                plan={g}
                title={g.title}
                href={`/targets?id=${g.id}`}
                extra={
                  <p className="text-xs text-muted-foreground">
                    Goal value {g.currentValue} / {g.targetValue} {g.type === 'hours' ? 'hours' : ''}
                    {g.autoTrack && ' · tracked automatically'}
                  </p>
                }
              />
            ))}
          </div>
        )
      ) : !data.topics.length ? (
        <EmptyState icon={<GraduationCap />} title="No study topics" description="Add topics in Study Plan to see topic-level progress." />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {data.topics.map((t) => (
            <PlanCard
              key={t.id}
              type="topic"
              plan={t}
              title={t.name}
              href={`/study-plan?id=${t.id}`}
              extra={
                <p className="text-xs text-muted-foreground">
                  Milestones {t.milestonesDone}/{t.milestonesTotal} · Daily log {fmtHours(t.loggedMin)}
                  {t.estimatedHours ? ` of ${t.estimatedHours}h estimated` : ''}
                </p>
              }
              linkAction={t.startDate && t.targetDate ? t.id : undefined}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function PlanCard({
  type,
  plan,
  title,
  href,
  extra,
  linkAction,
}: {
  type: 'target' | 'topic';
  plan: PlanSummary;
  title: string;
  href: string;
  extra?: React.ReactNode;
  linkAction?: string;
}) {
  const [open, setOpen] = useState(false);
  const link = useLinkTopicRange();
  const confirm = useConfirm();
  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <Link to={href} className="font-semibold hover:text-primary">
            {title}
          </Link>
          <p className="text-xs text-muted-foreground">
            {plan.startDate && plan.targetDate ? `${dayLabel(plan.startDate, 'd MMM')} → ${dayLabel(plan.targetDate, 'd MMM yyyy')}` : 'No date range set'}
            {plan.daysRemaining != null && ` · ${plan.daysRemaining} days left`}
          </p>
        </div>
        <StatusBadge value={plan.status} />
      </div>

      {plan.totalTasks === 0 ? (
        <div className="mt-3 space-y-2 text-sm text-muted-foreground">
          <p>No tasks are linked to this {type === 'target' ? 'goal' : 'topic'} yet, so progress cannot be measured.</p>
          {linkAction && (
            <Button
              size="sm"
              variant="outline"
              loading={link.isPending}
              onClick={async () => {
                const ok = await confirm({
                  title: 'Link tasks by date range',
                  message: `Link unlinked study tasks dated inside this topic's start and target dates to "${title}"? Tasks already linked to another topic are not changed.`,
                  confirmLabel: 'Link tasks',
                  destructive: false,
                });
                if (ok) link.mutate(linkAction);
              }}
            >
              <Link2 /> Link tasks in this date range
            </Button>
          )}
        </div>
      ) : (
        <>
          <div className="mt-3 flex items-end justify-between gap-2">
            <p className="text-sm">
              {plan.dayIndex != null && plan.dayIndex > 0 ? (
                <>
                  <span className="font-semibold">
                    Day {plan.dayIndex} of {plan.totalDays}
                  </span>
                  <span className="text-muted-foreground"> · {plan.completedDays} days fully completed</span>
                </>
              ) : (
                <span className="text-muted-foreground">Starts {plan.startDate ? dayLabel(plan.startDate) : 'later'}</span>
              )}
            </p>
            <span className="text-2xl font-bold tabular-nums">{plan.completionPct}%</span>
          </div>
          <Progress value={plan.completionPct} className="mt-2" />
          <dl className="mt-3 grid grid-cols-3 gap-2 text-center text-xs sm:grid-cols-6">
            <Mini label="Tasks" value={plan.totalTasks} />
            <Mini label="Done" value={plan.completed} tone="text-emerald-600" />
            <Mini label="Active" value={plan.inProgress} tone="text-blue-600" />
            <Mini label="Pending" value={plan.pending} tone="text-amber-600" />
            <Mini label="Missed" value={plan.missed} tone="text-red-500" />
            <Mini label="Revision" value={plan.revisionSessions} />
          </dl>
          <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-muted-foreground">
            <p>
              Planned <span className="font-medium text-foreground">{fmtHours(plan.plannedMin)}</span> · Tracked{' '}
              <span className="font-medium text-foreground">{fmtHours(plan.actualMin)}</span>
            </p>
            <p>
              Days: {plan.partialDays} partial · {plan.missedDays} missed · {plan.upcomingDays} ahead
            </p>
          </div>
          <div className="mt-3 space-y-1 text-sm">
            <p>
              <span className="text-muted-foreground">Today: </span>
              {plan.current ? plan.current.title : 'Nothing scheduled'}
            </p>
            <p>
              <span className="text-muted-foreground">Next: </span>
              {plan.next ? `${plan.next.title} (${dayLabel(plan.next.date, 'd MMM')})` : 'Nothing scheduled'}
            </p>
          </div>
          {extra && <div className="mt-2">{extra}</div>}
          <Button size="sm" variant="ghost" className="mt-2" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
            {open ? <ChevronUp /> : <ChevronDown />} Day-by-day breakdown
          </Button>
          {open && <DayBreakdown type={type} id={plan.id} />}
        </>
      )}
    </Card>
  );
}

function DayBreakdown({ type, id }: { type: 'target' | 'topic'; id: string }) {
  const { data, isLoading, isError, error, refetch } = usePlanDays(type, id);
  if (isError) return <QueryError error={error} onRetry={() => refetch()} />;
  if (isLoading || !data) return <Skeleton className="mt-2 h-32" />;
  return (
    <div className="mt-2 space-y-3">
      <div className="flex flex-wrap gap-1" aria-label="Day status strip">
        {data.days.map((d) => (
          <span key={d.date} title={`${d.date}: ${labelOf(d.status)} (${d.completed}/${d.total})`} className={cn('h-4 w-3 rounded-sm', DAY_TONE[d.status])} />
        ))}
      </div>
      <ul className="scrollbar-thin max-h-80 space-y-2 overflow-y-auto pr-1">
        {data.days.map((d) => (
          <li key={d.date} className="rounded-lg border p-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium">{dayLabel(d.date)}</span>
              <span className={cn('rounded px-1.5 py-0.5 text-white', DAY_TONE[d.status])}>
                {labelOf(d.status)} · {d.completed}/{d.total}
              </span>
            </div>
            <ul className="mt-1 space-y-0.5 text-xs">
              {d.tasks.map((t) => (
                <li key={t.id} className="flex items-center gap-1.5">
                  <span className="size-1.5 shrink-0 rounded-full" style={{ background: KIND_META[t.kind].color }} />
                  <span className={cn('min-w-0 flex-1 truncate', t.state === 'completed' && 'text-muted-foreground line-through')}>{t.title}</span>
                  <span className={cn('shrink-0', t.state === 'missed' ? 'text-red-500' : 'text-muted-foreground')}>{labelOf(t.state)}</span>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Mini({ label, value, tone }: { label: string; value: number; tone?: string }) {
  return (
    <div className="flex flex-col-reverse rounded-lg bg-muted/50 p-1.5">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={cn('text-base font-bold tabular-nums', tone)}>{value}</dd>
    </div>
  );
}
