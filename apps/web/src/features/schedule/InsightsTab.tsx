import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { AlertTriangle, MessageSquare, Users } from 'lucide-react';
import { fmtMinutes, fmtTime } from '@/lib/format';
import { cn } from '@/lib/utils';
import { Card, CardHeader, Skeleton } from '@/components/ui/misc';
import { BarChart } from '@/components/shared/charts';
import { StatusBadge } from '@/components/shared/badges';
import { QueryError } from '@/components/shared/QueryState';
import { useInsights, type ScheduleItem } from './api';
import { dayLabel } from './shared';

export function InsightsTab() {
  const { data, isLoading, isError, error, refetch } = useInsights();
  if (isError) return <QueryError error={error} onRetry={() => refetch()} />;
  if (isLoading || !data) return <Skeleton className="h-96" />;
  const { weakPoints: wp, communication: cm, interview: iv } = data;

  return (
    <div className="grid gap-5 lg:grid-cols-2 2xl:grid-cols-3">
      <Card>
        <CardHeader
          title="Weak points"
          subtitle="Progress only changes through recorded assessments."
          icon={<AlertTriangle className="size-5 text-red-500" />}
          action={
            <Link to="/weak-points" className="text-xs text-primary hover:underline">
              Open
            </Link>
          }
        />
        <div className="space-y-4 px-3 pb-4 sm:px-5">
          <div className="grid grid-cols-3 gap-2 text-center">
            <Num label="Total" value={wp.total} />
            <Num label="Active" value={wp.active} tone="text-amber-600" />
            <Num label="Improving" value={wp.improving} tone="text-teal-600" />
            <Num label="Resolved" value={wp.resolved} tone="text-emerald-600" />
            <Num label="Reassess (7d)" value={wp.pendingReassessments} tone="text-red-500" />
            <Num label="Revisions due" value={wp.upcomingRevisions.length} />
          </div>
          {wp.reviseNext ? (
            <div className="rounded-xl border p-3 text-sm">
              <p className="text-xs text-muted-foreground">Revise next</p>
              <p className="font-medium">{wp.reviseNext.title}</p>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <StatusBadge value={wp.reviseNext.priority} />
                <StatusBadge value={wp.reviseNext.status} />
                {wp.reviseNext.nextReviewDate && <span>Review {dayLabel(wp.reviseNext.nextReviewDate, 'd MMM')}</span>}
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No open weak points.</p>
          )}
          <Section title="Upcoming revision sessions">
            {wp.upcomingRevisions.length ? (
              wp.upcomingRevisions.map((r) => (
                <Line key={r.id} left={r.title} right={`${dayLabel(r.date, 'd MMM')}${r.time ? ` ${fmtTime(r.time)}` : ''}`} href={`/tasks?id=${r.id}`} />
              ))
            ) : (
              <Muted>No revision tasks scheduled.</Muted>
            )}
          </Section>
          <Section title="Score change (first → latest assessment)">
            {wp.improvement.length ? (
              wp.improvement.slice(0, 5).map((p) => (
                <Line key={p.id} left={p.title} right={<span className={cn(p.last >= p.first ? 'text-emerald-600' : 'text-red-500')}>{p.first} → {p.last}</span>} />
              ))
            ) : (
              <Muted>Not assessed yet. Two or more scored attempts on a weak point are needed.</Muted>
            )}
          </Section>
        </div>
      </Card>

      <Card>
        <CardHeader
          title="Communication"
          subtitle="This week"
          icon={<MessageSquare className="size-5 text-cyan-500" />}
          action={
            <Link to="/communication" className="text-xs text-primary hover:underline">
              Open
            </Link>
          }
        />
        <div className="space-y-4 px-3 pb-4 sm:px-5">
          <div className="grid grid-cols-3 gap-2 text-center">
            <Num label="Planned" value={cm.planned} />
            <Num label="Completed" value={cm.completed} tone="text-emerald-600" />
            <Num label="Missed" value={cm.missed} tone="text-red-500" />
          </div>
          <p className="text-sm">
            Practice time: <span className="font-semibold">{fmtMinutes(cm.taskMinutes + cm.entryMinutes)}</span>
            <span className="text-muted-foreground"> ({fmtMinutes(cm.taskMinutes)} from tasks, {fmtMinutes(cm.entryMinutes)} from {cm.entriesPracticed} practice entries)</span>
          </p>
          <Section title="Recent assessments">
            {cm.recentAssessments.length ? (
              cm.recentAssessments.map((a) => <Line key={a.id} left={a.concept} right={`${a.score}/100`} />)
            ) : (
              <Muted>Not assessed</Muted>
            )}
          </Section>
          <Section title="Weekly average score">
            {cm.trend ? <BarChart data={cm.trend.map((t) => ({ ...t, label: dayLabel(t.week, 'd MMM') }))} xKey="label" series={[{ key: 'avg', label: 'Average', color: '#06b6d4' }]} height={140} /> : <Muted>Not assessed</Muted>}
          </Section>
          <NextTask label="Next communication task" item={cm.next} />
        </div>
      </Card>

      <Card>
        <CardHeader
          title="Interview preparation"
          icon={<Users className="size-5 text-amber-500" />}
          action={
            <Link to="/interviews" className="text-xs text-primary hover:underline">
              Open
            </Link>
          }
        />
        <div className="space-y-4 px-3 pb-4 sm:px-5">
          <div className="rounded-xl border p-3">
            <p className="text-xs text-muted-foreground">Readiness (last 30 days of scored answers)</p>
            {iv.readiness ? (
              <p className="text-2xl font-bold">
                {iv.readiness.avgScore}
                <span className="text-sm font-normal text-muted-foreground">
                  /100 average · {iv.readiness.passRate}% scored 70+ · {iv.readiness.attempts} attempts
                </span>
              </p>
            ) : (
              <p className="text-sm font-medium">Not assessed. Record at least 3 interview answers on Weak Points to see readiness.</p>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2 text-center">
            <Num label="Mocks done (28 days)" value={iv.completedMocks30} tone="text-emerald-600" />
            <Num label="Mocks pending" value={iv.pendingMocks} tone="text-amber-600" />
          </div>
          <Section title="Upcoming interviews">
            {iv.upcomingInterviews.length ? (
              iv.upcomingInterviews.map((i) => <Line key={i.id} left={`${i.company} · ${i.round}`} right={`${dayLabel(i.date, 'd MMM')} ${fmtTime(i.time)}`} href={`/interviews?id=${i.id}`} />)
            ) : (
              <Muted>No upcoming interviews.</Muted>
            )}
          </Section>
          <Section title="Answers to revise (scored below 70)">
            {iv.needsRevision.length ? (
              iv.needsRevision.map((a) => <Line key={a.id} left={a.question} right={`${a.score}/100`} href={a.weakPointId ? '/weak-points' : undefined} />)
            ) : (
              <Muted>Not assessed or nothing below 70.</Muted>
            )}
          </Section>
          <NextTask label="Next mock or interview practice" item={iv.nextMock} />
        </div>
      </Card>
    </div>
  );
}

function Num({ label, value, tone }: { label: string; value: number; tone?: string }) {
  return (
    <div className="rounded-lg bg-muted/50 p-2">
      <p className={cn('text-lg font-bold tabular-nums', tone)}>{value}</p>
      <p className="text-[11px] text-muted-foreground">{label}</p>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <p className="mb-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">{title}</p>
      <ul className="space-y-1">{children}</ul>
    </div>
  );
}

function Line({ left, right, href }: { left: ReactNode; right: ReactNode; href?: string }) {
  const body = (
    <>
      <span className="min-w-0 flex-1 truncate">{left}</span>
      <span className="shrink-0 text-xs text-muted-foreground">{right}</span>
    </>
  );
  return (
    <li>
      {href ? (
        <Link to={href} className="flex items-center gap-2 rounded px-1 text-sm hover:bg-muted/50">
          {body}
        </Link>
      ) : (
        <div className="flex items-center gap-2 px-1 text-sm">{body}</div>
      )}
    </li>
  );
}

const Muted = ({ children }: { children: ReactNode }) => <li className="text-sm text-muted-foreground">{children}</li>;

function NextTask({ label, item }: { label: string; item: ScheduleItem | null }) {
  return (
    <div className="rounded-xl bg-muted/40 p-3 text-sm">
      <p className="text-xs text-muted-foreground">{label}</p>
      {item ? (
        <p className="font-medium">
          {item.title}{' '}
          <span className="text-xs font-normal text-muted-foreground">
            {item.dueDate && dayLabel(item.dueDate, 'd MMM')} {item.dueTime && fmtTime(item.dueTime)}
          </span>
        </p>
      ) : (
        <p className="text-muted-foreground">Nothing scheduled in the next two weeks.</p>
      )}
    </div>
  );
}
