import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { addDays, eachDayOfInterval, format, parseISO } from 'date-fns';
import { ArrowDownRight, ArrowUpRight, Briefcase, Building2, CalendarDays, Clock, Download, Lightbulb, Sparkles, Target, Trophy, Users, XCircle, type LucideIcon } from 'lucide-react';
import { APPLICATION_STATUSES, LOG_CATEGORIES, labelOf, isValidDate } from '@progressstack/shared';
import { api } from '@/lib/api';
import { fmtDate, fmtHours, fmtMinutes, todayStr } from '@/lib/format';
import { useApiQuery } from '@/lib/queries';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input, Select } from '@/components/ui/form';
import { Card, CardHeader, PillTabs, Skeleton } from '@/components/ui/misc';
import { StatusBadge } from '@/components/shared/badges';
import { BarChart, DonutChart, Funnel, HBarList } from '@/components/shared/charts';
import { QueryError } from '@/components/shared/QueryState';
import { PageHeader, StatCard, type IconTone } from '@/components/shared/StatCard';

type Range = { from: string; to: string };
type Kpi = { value: number; previous: number; change: number };
type FunnelStage = { stage: string; label: string; count: number };
type StudyData = {
  daily: { date: string; minutes: number }[];
  byTopic: { name: string; category: string | null; minutes: number }[];
  weekly: { week: string; minutes: number }[];
  statusHours: Record<string, number>;
  plannedHours: number;
  totalMinutes: number;
};
type Overview = {
  kpis: Record<string, Kpi>;
  statusCounts: Record<string, number>;
  timeline: Record<string, number | string>[];
  funnel: FunnelStage[];
  study: StudyData;
  topCompanies: { name: string; applications: number; interviews: number; offers: number; latestStatus: string }[];
  insights: { kind: 'highlight' | 'recommendation'; text: string }[];
};
type Group = { name: string; label: string; total: number; responded: number; rate: number };
type ApplicationsData = { total: number; statusCounts: Record<string, number>; timeline: Record<string, number | string>[]; bySource: Group[]; byWorkMode: Group[]; funnel: FunnelStage[] };
type InterviewsData = { total: number; byRound: Record<string, number>; byStatus: Record<string, number>; byMode: Record<string, number>; weekly: { week: string; count: number }[]; successRate: number };
type ActivityData = { daily: Record<string, number | string>[]; activeDays: number; totalMinutes: number; avgMinutesPerActiveDay: number };
type TargetsData = { total: number; byStatus: Record<string, number>; byCategory: { category: string; count: number; progress: number }[]; monthly: { month: string; progress: number }[] };
type TimeData = { hours: { hour: number; minutes: number }[]; weekdays: { day: string; minutes: number }[]; byCategory: Record<string, number>; totalMinutes: number };

const SECTIONS = ['overview', 'applications', 'interviews', 'study', 'activity', 'targets', 'time'] as const;
const RANGES = [
  { value: '7', label: 'Last 7 days' },
  { value: '30', label: 'Last 30 days' },
  { value: '90', label: 'Last 90 days' },
  { value: '365', label: 'Last 12 months' },
  { value: 'custom', label: 'Custom range' },
];

const slices = (rec: Record<string, number>) => Object.entries(rec).map(([key, value]) => ({ key, value }));
const shortDate = (d: string) => fmtDate(d, 'dd MMM');
const toHours = (m: number) => Math.round((m / 60) * 10) / 10;

function useSection<T>(section: string, range: Range) {
  return useApiQuery<T>(['analytics', section], `/analytics/${section}`, range);
}

function ChangeLabel({ change, invert = false }: { change: number; invert?: boolean }) {
  if (change === 0) return <span className="text-muted-foreground">No change</span>;
  // Previous period was empty — a percent is misleading.
  if (!Number.isFinite(change)) return <span className="text-muted-foreground">New</span>;
  const good = invert ? change <= 0 : change >= 0;
  const Icon = change >= 0 ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={cn('inline-flex items-center gap-0.5', good ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400')}>
      <Icon className="size-3.5" />
      {Math.abs(change)}% vs prev
    </span>
  );
}

function SectionSkeleton() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <Skeleton key={i} className="h-64" />
      ))}
    </div>
  );
}

