import { labelOf, STUDY_KINDS } from '@progressstack/shared';
import { useRouter, type Href } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { queryClient } from '@/core/api/queryClient';
import { addDays, clockOf, fmtDay, fmtMinutes, fmtTime, minutesOf, monthRange, weekRange } from '@/core/format';
import { HubList } from '@/features/shell/HubList';
import { TabHeader } from '@/features/shell/TabHeader';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { Button, Card, Dot, Icon, IconButton, ProgressBar, Row, Segmented, Stack, StatCard, Text } from '@/ui/primitives';
import { Screen } from '@/ui/Screen';
import { Sheet } from '@/ui/Sheet';
import { EmptyState, ErrorState, Skeleton } from '@/ui/states';
import { useMissed, useScheduleClock, useScheduleItems } from './api';
import { ItemCard, kindMeta, plannedMin, StateBadge, TaskActions, timeRange } from './components';
import type { DayInfo, ItemsResponse, ScheduleItem } from './types';

type Preset = 'today' | 'week' | 'month';
const STUDY = STUDY_KINDS.join(',');

type Entry =
  | { type: 'care'; at: number; label: string; id: string }
  | { type: 'task'; at: number; item: ScheduleItem }
  | { type: 'block'; at: number; end: number; label: string; office: boolean }
  | { type: 'interview'; at: number; label: string; id: string };

function timeline(day: DayInfo | undefined, data: ItemsResponse, date: string): Entry[] {
  const out: Entry[] = [];
  if (day?.workStart && day.workEnd) out.push({ type: 'block', at: minutesOf(day.workStart), end: minutesOf(day.workEnd), label: 'Office', office: true });
  for (const b of day?.blocks ?? []) out.push({ type: 'block', at: minutesOf(b.start), end: minutesOf(b.end), label: b.label, office: false });
  for (const i of data.items.filter((x) => x.dueDate === date)) out.push({ type: 'task', at: i.dueTime ? minutesOf(i.dueTime) : 1440, item: i });
  for (const iv of data.interviews.filter((x) => x.date === date)) out.push({ type: 'interview', at: minutesOf(iv.time), label: `${iv.company} – ${labelOf(iv.round)}`, id: iv.id });
  for (const item of data.care ?? []) if (item.date === date) out.push({ type: 'care', at: minutesOf(item.time), label: `${item.title} · ${item.state}`, id: item.sourceId });
  return out.sort((a, b) => a.at - b.at);
}

/** Re-renders once a minute so running timers and the "now" marker stay current without refetching. */
function useMinuteTick() {
  const [, setTick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTick((n) => n + 1), 60_000);
    return () => clearInterval(t);
  }, []);
}

const agendaHref = (from: string, to: string, extra: Record<string, string> = {}): Href => ({ pathname: '/schedule/agenda', params: { from, to, ...extra } });
const newTaskHref = (prefill: Record<string, unknown>): Href => ({ pathname: '/r/[resource]/edit', params: { resource: 'tasks', prefill: JSON.stringify(prefill) } });

