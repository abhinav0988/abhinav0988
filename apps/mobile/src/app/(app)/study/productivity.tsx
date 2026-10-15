import { Stack as RouterStack, useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { useGet } from '@/core/api/useGet';
import { fmtDate, fmtMinutes } from '@/core/format';
import { space } from '@/theme/tokens';
import { BarChart, HBarList, Ring } from '@/ui/charts';
import { Card, Chip, Row, SectionHeader, Stack, StatCard, Text } from '@/ui/primitives';
import { Screen } from '@/ui/Screen';
import { ErrorState, LoadingState } from '@/ui/states';

type StudyStats = {
  daily: { date: string; minutes: number }[];
  byTopic: { name: string; minutes: number }[];
  totals: { topics: number; completed: number; inProgress: number; plannedHours: number; completedMinutes: number };
  week: { date: string; day: string; minutes: number }[];
  weekMinutes: number;
  monthMinutes: number;
  todayMinutes: number;
  goalMin: number;
  goalPct: number | null;
  streak: number;
  upcomingTasks: { id: string; title: string; dueDate: string | null }[];
};

const PERIODS = [7, 30, 90];

/** Study productivity from `GET /study-topics/stats` (the website's Study Plan overview). */
export default function StudyProductivity() {
  const router = useRouter();
  const [days, setDays] = useState(30);
  const q = useGet<StudyStats>('/study-topics/stats', { days }, { placeholderData: (p) => p });
  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  if (!q.data) return <LoadingState />;
  const s = q.data;
  const goalPct = s.goalPct ?? 0;

  return (
    <Screen testID="study-productivity" onRefresh={() => q.refetch()}>
      <RouterStack.Screen options={{ title: 'Weekly productivity' }} />
      <Card>
        <Row gap={space.lg}>
          <Ring percent={goalPct} size={110} stroke={10} sublabel="of daily goal" />
          <Stack gap={4} style={{ flex: 1 }}>
            <Text variant="title">Today</Text>
            <Text variant="small">
              {fmtMinutes(s.todayMinutes)} of {s.goalMin ? fmtMinutes(s.goalMin) : 'no goal set'}
            </Text>
            <Text variant="small" tone="muted">
              Streak {s.streak} {s.streak === 1 ? 'day' : 'days'}
            </Text>
            {!s.goalMin ? (
              <Text variant="caption" tone="primary" onPress={() => router.push('/settings/preferences')}>
                Set a daily study goal
              </Text>
            ) : null}
          </Stack>
        </Row>
      </Card>
      <Row wrap gap={space.sm}>
        {(
          [
            ['This week', fmtMinutes(s.weekMinutes), 'calendar-outline'],
            ['This month', fmtMinutes(s.monthMinutes), 'stats-chart-outline'],
            ['Topics done', `${s.totals.completed ?? 0}/${s.totals.topics ?? 0}`, 'checkmark-done-outline'],
            ['In progress', s.totals.inProgress ?? 0, 'play-circle-outline'],
          ] as const
        ).map(([label, value, icon]) => (
          <StatCard key={label} label={label} value={value} icon={icon} />
        ))}
      </Row>
      <Card>
        <Text variant="title">This week</Text>
        <View style={{ marginTop: space.md }}>
          <BarChart title="Study minutes this week" data={s.week.map((d) => ({ label: d.day, value: d.minutes }))} format={(v) => `${Math.round(v)}m`} />
        </View>
      </Card>
      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <Text variant="title">Daily hours</Text>
          <Row gap={4}>
            {PERIODS.map((p) => (
              <Chip key={p} label={`${p}d`} selected={days === p} onPress={() => setDays(p)} />
            ))}
          </Row>
        </Row>
        <View style={{ marginTop: space.md }}>
          {s.daily.length ? (
            <BarChart title={`Study hours, last ${days} days`} data={s.daily.slice(-31).map((d) => ({ label: d.date.slice(8), value: Math.round((d.minutes / 60) * 10) / 10 }))} format={() => ''} />
          ) : (
            <Text variant="small" tone="muted">
              No study logged in this period.
            </Text>
          )}
        </View>
      </Card>
      <Card>
        <Text variant="title">Time by topic</Text>
        <Text variant="caption" tone="muted">
          Last {days} days · {fmtMinutes(s.totals.completedMinutes)} logged against topics overall · {s.totals.plannedHours} planned hours
        </Text>
        <View style={{ marginTop: space.md }}>
          {s.byTopic.length ? (
            <HBarList items={s.byTopic.slice(0, 10).map((t) => ({ key: t.name, label: t.name, value: t.minutes, right: fmtMinutes(t.minutes) }))} />
          ) : (
            <Text variant="small" tone="muted">
              No topic time yet.
            </Text>
          )}
        </View>
      </Card>
      <Card>
        <SectionHeader title="Upcoming study tasks" action="Schedule" onAction={() => router.push('/schedule')} />
        {s.upcomingTasks.length ? (
          s.upcomingTasks.map((t) => (
            <Row key={t.id} style={{ minHeight: 40 }}>
              <Text variant="small" style={{ flex: 1 }} numberOfLines={1} onPress={() => router.push(t.dueDate ? `/schedule/task/${t.id}` : `/r/tasks/${t.id}`)}>
                {t.title}
              </Text>
              <Text variant="caption" tone="muted">
                {t.dueDate ? fmtDate(t.dueDate) : 'No date'}
              </Text>
            </Row>
          ))
        ) : (
          <Text variant="small" tone="muted">
            No pending study tasks.
          </Text>
        )}
      </Card>
    </Screen>
  );
}
