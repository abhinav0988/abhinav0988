import { LOG_CATEGORIES } from '@progressstack/shared';
import { View } from 'react-native';
import { useGet } from '@/core/api/useGet';
import { datesBetween, fmtMinutes, labelOf } from '@/core/format';
import { TIME_CATEGORIES } from '@/features/dashboard/types';
import { useTheme } from '@/theme/ThemeProvider';
import { categoryColor, space } from '@/theme/tokens';
import { BarChart, GroupedBarChart, HBarList, ShareBar } from '@/ui/charts';
import { Badge, Card, Icon, Row, Stack, StatCard, Text } from '@/ui/primitives';
import { EmptyState, ErrorState, LoadingState } from '@/ui/states';
import { toneOf } from '@/features/resources/tones';

export type Range = { from: string; to: string };
export const SECTIONS = ['overview', 'applications', 'interviews', 'study', 'activity', 'targets', 'time'] as const;
export type Section = (typeof SECTIONS)[number];

type Kpi = { value: number; previous: number; change: number };
type Funnel = { stage: string; label: string; count: number }[];
type Group = { name: string; label: string; total: number; responded: number; rate: number };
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
  funnel: Funnel;
  study: StudyData;
  topCompanies: { name: string; applications: number; interviews: number; offers: number; latestStatus: string | null }[];
  insights: { kind: 'highlight' | 'recommendation'; text: string }[];
};
type ApplicationsData = { total: number; statusCounts: Record<string, number>; timeline: Record<string, number | string>[]; bySource: Group[]; byWorkMode: Group[]; funnel: Funnel };
type InterviewsData = { total: number; byRound: Record<string, number>; byStatus: Record<string, number>; byMode: Record<string, number>; weekly: { week: string; count: number }[]; successRate: number };
type ActivityData = { daily: Record<string, number | string>[]; activeDays: number; totalMinutes: number; avgMinutesPerActiveDay: number };
type TargetsData = { total: number; byStatus: Record<string, number>; byCategory: { category: string; count: number; progress: number }[]; monthly: { month: string; progress: number }[] };
type TimeData = { hours: { hour: number; minutes: number }[]; weekdays: { day: string; minutes: number }[]; byCategory: Record<string, number>; totalMinutes: number };

const SERIES = ['#3B82F6', '#8B5CF6', '#10B981', '#F59E0B', '#EF4444', '#14B8A6', '#EC4899', '#6366F1', '#94A3B8'];
const seriesColor = (i: number) => SERIES[i % SERIES.length];
const toHours = (m: number) => Math.round((m / 60) * 10) / 10;
const short = (d: string) => {
  const [, m, day] = d.split('-');
  return `${Number(day)}/${Number(m)}`;
};
const parts = (rec: Record<string, number>) =>
  Object.entries(rec)
    .filter(([, v]) => v > 0)
    .map(([k, v], i) => ({ label: labelOf(k), value: v, color: seriesColor(i) }));

function useSection<T>(section: Section, range: Range) {
  return useGet<T>(`/analytics/${section}`, range, { placeholderData: (prev) => prev });
}

function Panel({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <Card>
      <Text variant="title">{title}</Text>
      {subtitle ? (
        <Text variant="caption" tone="muted">
          {subtitle}
        </Text>
      ) : null}
      <View style={{ marginTop: space.md }}>{children}</View>
    </Card>
  );
}

function None({ text = 'No data in this period.' }: { text?: string }) {
  return (
    <Text variant="small" tone="muted" center style={{ paddingVertical: space.lg }}>
      {text}
    </Text>
  );
}

function Grid({ children }: { children: React.ReactNode[] }) {
  return (
    <Row wrap gap={space.sm}>
      {children}
    </Row>
  );
}

const changeText = (change: number) => (change ? `${change > 0 ? '▲' : '▼'} ${Math.abs(change)}% vs previous` : 'No change');

function FunnelBars({ funnel }: { funnel: Funnel }) {
  const top = funnel[0]?.count ?? 0;
  if (!top) return <None />;
  return <HBarList max={top} items={funnel.map((s, i) => ({ key: s.stage, label: s.label, value: s.count, color: seriesColor(i), right: `${s.count} · ${Math.round((s.count / top) * 100)}%` }))} />;
}