function SectionError({ error, onRetry }: { error?: unknown; message?: string; onRetry: () => void }) {
  return <QueryError error={error} onRetry={onRetry} />;
}

const KPI_META: { key: string; label: string; icon: LucideIcon; tone: IconTone; format?: (v: number) => string; invert?: boolean }[] = [
  { key: 'companiesApplied', label: 'Companies Applied', icon: Building2, tone: 'blue' },
  { key: 'interviews', label: 'Interviews', icon: Users, tone: 'violet' },
  { key: 'offers', label: 'Offers', icon: Trophy, tone: 'green' },
  { key: 'rejections', label: 'Rejections', icon: XCircle, tone: 'red', invert: true },
  { key: 'studyMinutes', label: 'Study Hours', icon: Clock, tone: 'amber', format: (v) => fmtHours(v) },
  { key: 'goalCompletion', label: 'Goal Completion', icon: Target, tone: 'indigo', format: (v) => `${v}%` },
];

function StatusTimeline({ data }: { data: Record<string, number | string>[] }) {
  const present = APPLICATION_STATUSES.filter((s) => data.some((d) => Number(d[s] ?? 0) > 0));
  return <BarChart data={data} xKey="date" stacked legend series={present.map((s) => ({ key: s }))} formatX={shortDate} />;
}

