import { labelOf, SCHEDULE_KINDS, SCHEDULE_STATES } from '@progressstack/shared';
import { Stack as RouterStack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { addDays, datesBetween, fmtDate, fmtDay, fmtTime } from '@/core/format';
import { useScheduleClock, useScheduleItems } from '@/features/schedule/api';
import { ItemCard, kindMeta } from '@/features/schedule/components';
import { space } from '@/theme/tokens';
import { Chip, Fab, IconButton, Row, Stack, Text } from '@/ui/primitives';
import { Screen } from '@/ui/Screen';
import { EmptyState, ErrorState, LoadingState } from '@/ui/states';

const MAX_SPAN = 92;

export default function Agenda() {
  const router = useRouter();
  const { today } = useScheduleClock();
  const params = useLocalSearchParams<{ from?: string; to?: string; state?: string; kind?: string }>();
  const [from, setFrom] = useState(params.from ?? today);
  const [to, setTo] = useState(params.to ?? addDays(today, 6));
  const [state, setState] = useState(params.state ?? '');
  const [kind, setKind] = useState(params.kind ?? '');
  const span = Math.min(MAX_SPAN, datesBetween(from, to).length);
  const q = useScheduleItems(from, to, { state: state || undefined, kind: kind || undefined });
  const shift = (days: number) => {
    setFrom(addDays(from, days));
    setTo(addDays(to, days));
  };
  const data = q.data;
  const days = datesBetween(from, to);
  const singleKind = kind.includes(',') ? null : kind;

  return (
    <Screen
      testID="agenda-screen"
      onRefresh={() => q.refetch()}
      overlay={<Fab label="Add task" onPress={() => router.push({ pathname: '/r/[resource]/edit', params: { resource: 'tasks', prefill: JSON.stringify({ dueDate: from >= today ? from : today }) } })} />}
    >
      <RouterStack.Screen options={{ title: 'Calendar & agenda' }} />
      <Row style={{ justifyContent: 'space-between' }}>
        <IconButton icon="chevron-back" label="Previous period" onPress={() => shift(-span)} />
        <Text weight="600" center style={{ flex: 1 }}>
          {from === to ? fmtDay(from) : `${fmtDate(from)} – ${fmtDate(to)}`}
        </Text>
        <IconButton icon="chevron-forward" label="Next period" onPress={() => shift(span)} />
      </Row>
      <Row wrap>
        <Chip label="Today" selected={from === today && to === today} onPress={() => (setFrom(today), setTo(today))} />
        <Chip label="Next 7 days" selected={from === today && to === addDays(today, 6)} onPress={() => (setFrom(today), setTo(addDays(today, 6)))} />
        <Chip label="Next 14 days" selected={from === today && to === addDays(today, 13)} onPress={() => (setFrom(today), setTo(addDays(today, 13)))} />
      </Row>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
        <Chip label="All states" selected={!state} onPress={() => setState('')} />
        {SCHEDULE_STATES.map((s) => (
          <Chip key={s} label={labelOf(s)} selected={state === s} onPress={() => setState(state === s ? '' : s)} />
        ))}
        {state.includes(',') ? <Chip label={state.split(',').map(labelOf).join(' + ')} selected onPress={() => setState('')} /> : null}
      </ScrollView>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
        <Chip label="All kinds" selected={!kind} onPress={() => setKind('')} />
        {kind.includes(',') ? <Chip label="Study kinds" selected onPress={() => setKind('')} /> : null}
        {SCHEDULE_KINDS.map((k) => (
          <Chip key={k} label={kindMeta(k).label} color={kindMeta(k).color} selected={singleKind === k} onPress={() => setKind(kind === k ? '' : k)} />
        ))}
      </ScrollView>

      {q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : !data ? (
        <LoadingState />
      ) : !data.items.length && !data.interviews.length && !data.events.length ? (
        <EmptyState icon="calendar-clear-outline" title="Nothing in this range" body={state || kind ? 'Try clearing the filters.' : 'Add a task to start planning.'} />
      ) : (
        days.map((d) => {
          const items = data.items.filter((i) => i.dueDate === d);
          const interviews = data.interviews.filter((i) => i.date === d);
          const events = data.events.filter((e) => e.date === d);
          if (!items.length && !interviews.length && !events.length) return null;
          const info = data.days.find((x) => x.date === d);
          return (
            <Stack key={d} gap={space.sm}>
              <View>
                <Text variant="title" tone={d === data.today ? 'primary' : 'default'}>
                  {fmtDay(d)}
                  {d === data.today ? ' · Today' : ''}
                </Text>
                {info ? (
                  <Text variant="caption" tone="muted">
                    {labelOf(info.template)} routine
                  </Text>
                ) : null}
              </View>
              {interviews.map((i) => (
                <Text key={i.id} variant="small" tone="warning" weight="600" onPress={() => router.push(`/r/interviews/${i.id}`)}>
                  Interview · {fmtTime(i.time)} · {i.company} ({labelOf(i.round)})
                </Text>
              ))}
              {events.map((e) => (
                <Text key={e.id} variant="small" tone="muted" onPress={() => router.push(`/r/calendar-events/${e.id}`)}>
                  {fmtTime(e.time)} · {e.title} ({labelOf(e.type)})
                </Text>
              ))}
              {items.map((i) => (
                <ItemCard key={i.id} item={i} />
              ))}
            </Stack>
          );
        })
      )}
    </Screen>
  );
}