/** Applications per day (latest 31 days with activity); the status split is in the status panel. */
function Timeline({ data }: { data: Record<string, number | string>[] }) {
  if (!data.length) return <None />;
  const totals = data.map((d) => ({ label: short(String(d.date)), value: Object.entries(d).reduce((s, [k, v]) => (k === 'date' ? s : s + Number(v)), 0) }));
  return <BarChart title="Applications per day" data={totals.slice(-31)} />;
}

function Overview({ range }: { range: Range }) {
  const q = useSection<Overview>('overview', range);
  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  if (!q.data) return <LoadingState />;
  const d = q.data;
  const k = (key: string) => d.kpis[key] ?? { value: 0, previous: 0, change: 0 };
  return (
    <>
      <Grid>
        {[
          <StatCard key="a" label="Companies applied" value={k('companiesApplied').value} hint={changeText(k('companiesApplied').change)} icon="business-outline" />,
          <StatCard key="i" label="Interviews" value={k('interviews').value} hint={changeText(k('interviews').change)} icon="people-outline" />,
          <StatCard key="o" label="Offers" value={k('offers').value} hint={changeText(k('offers').change)} icon="trophy-outline" />,
          <StatCard key="r" label="Rejections" value={k('rejections').value} hint={changeText(k('rejections').change)} icon="close-circle-outline" />,
          <StatCard key="s" label="Study hours" value={fmtMinutes(k('studyMinutes').value)} hint={changeText(k('studyMinutes').change)} icon="time-outline" />,
          <StatCard key="g" label="Goal completion" value={`${k('goalCompletion').value}%`} hint={changeText(k('goalCompletion').change)} icon="flag-outline" />,
        ]}
      </Grid>
      <Panel title="Application status" subtitle={`${Object.values(d.statusCounts).reduce((s, n) => s + n, 0)} applications`}>
        {parts(d.statusCounts).length ? <ShareBar parts={parts(d.statusCounts)} /> : <None />}
      </Panel>
      <Panel title="Applications timeline">
        <Timeline data={d.timeline} />
      </Panel>
      <Panel title="Interview funnel">
        <FunnelBars funnel={d.funnel} />
      </Panel>
      <Panel title="Weekly study hours" subtitle={fmtMinutes(d.study.totalMinutes)}>
        {d.study.weekly.length ? <BarChart title="Study hours per week" data={d.study.weekly.map((w) => ({ label: short(w.week), value: toHours(w.minutes), color: '#10B981' }))} /> : <None />}
      </Panel>
      <Panel title="Productivity insights">
        <Stack gap={space.sm}>
          {d.insights.map((i, idx) => (
            <Row key={idx} style={{ alignItems: 'flex-start' }}>
              <Icon name={i.kind === 'highlight' ? 'sparkles-outline' : 'bulb-outline'} size={18} color={i.kind === 'highlight' ? undefined : '#F59E0B'} />
              <Text variant="small" tone={i.kind === 'recommendation' ? 'muted' : 'default'} style={{ flex: 1 }}>
                {i.text}
              </Text>
            </Row>
          ))}
        </Stack>
      </Panel>
      <Panel title="Top companies">
        {d.topCompanies.length ? (
          <Stack gap={space.sm}>
            {d.topCompanies.map((c) => (
              <Row key={c.name}>
                <View style={{ flex: 1 }}>
                  <Text weight="600" numberOfLines={1}>
                    {c.name}
                  </Text>
                  <Text variant="caption" tone="muted">
                    {c.applications} applied · {c.interviews} interviews · {c.offers} offers
                  </Text>
                </View>
                {c.latestStatus ? <Badge label={labelOf(c.latestStatus)} tone={toneOf(c.latestStatus)} /> : null}
              </Row>
            ))}
          </Stack>
        ) : (
          <None text="No applications in this period." />
        )}
      </Panel>
    </>
  );
}

function GroupList({ rows }: { rows: Group[] }) {
  if (!rows.length) return <None />;
  return (
    <HBarList
      items={[...rows]
        .sort((a, b) => b.total - a.total)
        .map((g, i) => ({ key: g.name, label: g.name === 'unknown' ? 'Not set' : g.label, value: g.total, color: seriesColor(i), right: `${g.total} · ${g.responded} replies · ${g.rate}%` }))}
    />
  );
}