function OverviewSection({ range }: { range: Range }) {
  const { data, isLoading, isError, error, refetch } = useSection<Overview>('overview', range);
  if (isLoading) return <SectionSkeleton />;
  if (isError || !data) return <SectionError error={error} onRetry={() => refetch()} />;
  const totalApps = Object.values(data.statusCounts).reduce((s, n) => s + n, 0);
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {KPI_META.map((m) => {
          const k = data.kpis[m.key];
          return (
            <StatCard
              key={m.key}
              icon={<m.icon />}
              label={m.label}
              value={m.format ? m.format(k.value) : k.value}
              sub={<ChangeLabel change={k.change} invert={m.invert} />}
              tone={m.tone}
            />
          );
        })}
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader title="Application Status Overview" />
          <div className="px-5 pb-5">
            <DonutChart data={slices(data.statusCounts).filter((s) => s.value > 0)} centerValue={totalApps} centerLabel="Applications" size={140} />
          </div>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader title="Applications Timeline" />
          <div className="px-3 pb-4">
            <StatusTimeline data={data.timeline} />
          </div>
        </Card>
        <Card>
          <CardHeader title="Interview Funnel" />
          <div className="px-5 pb-5">
            <Funnel stages={data.funnel.map((s) => ({ key: s.stage, label: s.label, count: s.count }))} />
          </div>
        </Card>
        <Card>
          <CardHeader title="Monthly Study Hours" subtitle={fmtHours(data.study.totalMinutes)} />
          <div className="px-3 pb-4">
            <BarChart data={data.study.weekly.map((w) => ({ week: w.week, hours: toHours(w.minutes) }))} xKey="week" series={[{ key: 'hours', color: '#10b981' }]} formatX={shortDate} />
          </div>
        </Card>
        <Card>
          <CardHeader title="Productivity Insights" icon={<Sparkles />} />
          <ul className="space-y-2.5 px-5 pb-5">
            {data.insights.map((i, idx) => (
              <li key={idx} className="flex gap-2.5 text-sm">
                {i.kind === 'highlight' ? <Sparkles className="mt-0.5 size-4 shrink-0 text-primary" /> : <Lightbulb className="mt-0.5 size-4 shrink-0 text-amber-500" />}
                <span className={i.kind === 'recommendation' ? 'text-muted-foreground' : undefined}>{i.text}</span>
              </li>
            ))}
          </ul>
        </Card>
        <Card className="lg:col-span-3">
          <CardHeader title="Top Companies" />
          <div className="overflow-x-auto px-2 pb-3">
            {data.topCompanies.length ? (
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-muted-foreground">
                    <th className="px-3 py-2 font-medium">Company</th>
                    <th className="px-3 py-2 font-medium">Applications</th>
                    <th className="px-3 py-2 font-medium">Interviews</th>
                    <th className="px-3 py-2 font-medium">Offers</th>
                    <th className="px-3 py-2 font-medium">Latest Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.topCompanies.map((c) => (
                    <tr key={c.name} className="border-t">
                      <td className="px-3 py-2.5 font-medium">{c.name}</td>
                      <td className="px-3 py-2.5">{c.applications}</td>
                      <td className="px-3 py-2.5">{c.interviews}</td>
                      <td className="px-3 py-2.5">{c.offers}</td>
                      <td className="px-3 py-2.5">
                        <StatusBadge value={c.latestStatus} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="py-6 text-center text-sm text-muted-foreground">No applications in this period.</p>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}

function GroupTable({ rows }: { rows: Group[] }) {
  if (!rows.length) return <p className="py-6 text-center text-sm text-muted-foreground">No data.</p>;
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="text-left text-xs text-muted-foreground">
          <th className="px-3 py-2 font-medium">Source</th>
          <th className="px-3 py-2 font-medium">Applied</th>
          <th className="px-3 py-2 font-medium">Responses</th>
          <th className="px-3 py-2 font-medium">Response Rate</th>
        </tr>
      </thead>
      <tbody>
        {rows
          .sort((a, b) => b.total - a.total)
          .map((g) => (
            <tr key={g.name} className="border-t">
              <td className="px-3 py-2.5 font-medium">{g.name === 'unknown' ? 'Not set' : g.label}</td>
              <td className="px-3 py-2.5">{g.total}</td>
              <td className="px-3 py-2.5">{g.responded}</td>
              <td className="px-3 py-2.5">{g.rate}%</td>
            </tr>
          ))}
      </tbody>
    </table>
  );
}

function ApplicationsSection({ range }: { range: Range }) {
  const { data, isLoading, isError, error, refetch } = useSection<ApplicationsData>('applications', range);
  if (isLoading) return <SectionSkeleton />;
  if (isError || !data) return <SectionError error={error} onRetry={() => refetch()} />;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-3">
      <Card>
        <CardHeader title="Status Breakdown" />
        <div className="px-5 pb-5">
          <DonutChart data={slices(data.statusCounts).filter((s) => s.value > 0)} centerValue={data.total} centerLabel="Applications" size={140} />
        </div>
      </Card>
      <Card className="lg:col-span-2">
        <CardHeader title="Applications Over Time" />
        <div className="px-3 pb-4">
          <StatusTimeline data={data.timeline} />
        </div>
      </Card>
      <Card>
        <CardHeader title="Funnel" />
        <div className="px-5 pb-5">
          <Funnel stages={data.funnel.map((s) => ({ key: s.stage, label: s.label, count: s.count }))} />
        </div>
      </Card>
      <Card>
        <CardHeader title="By Source" />
        <div className="overflow-x-auto px-2 pb-3">
          <GroupTable rows={data.bySource} />
        </div>
      </Card>
      <Card>
        <CardHeader title="By Work Mode" />
        <div className="px-5 pb-5">
          <HBarList items={data.byWorkMode.map((g) => ({ key: g.name, label: g.name === 'unknown' ? 'Not set' : g.label, value: g.total, right: `${g.total} · ${g.rate}% resp.` }))} />
        </div>
      </Card>
    </div>
  );
}

function InterviewsSection({ range }: { range: Range }) {
  const { data, isLoading, isError, error, refetch } = useSection<InterviewsData>('interviews', range);
  if (isLoading) return <SectionSkeleton />;
  if (isError || !data) return <SectionError error={error} onRetry={() => refetch()} />;
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard icon={<Users />} label="Interviews" value={data.total} tone="violet" />
        <StatCard icon={<Trophy />} label="Success Rate" value={`${data.successRate}%`} sub="Selected vs decided" tone="green" />
        <StatCard icon={<Briefcase />} label="Online" value={data.byMode.online ?? 0} tone="blue" />
        <StatCard icon={<Building2 />} label="Onsite" value={data.byMode.onsite ?? 0} tone="orange" />
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader title="By Round" />
          <div className="px-5 pb-5">
            <DonutChart data={slices(data.byRound)} centerValue={data.total} centerLabel="Total" size={140} />
          </div>
        </Card>
        <Card>
          <CardHeader title="By Outcome" />
          <div className="px-5 pb-5">
            <DonutChart data={slices(data.byStatus)} centerValue={data.total} centerLabel="Total" size={140} />
          </div>
        </Card>
        <Card>
          <CardHeader title="Interviews per Week" />
          <div className="px-3 pb-4">
            <BarChart data={data.weekly} xKey="week" series={[{ key: 'count', color: '#8b5cf6' }]} formatX={shortDate} />
          </div>
        </Card>
      </div>
    </div>
  );
}

function StudySection({ range }: { range: Range }) {
  const { data, isLoading, isError, error, refetch } = useSection<StudyData>('study', range);
  if (isLoading) return <SectionSkeleton />;
  if (isError || !data) return <SectionError error={error} onRetry={() => refetch()} />;
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard icon={<Clock />} label="Hours Studied" value={fmtHours(data.totalMinutes)} tone="amber" />
        <StatCard icon={<Target />} label="Planned Hours" value={`${data.plannedHours} hrs`} tone="blue" />
        <StatCard icon={<Trophy />} label="Completed Topic Hours" value={`${data.statusHours.completed ?? 0} hrs`} tone="green" />
        <StatCard icon={<XCircle />} label="Overdue Topic Hours" value={`${data.statusHours.overdue ?? 0} hrs`} tone="red" />
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Daily Study Hours" />
          <div className="px-3 pb-4">
            <BarChart data={data.daily.map((d) => ({ date: d.date, hours: toHours(d.minutes) }))} xKey="date" series={[{ key: 'hours', color: '#3b82f6' }]} formatX={shortDate} />
          </div>
        </Card>
        <Card>
          <CardHeader title="Hours by Topic Status" />
          <div className="px-5 pb-5">
            <DonutChart data={slices(data.statusHours)} centerValue={data.plannedHours} centerLabel="Planned hrs" size={140} formatValue={(v) => `${v}h`} />
          </div>
        </Card>
        <Card className="lg:col-span-3">
          <CardHeader title="Time by Topic" />
          <div className="px-5 pb-5">
            {data.byTopic.length ? (
              <HBarList items={data.byTopic.map((t) => ({ key: t.name, label: t.name, value: t.minutes }))} formatValue={fmtMinutes} />
            ) : (
              <p className="py-6 text-center text-sm text-muted-foreground">No study logs in this period.</p>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}

function Heatmap({ daily, range }: { daily: Record<string, number | string>[]; range: Range }) {
  const totals = useMemo(() => {
    const m = new Map<string, number>();
    for (const d of daily) m.set(String(d.date), LOG_CATEGORIES.reduce((s, c) => s + Number(d[c] ?? 0), 0));
    return m;
  }, [daily]);
  const days = eachDayOfInterval({ start: parseISO(range.from), end: parseISO(range.to) });
  const max = Math.max(60, ...totals.values());
  return (
    <div className="flex flex-wrap gap-1">
      {days.map((d) => {
        const key = format(d, 'yyyy-MM-dd');
        const m = totals.get(key) ?? 0;
        const level = m === 0 ? 0 : Math.ceil((m / max) * 4);
        return (
          <span
            key={key}
            title={`${fmtDate(key)}: ${fmtMinutes(m)}`}
            className={cn('size-3.5 rounded-sm', ['bg-muted', 'bg-emerald-200', 'bg-emerald-300', 'bg-emerald-500', 'bg-emerald-700'][level], level > 0 && 'dark:opacity-90')}
          />
        );
      })}
    </div>
  );
}

function ActivitySection({ range }: { range: Range }) {
  const { data, isLoading, isError, error, refetch } = useSection<ActivityData>('activity', range);
  if (isLoading) return <SectionSkeleton />;
  if (isError || !data) return <SectionError error={error} onRetry={() => refetch()} />;
  const hoursDaily = data.daily.map((d) => ({ ...Object.fromEntries(LOG_CATEGORIES.map((c) => [c, toHours(Number(d[c] ?? 0))])), date: d.date }));
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-3">
        <StatCard icon={<Clock />} label="Total Logged" value={fmtHours(data.totalMinutes)} tone="blue" />
        <StatCard icon={<Target />} label="Active Days" value={data.activeDays} tone="green" />
        <StatCard icon={<Sparkles />} label="Avg per Active Day" value={fmtMinutes(data.avgMinutesPerActiveDay)} tone="violet" />
      </div>
      <Card>
        <CardHeader title="Consistency" subtitle="Each square is a day" />
        <div className="px-5 pb-5">
          <Heatmap daily={data.daily} range={range} />
        </div>
      </Card>
      <Card>
        <CardHeader title="Daily Hours by Category" />
        <div className="px-3 pb-4">
          <BarChart data={hoursDaily} xKey="date" stacked legend series={LOG_CATEGORIES.map((c) => ({ key: c }))} formatX={shortDate} />
        </div>
      </Card>
    </div>
  );
}

function TargetsSection({ range }: { range: Range }) {
  const { data, isLoading, isError, error, refetch } = useSection<TargetsData>('targets', range);
  if (isLoading) return <SectionSkeleton />;
  if (isError || !data) return <SectionError error={error} onRetry={() => refetch()} />;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-3">
      <Card>
        <CardHeader title="Targets by Status" />
        <div className="px-5 pb-5">
          <DonutChart data={slices(data.byStatus)} centerValue={data.total} centerLabel="Targets" size={140} />
        </div>
      </Card>
      <Card>
        <CardHeader title="Average Progress by Category" />
        <div className="px-5 pb-5">
          {data.byCategory.length ? (
            <HBarList items={data.byCategory.map((c) => ({ key: c.category, label: labelOf(c.category), value: c.progress, right: `${c.progress}% · ${c.count}` }))} max={100} />
          ) : (
            <p className="py-6 text-center text-sm text-muted-foreground">No targets in this period.</p>
          )}
        </div>
      </Card>
      <Card>
        <CardHeader title="Monthly Progress" subtitle="Average % by deadline month" />
        <div className="px-3 pb-4">
          <BarChart data={data.monthly} xKey="month" series={[{ key: 'progress', color: '#6366f1' }]} formatX={(m) => fmtDate(`${m}-01`, 'MMM yy')} formatY={(v) => `${v}%`} />
        </div>
      </Card>
    </div>
  );
}

function TimeSection({ range }: { range: Range }) {
  const { data, isLoading, isError, error, refetch } = useSection<TimeData>('time', range);
  if (isLoading) return <SectionSkeleton />;
  if (isError || !data) return <SectionError error={error} onRetry={() => refetch()} />;
  const hours = data.hours.filter((h) => h.hour >= 6 || h.minutes > 0);
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-3">
      <Card className="lg:col-span-2">
        <CardHeader title="Most Productive Hours" subtitle="Hours logged by start time" />
        <div className="px-3 pb-4">
          <BarChart
            data={hours.map((h) => ({ hour: format(new Date(2000, 0, 1, h.hour), 'ha'), hours: toHours(h.minutes) }))}
            xKey="hour"
            series={[{ key: 'hours', color: '#3b82f6' }]}
          />
        </div>
      </Card>
      <Card>
        <CardHeader title="Time by Category" />
        <div className="px-5 pb-5">
          <DonutChart data={slices(data.byCategory)} centerValue={fmtMinutes(data.totalMinutes)} centerLabel="Total" size={140} formatValue={fmtMinutes} />
        </div>
      </Card>
      <Card className="lg:col-span-3">
        <CardHeader title="By Day of Week" />
        <div className="px-3 pb-4">
          <BarChart data={data.weekdays.map((d) => ({ day: d.day, hours: toHours(d.minutes) }))} xKey="day" series={[{ key: 'hours', color: '#8b5cf6' }]} />
        </div>
      </Card>
    </div>
  );
}

