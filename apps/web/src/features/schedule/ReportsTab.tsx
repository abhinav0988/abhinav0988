import { useState } from 'react';
import { BarChart3, ChevronLeft, ChevronRight } from 'lucide-react';
import { fmtHours, fmtMinutes } from '@/lib/format';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, EmptyState, PillTabs, Progress, Skeleton } from '@/components/ui/misc';
import { BarChart, HBarList } from '@/components/shared/charts';
import { QueryError } from '@/components/shared/QueryState';
import { useReport } from './api';
import { KIND_META, dayLabel, shiftDate } from './shared';

export function ReportsTab({ today }: { today: string }) {
  const [period, setPeriod] = useState<'week' | 'month'>('week');
  const [anchor, setAnchor] = useState(today);
  const { data, isLoading, isError, error, refetch } = useReport(period, anchor);
  const move = (dir: 1 | -1) => {
    if (period === 'week') setAnchor(shiftDate(anchor, 7 * dir));
    else {
      const d = new Date(`${anchor}T00:00:00`);
      d.setMonth(d.getMonth() + dir, 1);
      setAnchor(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <PillTabs
          value={period}
          onChange={(p) => {
            setPeriod(p);
            setAnchor(today);
          }}
          items={[
            { value: 'week', label: 'Weekly' },
            { value: 'month', label: 'Monthly' },
          ]}
        />
        <div className="flex items-center gap-1">
          <Button size="icon-sm" variant="ghost" onClick={() => move(-1)} aria-label="Previous period">
            <ChevronLeft />
          </Button>
          <span className="min-w-44 text-center text-sm font-medium">{data ? `${dayLabel(data.from, 'd MMM')} – ${dayLabel(data.to, 'd MMM yyyy')}` : '…'}</span>
          <Button size="icon-sm" variant="ghost" onClick={() => move(1)} aria-label="Next period">
            <ChevronRight />
          </Button>
        </div>
      </div>
      {isError ? (
        <QueryError error={error} onRetry={() => refetch()} />
      ) : isLoading || !data ? (
        <Skeleton className="h-96" />
      ) : !data.scheduled && !data.assessments ? (
        <EmptyState icon={<BarChart3 />} title="No scheduled work in this period" description="Reports are built from your tasks and assessments; nothing was scheduled here." />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-6">
            <Kpi label="Completion (to date)" value={data.completionRate == null ? '—' : `${data.completionRate}%`} sub={`${data.completed}/${data.scheduled} tasks`} />
            <Kpi label="Missed" value={data.missed} sub={`${data.skipped} skipped`} />
            <Kpi label="Study hours" value={fmtHours(data.completedStudyMin)} sub={`of ${fmtHours(data.plannedStudyMin)} planned`} />
            <Kpi label="DSA tasks" value={`${data.dsaCompleted}/${data.dsaScheduled}`} sub="completed / scheduled" />
            <Kpi label="English practice" value={fmtMinutes(data.englishMin)} sub={`${data.mocksCompleted} mocks done`} />
            <Kpi
              label="Study consistency"
              value={data.studyConsistency ? `${data.studyConsistency.pct}%` : '—'}
              sub={data.studyConsistency ? `${data.studyConsistency.activeDays}/${data.studyConsistency.elapsedDays} days with study` : 'Period not started'}
            />
          </div>
          <div className="grid gap-5 xl:grid-cols-2">
            <Card>
              <CardHeader title="Scheduled vs completed" subtitle="Tasks per day" />
              <div className="px-3 pb-4 sm:px-5">
                <BarChart
                  data={data.daily.map((d) => ({ ...d, label: dayLabel(d.date, period === 'week' ? 'EEE' : 'd') }))}
                  xKey="label"
                  series={[
                    { key: 'scheduled', label: 'Scheduled', color: '#94a3b8' },
                    { key: 'completed', label: 'Completed', color: '#10b981' },
                    { key: 'missed', label: 'Missed', color: '#ef4444' },
                  ]}
                  legend
                />
              </div>
            </Card>
            <Card>
              <CardHeader title="Study minutes" subtitle="Planned vs completed per day" />
              <div className="px-3 pb-4 sm:px-5">
                <BarChart
                  data={data.daily.map((d) => ({ ...d, label: dayLabel(d.date, period === 'week' ? 'EEE' : 'd') }))}
                  xKey="label"
                  series={[
                    { key: 'plannedStudyMin', label: 'Planned', color: '#c7d2fe' },
                    { key: 'completedStudyMin', label: 'Completed', color: '#6366f1' },
                  ]}
                  legend
                />
              </div>
            </Card>
            <Card>
              <CardHeader title="By category" subtitle="Completed / scheduled" />
              <div className="px-3 pb-4 sm:px-5">
                <HBarList
                  items={Object.entries(data.byKind).map(([k, v]) => ({
                    key: k,
                    label: KIND_META[k as keyof typeof KIND_META]?.label ?? k,
                    value: v.scheduled ? Math.round((v.completed / v.scheduled) * 100) : 0,
                    color: KIND_META[k as keyof typeof KIND_META]?.color,
                    right: `${v.completed}/${v.scheduled}${v.missed ? ` · ${v.missed} missed` : ''}`,
                  }))}
                  max={100}
                />
              </div>
            </Card>
            <Card>
              <CardHeader title="Needs attention" />
              <div className="space-y-3 px-3 pb-4 text-sm sm:px-5">
                {data.attention.length ? (
                  data.attention.map((a) => (
                    <p key={a.kind}>
                      <span className="font-medium">{KIND_META[a.kind as keyof typeof KIND_META]?.label ?? a.kind}</span>: {a.completed} of {a.scheduled} done, {a.missed} missed.
                    </p>
                  ))
                ) : (
                  <p className="text-muted-foreground">No category fell below half completion or had repeated misses.</p>
                )}
                <p className="text-muted-foreground">
                  {data.assessments} assessment{data.assessments === 1 ? '' : 's'} recorded
                  {data.interviewAvg != null ? ` · interview average ${data.interviewAvg}/100` : ' · interview answers not assessed'} · {data.topicsCovered} study topic
                  {data.topicsCovered === 1 ? '' : 's'} with completed work.
                </p>
              </div>
            </Card>
          </div>
          {data.goals.length > 0 && (
            <Card>
              <CardHeader title="Goal progress" subtitle="Current values of manually tracked goals" />
              <ul className="grid gap-3 px-3 pb-4 sm:grid-cols-2 sm:px-5 xl:grid-cols-3">
                {data.goals.map((g) => (
                  <li key={g.id} className="text-sm">
                    <div className="flex justify-between gap-2">
                      <span className="truncate">{g.title}</span>
                      <span className="shrink-0 text-muted-foreground">{g.pct}%</span>
                    </div>
                    <Progress value={g.pct} className="mt-1" />
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </>
      )}
    </div>
  );
}

function Kpi({ label, value, sub }: { label: string; value: React.ReactNode; sub?: string }) {
  return (
    <Card className="p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-xl font-bold tabular-nums">{value}</p>
      {sub && <p className="text-[11px] text-muted-foreground">{sub}</p>}
    </Card>
  );
}