function Applications({ range }: { range: Range }) {
  const q = useSection<ApplicationsData>('applications', range);
  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  if (!q.data) return <LoadingState />;
  const d = q.data;
  return (
    <>
      <Panel title="Status breakdown" subtitle={`${d.total} applications`}>
        {parts(d.statusCounts).length ? <ShareBar parts={parts(d.statusCounts)} /> : <None />}
      </Panel>
      <Panel title="Applications over time">
        <Timeline data={d.timeline} />
      </Panel>
      <Panel title="Funnel">
        <FunnelBars funnel={d.funnel} />
      </Panel>
      <Panel title="By source" subtitle="Applied · responses · response rate">
        <GroupList rows={d.bySource} />
      </Panel>
      <Panel title="By work mode">
        <GroupList rows={d.byWorkMode} />
      </Panel>
    </>
  );
}

function Interviews({ range }: { range: Range }) {
  const q = useSection<InterviewsData>('interviews', range);
  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  if (!q.data) return <LoadingState />;
  const d = q.data;
  return (
    <>
      <Grid>
        {[
          <StatCard key="t" label="Interviews" value={d.total} icon="people-outline" />,
          <StatCard key="s" label="Success rate" value={`${d.successRate}%`} hint="Selected vs decided" icon="trophy-outline" />,
          <StatCard key="on" label="Online" value={d.byMode.online ?? 0} icon="videocam-outline" />,
          <StatCard key="off" label="Onsite" value={d.byMode.onsite ?? 0} icon="business-outline" />,
        ]}
      </Grid>
      <Panel title="By round">{parts(d.byRound).length ? <ShareBar parts={parts(d.byRound)} /> : <None />}</Panel>
      <Panel title="By outcome">{parts(d.byStatus).length ? <ShareBar parts={parts(d.byStatus)} /> : <None />}</Panel>
      <Panel title="Interviews per week">
        {d.weekly.length ? <BarChart title="Interviews per week" data={d.weekly.map((w) => ({ label: short(w.week), value: w.count, color: '#8B5CF6' }))} /> : <None />}
      </Panel>
    </>
  );
}

function Study({ range }: { range: Range }) {
  const q = useSection<StudyData>('study', range);
  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  if (!q.data) return <LoadingState />;
  const d = q.data;
  return (
    <>
      <Grid>
        {[
          <StatCard key="h" label="Hours studied" value={fmtMinutes(d.totalMinutes)} icon="time-outline" />,
          <StatCard key="p" label="Planned hours" value={`${d.plannedHours} h`} icon="calendar-outline" />,
          <StatCard key="c" label="Completed topic hours" value={`${d.statusHours.completed ?? 0} h`} icon="checkmark-done-outline" />,
          <StatCard key="o" label="Overdue topic hours" value={`${d.statusHours.overdue ?? 0} h`} icon="alert-circle-outline" />,
        ]}
      </Grid>
      <Panel title="Daily study hours">
        {d.daily.length ? <BarChart title="Daily study hours" data={d.daily.slice(-31).map((x) => ({ label: short(x.date), value: toHours(x.minutes) }))} /> : <None />}
      </Panel>
      <Panel title="Hours by topic status" subtitle={`${d.plannedHours} planned hours`}>
        {parts(d.statusHours).length ? <ShareBar parts={parts(d.statusHours)} /> : <None />}
      </Panel>
      <Panel title="Time by topic">
        {d.byTopic.length ? <HBarList items={d.byTopic.map((t) => ({ key: t.name, label: t.name, value: t.minutes, color: categoryColor(t.category), right: fmtMinutes(t.minutes) }))} /> : <None text="No study logs in this period." />}
      </Panel>
    </>
  );
}

function Heatmap({ daily, range }: { daily: Record<string, number | string>[]; range: Range }) {
  const { colors } = useTheme();
  const totals = new Map(daily.map((d) => [String(d.date), LOG_CATEGORIES.reduce((s, c) => s + Number(d[c] ?? 0), 0)]));
  const max = Math.max(60, ...totals.values());
  const shades = [colors.muted, '#A7F3D0', '#6EE7B7', '#10B981', '#047857'];
  const days = datesBetween(range.from, range.to);
  const active = days.filter((d) => (totals.get(d) ?? 0) > 0).length;
  return (
    <View accessible accessibilityLabel={`Consistency: ${active} of ${days.length} days with logged time`}>
      <Row wrap gap={3}>
        {days.map((d) => {
          const m = totals.get(d) ?? 0;
          return <View key={d} style={{ width: 14, height: 14, borderRadius: 3, backgroundColor: shades[m === 0 ? 0 : Math.min(4, Math.ceil((m / max) * 4))] }} />;
        })}
      </Row>
    </View>
  );
}