export function AnalyticsPage() {
  const [searchParams] = useSearchParams();
  const [section, setSection] = useState<(typeof SECTIONS)[number]>(() => {
    const s = searchParams.get('section');
    return SECTIONS.find((x) => x === s) ?? 'overview';
  });
  const incomingFrom=searchParams.get('from')??'',incomingTo=searchParams.get('to')??'';
  const hasIncomingRange=isValidDate(incomingFrom)&&isValidDate(incomingTo)&&incomingFrom<=incomingTo;
  const [days, setDays] = useState(hasIncomingRange?'custom':'30');
  const today = todayStr();
  const [customFrom, setCustomFrom] = useState(() => hasIncomingRange?incomingFrom:format(addDays(parseISO(today), -29), 'yyyy-MM-dd'));
  const [customTo, setCustomTo] = useState(hasIncomingRange?incomingTo:today);
  const [exporting, setExporting] = useState(false);
  const range = useMemo(() => {
    if (days === 'custom') {
      const from = customFrom <= customTo ? customFrom : customTo;
      const to = customFrom <= customTo ? customTo : customFrom;
      return { from, to };
    }
    return { from: format(addDays(parseISO(today), -(Number(days) - 1)), 'yyyy-MM-dd'), to: today };
  }, [days, customFrom, customTo, today]);

  const exportCsv = async () => {
    setExporting(true);
    try {
      const text = await api.get<string>('/analytics/export.csv', range);
      const blob = new Blob([text], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `analytics-${range.from}_${range.to}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Analytics"
        subtitle="Get insights into your applications, interviews, study progress, and productivity."
        actions={
          <>
            <div className="hidden h-10 items-center gap-2 rounded-xl border bg-card px-3 text-sm font-medium lg:flex">
              <CalendarDays className="size-4 text-primary" /> {fmtDate(range.from)} - {fmtDate(range.to)}
            </div>
            <div className="w-40">
              <Select aria-label="Date range" options={RANGES} value={days} onChange={(e) => setDays(e.target.value)} />
            </div>
            {days === 'custom' && (
              <>
                <div className="w-36">
                  <Input type="date" value={customFrom} onChange={(e) => setCustomFrom(e.target.value)} aria-label="From date" />
                </div>
                <div className="w-36">
                  <Input type="date" value={customTo} onChange={(e) => setCustomTo(e.target.value)} aria-label="To date" />
                </div>
              </>
            )}
            <Button variant="outline" size="sm" onClick={exportCsv} disabled={exporting}>
              <Download /> CSV
            </Button>
          </>
        }
      />
      <PillTabs className="mb-5" value={section} onChange={setSection} items={SECTIONS.map((s) => ({ value: s, label: labelOf(s) }))} />
      {section === 'overview' && <OverviewSection range={range} />}
      {section === 'applications' && <ApplicationsSection range={range} />}
      {section === 'interviews' && <InterviewsSection range={range} />}
      {section === 'study' && <StudySection range={range} />}
      {section === 'activity' && <ActivitySection range={range} />}
      {section === 'targets' && <TargetsSection range={range} />}
      {section === 'time' && <TimeSection range={range} />}
    </>
  );
}
