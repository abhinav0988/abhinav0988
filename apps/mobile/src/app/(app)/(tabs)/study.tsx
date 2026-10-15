import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { useGet } from '@/core/api/useGet';
import { fmtMinutes, pct } from '@/core/format';
import type { DashboardData } from '@/features/dashboard/types';
import { HubList } from '@/features/shell/HubList';
import { TabHeader } from '@/features/shell/TabHeader';
import { categoryColor, space } from '@/theme/tokens';
import { Ring } from '@/ui/charts';
import { Button, Card, ProgressBar, Row, SectionHeader, Stack, Text } from '@/ui/primitives';
import { Screen } from '@/ui/Screen';
import { ErrorState, Skeleton } from '@/ui/states';

export default function Study() {
  const router = useRouter();
  const q = useGet<DashboardData>('/dashboard');
  const d = q.data;
  return (
    <Screen topInset testID="study-screen" onRefresh={() => q.refetch()}>
      <TabHeader title="Study" subtitle="Topics, daily logs, tasks, goals and notes." />
      {q.isError && !d ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : null}
      {d ? (
        <Card>
          <Row gap={space.lg}>
            <Ring percent={pct(d.kpis.studyTodayMin, d.kpis.studyGoalMin)} size={104} label={fmtMinutes(d.kpis.studyTodayMin)} sublabel={`of ${fmtMinutes(d.kpis.studyGoalMin)}`} />
            <Stack gap={space.sm} style={{ flex: 1 }}>
              <Text variant="title">Today&apos;s study</Text>
              <Text variant="small" tone="muted">
                {fmtMinutes(d.kpis.studyMonthMin)} this month
              </Text>
              <Button small icon="add" title="Log study time" onPress={() => router.push({ pathname: '/r/[resource]/edit', params: { resource: 'daily-logs' } })} />
            </Stack>
          </Row>
        </Card>
      ) : !q.isError ? (
        <Skeleton height={130} />
      ) : null}
      {d?.topics.length ? (
        <Card>
          <SectionHeader title="Active topics" action="View all" onAction={() => router.push('/r/study-topics')} />
          <Stack gap={space.md} style={{ marginTop: space.sm }}>
            {d.topics.slice(0, 4).map((t) => {
              const p = t.milestonesTotal ? pct(t.milestonesDone, t.milestonesTotal) : t.estimatedHours ? pct(t.completedMinutes, t.estimatedHours * 60) : 0;
              return (
                <View key={t.id}>
                  <Row style={{ justifyContent: 'space-between' }}>
                    <Text variant="small" weight="600" numberOfLines={1} style={{ flex: 1 }} onPress={() => router.push(`/r/study-topics/${t.id}`)}>
                      {t.name}
                    </Text>
                    <Text variant="caption" tone="muted">
                      {p}%
                    </Text>
                  </Row>
                  <View style={{ marginTop: 6 }}>
                    <ProgressBar value={p} height={6} color={categoryColor(t.category)} label={`${t.name} progress`} />
                  </View>
                </View>
              );
            })}
          </Stack>
        </Card>
      ) : null}
      <HubList
        title="Learning"
        links={[
          { label: 'Study Plan', description: 'Topics, milestones and plan days', icon: 'library-outline', href: '/r/study-topics', testID: 'hub-study-topics' },
          { label: 'Daily Log', description: 'Time spent by category', icon: 'time-outline', href: '/r/daily-logs', testID: 'hub-daily-logs' },
          { label: 'Weekly Productivity', description: 'Study hours and streaks', icon: 'bar-chart-outline', href: '/study/productivity' },
          { label: 'Notes', description: 'Rich notes linked to your work', icon: 'document-outline', href: '/r/notes', testID: 'hub-notes' },
          { label: 'Resources', description: 'Courses, articles and videos', icon: 'bookmarks-outline', href: '/r/resources' },
        ]}
      />
      <HubList
        title="Execution"
        links={[
          { label: 'Tasks', description: 'List of every task', icon: 'checkbox-outline', href: '/r/tasks', testID: 'hub-tasks' },
          { label: 'Task Board', description: 'Pending, completed, skipped', icon: 'albums-outline', href: '/study/board' },
          { label: 'Goals', description: 'Targets and milestones', icon: 'flag-outline', href: '/r/targets', testID: 'hub-targets' },
          { label: 'Weak Points', description: 'Practise, assess and revise', icon: 'fitness-outline', href: '/r/weak-points', testID: 'hub-weak-points' },
        ]}
      />
    </Screen>
  );
}
