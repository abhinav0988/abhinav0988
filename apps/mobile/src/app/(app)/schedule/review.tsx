import { labelOf, MOODS, type JournalEntry } from '@progressstack/shared';
import { useQuery } from '@tanstack/react-query';
import { Stack as RouterStack, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { api, describeError } from '@/core/api/client';
import { fmtDay, fmtMinutes } from '@/core/format';
import { enumOptions } from '@/features/resources/form';
import { useApiMutation } from '@/features/resources/hooks';
import { useReview, useScheduleClock } from '@/features/schedule/api';
import { kindMeta } from '@/features/schedule/components';
import type { Review } from '@/features/schedule/types';
import { space } from '@/theme/tokens';
import { notify } from '@/ui/confirm';
import { DateField, SelectField, TextField } from '@/ui/fields';
import { Button, Card, Dot, Row, SectionHeader, Stack, Text } from '@/ui/primitives';
import { Screen } from '@/ui/Screen';
import { ErrorState, LoadingState } from '@/ui/states';

type Draft = { wins: string; challenges: string; learned: string; tomorrow: string; mood: string };
const EMPTY: Draft = { wins: '', challenges: '', learned: '', tomorrow: '', mood: '' };
const lines = (s: string) =>
  s
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 30);

/** Same journal body the website writes, so web and mobile reviews stay identical. */
function summary(r: Review) {
  const list = (title: string, items: Review['completed']) => (items.length ? `${title}:\n${items.map((i) => `- ${i.title}${i.skipReason ? ` (${i.skipReason})` : ''}`).join('\n')}` : '');
  return [`Study time tracked: ${fmtMinutes(r.studyMin)}`, list('Completed', r.completed), list('Missed', r.missed), list('Skipped', r.skipped), list('Still open', r.pending)]
    .filter(Boolean)
    .join('\n\n');
}

function Group({ title, items }: { title: string; items: Review['completed'] }) {
  if (!items.length) return null;
  return (
    <Stack gap={4}>
      <Text variant="caption" weight="700" tone="muted" style={{ textTransform: 'uppercase' }}>
        {title} ({items.length})
      </Text>
      {items.map((i) => (
        <Row key={i.id}>
          <Dot color={kindMeta(i.kind).color} size={8} />
          <Text variant="small" numberOfLines={1} style={{ flex: 1 }}>
            {i.title}
          </Text>
          <Text variant="caption" tone="muted">
            {i.skipReason ?? labelOf(i.state)}
          </Text>
        </Row>
      ))}
    </Stack>
  );
}

/** One journal entry per day; reopening the review edits that entry instead of creating another. */
export default function DailyReview() {
  const router = useRouter();
  const { today } = useScheduleClock();
  const [date, setDate] = useState(today);
  const q = useReview(date);
  const entryId = q.data?.entryId ?? null;
  const existing = useQuery({ queryKey: ['journal', 'item', entryId], enabled: !!entryId, queryFn: () => api.get<JournalEntry>(`/journal/${entryId}`) });
  const [d, setD] = useState<Draft>(EMPTY);
  const [savedId, setSavedId] = useState<string | null>(null);
  const save = useApiMutation(({ id, body }: { id?: string; body: Record<string, unknown> }) => (id ? api.patch<JournalEntry>(`/journal/${id}`, body) : api.post<JournalEntry>('/journal', body)), {
    silent: true,
  });

  useEffect(() => setSavedId(null), [date]);
  useEffect(() => {
    const data = q.data;
    if (!data) return;
    const e = existing.data;
    if (e) {
      const of = (k: string) =>
        e.items
          .filter((i) => i.kind === k)
          .map((i) => i.text)
          .join('\n');
      setD({ wins: e.reflectionSummary ?? '', challenges: of('challenge'), learned: of('learned'), tomorrow: of('next_step'), mood: e.mood ?? '' });
    } else if (!data.entryId) {
      setD({ ...EMPTY, tomorrow: data.tomorrowPriorities.map((t) => t.title).join('\n') });
    }
  }, [q.data, existing.data]);

  const set = (k: keyof Draft) => (v: string) => setD((p) => ({ ...p, [k]: v }));
  const data = q.data;

  const submit = async () => {
    if (!data) return;
    const items = [
      ...lines(d.learned).map((text) => ({ kind: 'learned', text })),
      ...lines(d.challenges).map((text) => ({ kind: 'challenge', text })),
      ...lines(d.tomorrow).map((text) => ({ kind: 'next_step', text })),
    ];
    try {
      const saved = await save.mutateAsync({
        id: data.entryId ?? savedId ?? undefined,
        body: { entryDate: data.date, title: data.title, category: 'learning', body: summary(data), reflectionSummary: d.wins.trim() || null, mood: d.mood || null, items },
      });
      setSavedId(saved.id);
      notify('Review saved', 'Saved to your Daily Journal.');
    } catch (e) {
      notify('Could not save review', describeError(e));
    }
  };

  return (
    <Screen testID="review-screen" onRefresh={() => q.refetch()}>
      <RouterStack.Screen options={{ title: 'Daily review' }} />
      <DateField label="Review date" required value={date} onChange={(v) => v && v <= today && setDate(v)} hint="Today or an earlier day" />
      {q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : !data || (data.entryId && existing.isLoading) ? (
        <LoadingState />
      ) : (
        <>
          <Card>
            <Text variant="title">The day in tasks</Text>
            <Text variant="caption" tone="muted">
              {fmtDay(data.date)}
            </Text>
            <Stack style={{ marginTop: space.md }}>
              <Text variant="small">
                Study time tracked: <Text weight="700">{fmtMinutes(data.studyMin)}</Text>
              </Text>
              <Group title="Completed" items={data.completed} />
              <Group title="Missed" items={data.missed} />
              <Group title="Skipped" items={data.skipped} />
              <Group title="Still open" items={data.pending} />
            </Stack>
          </Card>
          <Card>
            <SectionHeader title="Daily review" action={data.entryId ? 'Open in journal' : undefined} onAction={() => data.entryId && router.push(`/r/journal/${data.entryId}`)} />
            <Text variant="caption" tone="muted">
              {data.entryId ? 'Editing the journal entry saved for this day.' : 'Saved to your Daily Journal as one entry per day.'}
            </Text>
            <Stack style={{ marginTop: space.md }}>
              <TextField label="What went well" multiline value={d.wins} onChangeText={set('wins')} maxLength={2000} />
              <TextField label="What I learned" hint="One per line" multiline value={d.learned} onChangeText={set('learned')} />
              <TextField label="What blocked me" hint="One per line" multiline value={d.challenges} onChangeText={set('challenges')} />
              <TextField label="Top priorities for tomorrow" hint="One per line" multiline value={d.tomorrow} onChangeText={set('tomorrow')} />
              <SelectField label="Mood" value={d.mood} options={enumOptions(MOODS)} onChange={set('mood')} />
              <View>
                <Button testID="review-save" title={data.entryId ? 'Update review' : 'Save review'} loading={save.isPending} onPress={submit} />
              </View>
            </Stack>
          </Card>
        </>
      )}
    </Screen>
  );
}