function Activity({ range }: { range: Range }) {
  const q = useSection<ActivityData>('activity', range);
  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  if (!q.data) return <LoadingState />;
  const d = q.data;
  return (
    <>
      <Grid>
        {[
          <StatCard key="t" label="Total logged" value={fmtMinutes(d.totalMinutes)} icon="time-outline" />,
          <StatCard key="a" label="Active days" value={d.activeDays} icon="calendar-outline" />,
          <StatCard key="v" label="Avg per active day" value={fmtMinutes(d.avgMinutesPerActiveDay)} icon="sparkles-outline" />,
        ]}
      </Grid>
      <Panel title="Consistency" subtitle="Each square is a day">
        <Heatmap daily={d.daily} range={range} />
      </Panel>
      <Panel title="Daily hours by category">
        {d.daily.length ? (
          <GroupedBarChart
            title="Daily hours by category"
            rows={d.daily.slice(-14).map((x) => ({ label: short(String(x.date)), ...Object.fromEntries(TIME_CATEGORIES.map((c) => [c.key, toHours(Number(x[c.key] ?? 0))])) }) as { label: string } & Record<string, number>)}
            series={TIME_CATEGORIES.map((c) => ({ key: c.key, label: c.label, color: c.color }))}
          />
        ) : (
          <None />
        )}
        {d.daily.length > 14 ? (
          <Text variant="caption" tone="faint">
            Showing the latest 14 active days.
          </Text>
        ) : null}
      </Panel>
    </>
  );
}

function Targets({ range }: { range: Range }) {
  const q = useSection<TargetsData>('targets', range);
  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  if (!q.data) return <LoadingState />;
  const d = q.data;
  if (!d.total) return <EmptyState icon="flag-outline" title="No targets in this period" body="Targets whose dates overlap the selected range show up here." />;
  return (
    <>
      <Panel title="Targets by status" subtitle={`${d.total} targets`}>
        <ShareBar parts={parts(d.byStatus)} />
      </Panel>
      <Panel title="Average progress by category">
        <HBarList max={100} items={d.byCategory.map((c) => ({ key: c.category, label: labelOf(c.category), value: c.progress, color: categoryColor(c.category), right: `${c.progress}% · ${c.count}` }))} />
      </Panel>
      <Panel title="Monthly progress" subtitle="Average % by deadline month">
        <BarChart title="Monthly progress" format={(v) => `${v}%`} data={d.monthly.map((m) => ({ label: m.month.slice(2).replace('-', '/'), value: m.progress, color: '#6366F1' }))} />
      </Panel>
    </>
  );
}

function Time({ range }: { range: Range }) {
  const q = useSection<TimeData>('time', range);
  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  if (!q.data) return <LoadingState />;
  const d = q.data;
  const hours = d.hours.filter((h) => h.hour >= 6 || h.minutes > 0);
  const byCat = Object.entries(d.byCategory).map(([k, v]) => ({ label: labelOf(k), value: v, color: TIME_CATEGORIES.find((c) => c.key === k)?.color ?? categoryColor(k) }));
  return (
    <>
      <Panel title="Most productive hours" subtitle="Hours logged by start time">
        <BarChart title="Hours by start time" data={hours.map((h) => ({ label: h.hour % 3 ? '' : `${h.hour % 12 || 12}${h.hour < 12 ? 'a' : 'p'}`, value: toHours(h.minutes) }))} format={() => ''} />
      </Panel>
      <Panel title="Time by category" subtitle={`${fmtMinutes(d.totalMinutes)} total`}>
        {byCat.length ? <ShareBar parts={byCat} /> : <None />}
      </Panel>
      <Panel title="By day of week">
        <BarChart title="Hours by weekday" data={d.weekdays.map((w) => ({ label: w.day, value: toHours(w.minutes), color: '#8B5CF6' }))} />
      </Panel>
    </>
  );
}

export function AnalyticsSection({ section, range }: { section: Section; range: Range }) {
  switch (section) {
    case 'overview':
      return <Overview range={range} />;
    case 'applications':
      return <Applications range={range} />;
    case 'interviews':
      return <Interviews range={range} />;
    case 'study':
      return <Study range={range} />;
    case 'activity':
      return <Activity range={range} />;
    case 'targets':
      return <Targets range={range} />;
    case 'time':
      return <Time range={range} />;
  }
}
