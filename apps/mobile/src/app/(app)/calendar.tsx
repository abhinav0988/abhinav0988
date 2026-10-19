import { IllustratedHeader } from '@/ui/IllustratedHeader';
import { CALENDAR_FILTER_TYPES, labelOf, type CalendarItem } from '@progressstack/shared';
import { Stack as RouterStack, useRouter, type Href } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { addDays, fmtDay, fmtTime, parseIsoDate } from '@/core/format';
import { useGet } from '@/core/api/useGet';
import { useScheduleClock } from '@/features/schedule/api';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { Card, Chip, Dot, Fab, IconButton, Row, Stack, Text } from '@/ui/primitives';
import { Screen } from '@/ui/Screen';
import { EmptyState, ErrorState } from '@/ui/states';

/** Same palette as the website calendar. */
const TYPE_COLOR: Record<string, string> = {
  self_care: '#0D9488',
  interview: '#8B5CF6',
  application: '#3B82F6',
  study: '#10B981',
  follow_up: '#EF4444',
  task: '#F59E0B',
  personal: '#F97316',
  deadline: '#E11D48',
};
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const firstOfMonth = (d: string) => `${d.slice(0, 7)}-01`;
const shiftMonth = (first: string, n: number) => {
  const d = parseIsoDate(first);
  const m = new Date(d.getFullYear(), d.getMonth() + n, 1);
  return `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, '0')}-01`;
};

function hrefFor(it: CalendarItem): Href | null {
  switch (it.source) {
    case 'self-care':
      return `/self-care/detail?id=${encodeURIComponent(it.sourceId)}` as Href;
    case 'interview':
      return `/r/interviews/${it.sourceId}`;
    case 'application':
      return `/r/applications/${it.sourceId}`;
    case 'task':
      return `/schedule/task/${it.sourceId}`;
    case 'study':
      return `/r/daily-logs/${it.sourceId}`;
    case 'target':
      return `/r/targets/${it.sourceId}`;
    case 'study_topic':
      return `/r/study-topics/${it.sourceId}`;
    case 'event':
      return `/r/calendar-events/${it.sourceId}`;
    default:
      return null;
  }
}