function RangeStats({ today, weekStartsOn }: { today: string; weekStartsOn: 0 | 1 }) {
  const router = useRouter();
  const [preset, setPreset] = useState<Preset>('week');
  const range = preset === 'today' ? { from: today, to: today } : preset === 'week' ? weekRange(today, weekStartsOn) : monthRange(today);
  const q = useScheduleItems(range.from, range.to);
  const counts = useMemo(() => {
    const items = (q.data?.items ?? []).filter((i) => i.state !== 'cancelled');
    const study = items.filter((i) => STUDY_KINDS.includes(i.kind) && i.state !== 'skipped');
    return {
      total: items.length,
      completed: items.filter((i) => i.state === 'completed').length,
      inProgress: items.filter((i) => i.state === 'in_progress' || i.state === 'paused').length,
      pending: items.filter((i) => i.state === 'pending').length,
      missed: items.filter((i) => i.state === 'missed').length,
      overdue: items.filter((i) => i.overdue).length,
      plannedStudy: study.reduce((s, i) => s + plannedMin(i), 0),
      doneStudy: study.reduce((s, i) => s + (i.state === 'completed' ? i.liveMin || plannedMin(i) : i.liveMin), 0),
    };
  }, [q.data]);
  const drill = (state: string, kind = '') => router.push(agendaHref(range.from, range.to, { ...(state && { state }), ...(kind && { kind }) }));
  return (
    <Stack gap={space.sm}>
      <Segmented<Preset>
        value={preset}
        onChange={setPreset}
        options={[
          { value: 'today', label: 'Today' },
          { value: 'week', label: 'This week' },
          { value: 'month', label: 'This month' },
        ]}
      />
      {q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : !q.data ? (
        <Skeleton height={180} />
      ) : (
        <View testID="schedule-stats" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          <StatCard icon="list-outline" label="Total tasks" value={counts.total} onPress={() => drill('')} />
          <StatCard icon="checkmark-circle-outline" color="#10B981" label="Completed" value={counts.completed} onPress={() => drill('completed')} />
          <StatCard icon="hourglass-outline" color="#6366F1" label="In progress" value={counts.inProgress} onPress={() => drill('in_progress,paused')} />
          <StatCard icon="time-outline" color="#F59E0B" label="Pending" value={counts.pending} onPress={() => drill('pending')} />
          <StatCard icon="close-circle-outline" color="#EF4444" label="Missed" value={counts.missed} onPress={() => drill('missed')} />
          <StatCard
            icon="alert-circle-outline"
            color="#F97316"
            label="Overdue"
            value={counts.overdue}
            hint={q.data.overdueTotal !== counts.overdue ? `${q.data.overdueTotal} across all dates` : undefined}
            onPress={() => router.push('/schedule/missed')}
          />
          <StatCard icon="book-outline" color="#8B5CF6" label="Study planned" value={fmtMinutes(counts.plannedStudy)} onPress={() => drill('', STUDY)} />
          <StatCard icon="school-outline" color="#14B8A6" label="Study completed" value={fmtMinutes(counts.doneStudy)} onPress={() => drill('completed', STUDY)} />
        </View>
      )}
    </Stack>
  );
}

