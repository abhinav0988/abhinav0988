import { Stack as RouterStack, useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { addDays, fmtDate, fmtMinutes, isoDate, parseIsoDate } from '@/core/format';
import { useReport, useScheduleClock } from '@/features/schedule/api';
import { kindMeta } from '@/features/schedule/components';
import { space } from '@/theme/tokens';
import { GroupedBarChart } from '@/ui/charts';
import { Card, IconButton, ProgressBar, Row, Segmented, Stack, StatCard, Text } from '@/ui/primitives';
import { Screen } from '@/ui/Screen';
import { EmptyState, ErrorState, LoadingState } from '@/ui/states';

const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function ReportScreen() {
  const router = useRouter();
  const { today } = useScheduleClock();
  const [period, setPeriod] = useState<'week' | 'month'>('week');
  const [anchor, setAnchor] = useState(today);
  const q = useReport(period, anchor);
  const move = (dir: 1 | -1) => {
    if (period === 'week') setAnchor(addDays(anchor, 7 * dir));
    else {
      const d = parseIsoDate(anchor);
      setAnchor(isoDate(new Date(d.getFullYear(), d.getMonth() + dir, 1)));
    }
  };
  const data = q.data;
  const dayLabel = (date: string) => (period === 'week' ? DOW[parseIsoDate(date).getDay()] : String(parseIsoDate(date).getDate()));

  return (
    <Screen testID="report-screen" onRefresh={() => q.refetch()}>
      <RouterStack.Screen options={{ title: 'Reports' }} />
      <Segmented
        value={period}
        onChange={(p) => {
          setPeriod(p);
          setAnchor(today);
        }}
        options={[
          { value: 'week', label: 'Weekly' },
          { value: 'month', label: 'Monthly' },
        ]}
      />
      <Row style={{ justifyContent: 'space-between' }}>
        <IconButton icon="chevron-back" label="Previous period" onPress={() => move(-1)} />
        <Text weight="600">{data ? `${fmtDate(data.from)} – ${fmtDate(data.to)}` : '…'}</Text>
        <IconButton icon="chevron-forward" label="Next period" onPress={() => move(1)} />
      </Row>
      {q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : !data ? (
        <LoadingState />
      ) : !data.scheduled && !data.assessments ? (
        <EmptyState icon="bar-chart-outline" title="No scheduled work in this period" body="Reports are built from your tasks and assessments; nothing was scheduled here." />
      ) : (
        <>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            <StatCard label="Completion (to date)" value={data.completionRate == null ? '—' : `${data.completionRate}%`} hint={`${data.completed}/${data.scheduled} tasks`} />
            <StatCard label="Missed" value={data.missed} hint={`${data.skipped} skipped`} />
            <StatCard label="Study hours" value={fmtMinutes(data.completedStudyMin)} hint={`of ${fmtMinutes(data.plannedStudyMin)} planned`} />
            <StatCard label="DSA tasks" value={`${data.dsaCompleted}/${data.dsaScheduled}`} hint="completed / scheduled" />
            <StatCard label="English practice" value={fmtMinutes(data.englishMin)} hint={`${data.mocksCompleted} mocks done`} />
            <StatCard
              label="Study consistency"
              value={data.studyConsistency ? `${data.studyConsistency.pct}%` : '—'}
              hint={data.studyConsistency ? `${data.studyConsistency.activeDays}/${data.studyConsistency.elapsedDays} days with study` : 'Period not started'}
            />
          </View>
          <Card>
            <Text variant="title">Scheduled vs completed</Text>
            <Text variant="caption" tone="muted">
              Tasks per day
            </Text>
            <View style={{ marginTop: space.md }}>
              <GroupedBarChart
                title="Tasks per day"
                rows={data.daily.map((d) => ({ label: dayLabel(d.date), scheduled: d.scheduled, completed: d.completed, missed: d.missed }))}
                series={[
                  { key: 'scheduled', label: 'Scheduled', color: '#94A3B8' },
                  { key: 'completed', label: 'Completed', color: '#10B981' },
                  { key: 'missed', label: 'Missed', color: '#EF4444' },
                ]}
              />
            </View>
          </Card>
          <Card>
            <Text variant="title">Study minutes</Text>
            <Text variant="caption" tone="muted">
              Planned vs completed per day
            </Text>
            <View style={{ marginTop: space.md }}>
              <GroupedBarChart
                title="Study minutes per day"
                rows={data.daily.map((d) => ({ label: dayLabel(d.date), planned: d.plannedStudyMin, completed: d.completedStudyMin }))}
                series={[
                  { key: 'planned', label: 'Planned', color: '#C7D2FE' },
                  { key: 'completed', label: 'Completed', color: '#6366F1' },
                ]}
              />
            </View>
          </Card>
          <Card>
            <Text variant="title">By category</Text>
            <Stack gap={space.sm} style={{ marginTop: space.sm }}>
              {Object.entries(data.byKind).map(([k, v]) => {
                const p = v.scheduled ? Math.round((v.completed / v.scheduled) * 100) : 0;
                return (
                  <View key={k} style={{ gap: 4 }}>
                    <Row style={{ justifyContent: 'space-between' }}>
                      <Text variant="small">{kindMeta(k).label}</Text>
                      <Text variant="caption" tone="muted">
                        {v.completed}/{v.scheduled}
                        {v.missed ? ` · ${v.missed} missed` : ''}
                      </Text>
                    </Row>
                    <ProgressBar value={p} color={kindMeta(k).color} height={6} label={`${kindMeta(k).label} completion`} />
                  </View>
                );
              })}
            </Stack>
          </Card>
          <Card>
            <Text variant="title">Needs attention</Text>
            <Stack gap={space.sm} style={{ marginTop: space.sm }}>
              {data.attention.length ? (
                data.attention.map((a) => (
                  <Text key={a.kind} variant="small">
                    <Text variant="small" weight="700">
                      {kindMeta(a.kind).label}
                    </Text>
                    : {a.completed} of {a.scheduled} done, {a.missed} missed.
                  </Text>
                ))
              ) : (
                <Text variant="small" tone="muted">
                  No category fell below half completion or had repeated misses.
                </Text>
              )}
              <Text variant="small" tone="muted">
                {data.assessments} assessment{data.assessments === 1 ? '' : 's'} recorded
                {data.interviewAvg != null ? ` · interview average ${data.interviewAvg}/100` : ' · interview answers not assessed'} · {data.topicsCovered} study topic
                {data.topicsCovered === 1 ? '' : 's'} with completed work.
              </Text>
            </Stack>
          </Card>
          {data.goals.length ? (
            <Card>
              <Text variant="title">Goal progress</Text>
              <Stack gap={space.md} style={{ marginTop: space.sm }}>
                {data.goals.map((g) => (
                  <View key={g.id} style={{ gap: 4 }}>
                    <Row style={{ justifyContent: 'space-between' }}>
                      <Text variant="small" numberOfLines={1} style={{ flex: 1 }} tone="primary" onPress={() => router.push(`/r/targets/${g.id}`)}>
                        {g.title}
                      </Text>
                      <Text variant="caption" tone="muted">
                        {g.pct}%
                      </Text>
                    </Row>
                    <ProgressBar value={g.pct} height={6} label={`${g.title} progress`} />
                  </View>
                ))}
              </Stack>
            </Card>
          ) : null}
        </>
      )}
    </Screen>
  );
}