/** Unified calendar (`GET /calendar`): interviews, applications, follow-ups, tasks, study logs, events and deadlines. */
export default function Calendar() {
  const router = useRouter();
  const { colors } = useTheme();
  const { today, weekStartsOn, timeFormat } = useScheduleClock();
  const [month, setMonth] = useState(() => firstOfMonth(today));
  const [selected, setSelected] = useState(today);
  const [types, setTypes] = useState<string[]>([...CALENDAR_FILTER_TYPES]);

  const grid = useMemo(() => {
    const start = addDays(month, -((parseIsoDate(month).getDay() - weekStartsOn + 7) % 7));
    return Array.from({ length: 42 }, (_, i) => addDays(start, i));
  }, [month, weekStartsOn]);
  const typeParam = types.length === CALENDAR_FILTER_TYPES.length ? undefined : types.join(',') || 'none';
  const q = useGet<{ items: CalendarItem[] }>('/calendar', { from: grid[0], to: grid[41], types: typeParam }, { placeholderData: (p) => p });

  const byDate = useMemo(() => {
    const m = new Map<string, CalendarItem[]>();
    for (const it of q.data?.items ?? []) m.set(it.date, [...(m.get(it.date) ?? []), it]);
    return m;
  }, [q.data]);
  const dayItems = byDate.get(selected) ?? [];
  const toggle = (t: string) => setTypes((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]));
  const d = parseIsoDate(month);

  return (
    <Screen
      testID="calendar-screen"
      onRefresh={() => q.refetch()}
      overlay={<Fab label="Add event" testID="calendar-add" onPress={() => router.push({ pathname: '/r/[resource]/edit', params: { resource: 'calendar-events', prefill: JSON.stringify({ startsAt: parseIsoDate(selected).setHours(9, 0, 0, 0) }) } })} />}
    >
      <IllustratedHeader title="Calendar" category="calendar" />
      <RouterStack.Screen options={{ title: 'Calendar' }} />
      <Row wrap>
        {CALENDAR_FILTER_TYPES.map((t) => (
          <Chip key={t} label={labelOf(t)} selected={types.includes(t)} color={TYPE_COLOR[t]} onPress={() => toggle(t)} testID={`calendar-filter-${t}`} />
        ))}
      </Row>
      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <IconButton icon="chevron-back" label="Previous month" onPress={() => setMonth(shiftMonth(month, -1))} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go to today"
            onPress={() => {
              setMonth(firstOfMonth(today));
              setSelected(today);
            }}
          >
            <Text variant="title">
              {MONTHS[d.getMonth()]} {d.getFullYear()}
            </Text>
          </Pressable>
          <IconButton icon="chevron-forward" label="Next month" onPress={() => setMonth(shiftMonth(month, 1))} />
        </Row>
        <Row gap={0} style={{ marginTop: space.sm }}>
          {Array.from({ length: 7 }, (_, i) => (
            <Text key={i} variant="caption" tone="muted" center style={{ flex: 1 }}>
              {WEEKDAYS[(i + weekStartsOn) % 7]}
            </Text>
          ))}
        </Row>
        {/* Explicit week rows: percentage widths of 100/7 round past the row width on Android and wrap the seventh day. */}
        {Array.from({ length: grid.length / 7 }, (_, w) => (
          <View key={w} style={{ flexDirection: 'row' }}>
            {grid.slice(w * 7, w * 7 + 7).map((day) => {
              const items = byDate.get(day) ?? [];
              const inMonth = day.slice(0, 7) === month.slice(0, 7);
              const isSel = day === selected;
              const isToday = day === today;
              const colorsForDay = [...new Set(items.map((i) => TYPE_COLOR[i.type] ?? colors.textMuted))].slice(0, 3);
              return (
                <Pressable
                  key={day}
                  testID={`calendar-day-${day}`}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSel }}
                  accessibilityLabel={`${fmtDay(day)}, ${items.length} item${items.length === 1 ? '' : 's'}`}
                  onPress={() => setSelected(day)}
                  style={{ flex: 1, aspectRatio: 1, padding: 2 }}
                >
                  <View
                    style={{
                      flex: 1,
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 2,
                      borderRadius: radius.sm,
                      backgroundColor: isSel ? colors.primary : isToday ? colors.primarySoft : 'transparent',
                    }}
                  >
                    <Text variant="small" weight={isToday || isSel ? '700' : '400'} tone={isSel ? 'onPrimary' : inMonth ? 'default' : 'faint'}>
                      {Number(day.slice(8))}
                    </Text>
                    <Row gap={2} style={{ height: 6 }}>
                      {colorsForDay.map((c) => (
                        <Dot key={c} color={isSel ? colors.onPrimary : c} size={5} />
                      ))}
                    </Row>
                  </View>
                </Pressable>
              );
            })}
          </View>
        ))}
      </Card>
      <Text variant="title">{fmtDay(selected)}</Text>
      {q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} compact />
      ) : !dayItems.length ? (
        <EmptyState icon="calendar-clear-outline" title={q.isLoading ? 'Loading…' : 'Nothing on this day'} compact />
      ) : (
        <Stack gap={space.sm}>
          {dayItems.map((it) => {
            const href = hrefFor(it);
            return (
              <Card key={it.id} onPress={href ? () => router.push(href) : undefined} accessibilityLabel={`${it.title}${it.time ? ` at ${fmtTime(it.time, timeFormat)}` : ''}`}>
                <Row style={{ alignItems: 'flex-start' }}>
                  <View style={{ width: 4, alignSelf: 'stretch', borderRadius: 2, backgroundColor: TYPE_COLOR[it.type] ?? colors.textMuted }} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text weight="600" style={it.done ? { textDecorationLine: 'line-through', color: colors.textMuted } : undefined}>
                      {it.title}
                    </Text>
                    {it.subtitle ? (
                      <Text variant="caption" tone="muted" numberOfLines={2}>
                        {it.subtitle}
                      </Text>
                    ) : null}
                  </View>
                  <Stack gap={2} style={{ alignItems: 'flex-end' }}>
                    <Text variant="caption" tone="muted">
                      {it.time ? fmtTime(it.time, timeFormat) : 'All day'}
                    </Text>
                    <Text variant="caption" style={{ color: TYPE_COLOR[it.type] }}>
                      {labelOf(it.type)}
                    </Text>
                  </Stack>
                </Row>
              </Card>
            );
          })}
        </Stack>
      )}
    </Screen>
  );
}