function Today({ today }: { today: string }) {
  useMinuteTick();
  const router = useRouter();
  const { colors } = useTheme();
  const tomorrow = addDays(today, 1);
  const q = useScheduleItems(today, tomorrow);
  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  if (!q.data) return <Skeleton height={320} />;
  const data = q.data;
  const day = data.days.find((d) => d.date === data.today);
  const entries = timeline(day, data, data.today);
  const todays = data.items.filter((i) => i.dueDate === data.today);
  const running = todays.find((i) => i.state === 'in_progress') ?? data.items.find((i) => i.state === 'in_progress');
  const nextUp = todays.find((i) => i.dueTime && (i.state === 'pending' || i.state === 'paused') && minutesOf(i.dueTime) + plannedMin(i) > data.nowMinutes);
  const study = todays.filter((i) => STUDY_KINDS.includes(i.kind) && i.state !== 'cancelled' && i.state !== 'skipped');
  const studyDone =
    study.filter((i) => i.state === 'completed').reduce((s, i) => s + (i.liveMin || plannedMin(i)), 0) + study.filter((i) => i.state !== 'completed').reduce((s, i) => s + i.liveMin, 0);
  const studyTarget = day?.studyTargetMin ?? 0;
  const tomorrowItems = data.items.filter((i) => i.dueDate === tomorrow && i.state !== 'cancelled' && i.state !== 'skipped');
  const tomorrowDay = data.days.find((d) => d.date === tomorrow);
  const nowIndex = entries.findIndex((e) => e.at > data.nowMinutes);
  const nowLabel = (
    <View accessible accessibilityLabel={`Current time ${fmtTime(clockOf(data.nowMinutes))}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <Dot color={colors.danger} />
      <Text variant="caption" weight="700" tone="danger">
        Now · {fmtTime(clockOf(data.nowMinutes))}
      </Text>
    </View>
  );

  return (
    <Stack>
      <Card testID="schedule-right-now">
        <Text variant="caption" weight="700" tone="muted" style={{ textTransform: 'uppercase' }}>
          Right now
        </Text>
        {running ? (
          <Stack gap={space.sm} style={{ marginTop: space.sm }}>
            <Text weight="600">{running.title}</Text>
            <Text variant="small" tone="muted">
              {fmtMinutes(running.liveMin)} tracked of {fmtMinutes(plannedMin(running))}
            </Text>
            <ProgressBar value={(running.liveMin / plannedMin(running)) * 100} label="Tracked time" />
            <TaskActions item={running} compact />
          </Stack>
        ) : nextUp ? (
          <Stack gap={space.sm} style={{ marginTop: space.sm }}>
            <Text variant="small" tone="muted">
              Next up
            </Text>
            <Text weight="600">{nextUp.title}</Text>
            <Text variant="small" tone="muted">
              {timeRange(nextUp)}
            </Text>
            <TaskActions item={nextUp} compact />
          </Stack>
        ) : (
          <Text variant="small" tone="muted" style={{ marginTop: space.sm }}>
            No task is running and nothing else is timed for today.
          </Text>
        )}
      </Card>

      <Card>
        <Text variant="caption" weight="700" tone="muted" style={{ textTransform: 'uppercase' }}>
          Study time today
        </Text>
        <Text variant="heading" style={{ marginTop: 4 }}>
          {fmtMinutes(studyDone)}{' '}
          <Text variant="small" tone="muted">
            / {fmtMinutes(studyTarget)} target
          </Text>
        </Text>
        <View style={{ marginVertical: space.sm }}>
          <ProgressBar value={studyTarget ? (studyDone / studyTarget) * 100 : 0} label="Study time progress" />
        </View>
        <Text variant="caption" tone="faint">
          Counts tracked time, or the planned length of study tasks you marked complete.
        </Text>
      </Card>

      <Card testID="schedule-timeline">
        <Text variant="title">Today · {fmtDay(data.today)}</Text>
        {day ? (
          <Text variant="caption" tone="muted">
            {labelOf(day.template)} routine · up to {day.maxTasks} tasks · study window {fmtTime(day.studyStart)}–{fmtTime(day.studyEnd)}
          </Text>
        ) : null}
        <Stack gap={space.sm} style={{ marginTop: space.md }}>
          {!entries.length ? (
            <EmptyState icon="calendar-outline" title="Nothing scheduled today" body="Add a task or study session to start planning your day." />
          ) : (
            entries.map((e, idx) => (
              <View key={e.type === 'task' ? e.item.id : `${e.type}-${idx}`} style={{ gap: space.sm }}>
                {idx === nowIndex ? nowLabel : null}
                {e.type === 'task' ? (
                  <ItemCard item={e.item} />
                ) : e.type === 'block' ? (
                  <Row style={{ borderWidth: 1, borderStyle: 'dashed', borderColor: colors.border, borderRadius: radius.md, padding: space.md, backgroundColor: e.office ? colors.muted : 'transparent' }}>
                    <Icon name={e.office ? 'briefcase-outline' : 'cafe-outline'} size={18} />
                    <Text variant="small" weight="600" style={{ flex: 1 }}>
                      {e.label}
                    </Text>
                    <Text variant="caption" tone="muted">
                      {fmtTime(clockOf(e.at))} – {fmtTime(clockOf(e.end))}
                    </Text>
                  </Row>
                ) : e.type === 'care' ? (
                  <Card onPress={() => router.push(`/self-care/detail?id=${encodeURIComponent(e.id)}` as Href)} accessibilityLabel={`Self-Care: ${e.label}`}><Text>Self-Care: {e.label} · {fmtTime(clockOf(e.at))}</Text></Card>
                ) : (
                  <Card style={{ padding: space.md, borderLeftWidth: 4, borderLeftColor: '#F59E0B' }} onPress={() => router.push(`/r/interviews/${e.id}`)} accessibilityLabel={`Interview: ${e.label}`}>
                    <Row>
                      <Icon name="people-outline" color="#F59E0B" />
                      <Text variant="small" weight="600" style={{ flex: 1 }}>
                        Interview: {e.label} · {fmtTime(clockOf(e.at))}
                      </Text>
                    </Row>
                  </Card>
                )}
              </View>
            ))
          )}
          {entries.length && nowIndex === -1 ? nowLabel : null}
        </Stack>
      </Card>

      <Card>
        <Text variant="title">Tomorrow</Text>
        <Text variant="caption" tone="muted">
          {fmtDay(tomorrow)}
          {tomorrowDay ? ` · ${labelOf(tomorrowDay.template)} routine` : ''}
        </Text>
        <Stack gap={space.sm} style={{ marginTop: space.sm }}>
          {!tomorrowItems.length ? (
            <Text variant="small" tone="muted">
              Nothing planned yet.
            </Text>
          ) : (
            tomorrowItems.slice(0, 8).map((i) => (
              <Row key={i.id}>
                <Text variant="caption" tone="muted" style={{ width: 70 }}>
                  {i.dueTime ? fmtTime(i.dueTime) : 'Any time'}
                </Text>
                <Dot color={kindMeta(i.kind).color} size={8} />
                <Text variant="small" numberOfLines={1} style={{ flex: 1 }} onPress={() => router.push(`/schedule/task/${i.id}`)}>
                  {i.title}
                </Text>
                <StateBadge item={i} />
              </Row>
            ))
          )}
          {tomorrowItems.length > 8 ? (
            <Text variant="caption" tone="muted">
              +{tomorrowItems.length - 8} more
            </Text>
          ) : null}
        </Stack>
      </Card>
    </Stack>
  );
}

export function ScheduleHome() {
  const router = useRouter();
  const { today, weekStartsOn } = useScheduleClock();
  const missed = useMissed();
  const [adding, setAdding] = useState(false);
  const missedCount = missed.data?.items.length ?? 0;
  const add = (href: Href) => {
    setAdding(false);
    router.push(href);
  };
  return (
    <Screen topInset testID="schedule-screen" onRefresh={() => queryClient.invalidateQueries({ queryKey: ['schedule'] })}>
      <TabHeader
        title="My Schedule"
        subtitle="Plan around office hours, track what happened, recover missed work."
        actions={<IconButton testID="schedule-add" icon="add-circle-outline" label="Add to schedule" onPress={() => setAdding(true)} />}
      />
      <Today today={today} />
      <RangeStats today={today} weekStartsOn={weekStartsOn} />
      <HubList
        title="Plan and review"
        links={[
          { label: 'Calendar & agenda', description: 'Day, week and agenda views with filters', icon: 'calendar-outline', href: agendaHref(today, addDays(today, 6)), testID: 'schedule-agenda' },
          {
            label: 'Missed & overdue',
            description: missedCount ? `${missedCount} task${missedCount === 1 ? '' : 's'} need recovery` : 'Recovery proposals and weekly report',
            icon: 'alert-circle-outline',
            href: '/schedule/missed',
            testID: 'schedule-missed',
          },
          { label: 'Study plans', description: 'Goal and topic plans day by day', icon: 'map-outline', href: '/schedule/plans' },
          { label: 'Progress', description: 'Weak points, communication and interview readiness', icon: 'pulse-outline', href: '/schedule/insights' },
          { label: 'Reports', description: 'Weekly and monthly execution', icon: 'bar-chart-outline', href: '/schedule/report' },
          { label: 'Daily review', description: 'Reflect and save to your journal', icon: 'journal-outline', href: '/schedule/review' },
        ]}
      />
      <HubList
        title="Routines"
        links={[
          { label: 'Routine templates', description: 'Office hours, study windows, one-off days', icon: 'options-outline', href: '/schedule/routines', testID: 'schedule-routines' },
          { label: 'Recurring schedules', description: 'Daily practice, DSA blocks, workouts', icon: 'repeat-outline', href: '/r/recurrences', testID: 'schedule-recurrences' },
        ]}
      />
      <Sheet visible={adding} onClose={() => setAdding(false)} title="Add to schedule">
        <Button testID="add-task" icon="add" title="Add task" onPress={() => add(newTaskHref({ dueDate: today }))} />
        <Button
          icon="book-outline"
          variant="secondary"
          title="Add study session"
          onPress={() => add(newTaskHref({ category: 'study', dueDate: today, durationMin: 60 }))}
        />
        <Button icon="barbell-outline" variant="secondary" title="Add workout" onPress={() => add(newTaskHref({ category: 'exercise', dueDate: today, durationMin: 45 }))} />
        <Button icon="repeat-outline" variant="ghost" title="Add recurring schedule" onPress={() => add({ pathname: '/r/[resource]/edit', params: { resource: 'recurrences' } })} />
      </Sheet>
    </Screen>
  );
}
