import { Stack as RouterStack, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { describeError } from '@/core/api/client';
import { addDays, fmtDay, fmtTime } from '@/core/format';
import { useApplyRecovery, useMissed, useTaskAction, weekendProposals } from '@/features/schedule/api';
import { ActionSheets, KindLabel, kindMeta, Stat, StateBadge } from '@/features/schedule/components';
import type { Proposal, ScheduleItem } from '@/features/schedule/types';
import { space } from '@/theme/tokens';
import { confirm, notify } from '@/ui/confirm';
import { Badge, Button, Card, Chip, Row, Stack, Text } from '@/ui/primitives';
import { Screen } from '@/ui/Screen';
import { EmptyState, ErrorState, LoadingState } from '@/ui/states';

type Group = 'all' | 'today' | 'yesterday' | 'overdue' | 'repeated' | 'unfinished' | 'revision' | 'interview' | 'communication';
const GROUPS: { value: Group; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'today', label: 'Missed today' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'repeated', label: 'Repeatedly missed' },
  { value: 'unfinished', label: 'Unfinished' },
  { value: 'revision', label: 'Revision' },
  { value: 'interview', label: 'Interview practice' },
  { value: 'communication', label: 'Communication' },
];

function reasonOf(i: ScheduleItem) {
  if (i.state === 'paused' || i.state === 'in_progress') return 'Started but not finished';
  if (i.dueTime) return `Window ${fmtTime(i.dueTime)} passed without a start`;
  return 'Day ended without a start';
}

export default function Missed() {
  const router = useRouter();
  const q = useMissed();
  const apply = useApplyRecovery();
  const action = useTaskAction();
  const [group, setGroup] = useState<Group>('all');
  const [dialog, setDialog] = useState<{ type: 'skip' | 'cancel' | 'reschedule'; item: ScheduleItem; initial?: { date: string; time: string | null } } | null>(null);
  const [weekendBusy, setWeekendBusy] = useState<string | null>(null);

  const groups = useMemo(() => {
    const items = q.data?.items ?? [];
    const today = q.data?.today ?? '';
    const yesterday = today ? addDays(today, -1) : '';
    return {
      all: items,
      today: items.filter((i) => i.state === 'missed' && i.dueDate === today),
      yesterday: items.filter((i) => i.dueDate === yesterday),
      overdue: items.filter((i) => i.overdue),
      repeated: items.filter((i) => (i.missCount ?? 0) >= 2),
      unfinished: items.filter((i) => i.state === 'paused' || i.state === 'in_progress'),
      revision: items.filter((i) => i.kind === 'revision'),
      interview: items.filter((i) => i.kind === 'interview'),
      communication: items.filter((i) => i.kind === 'communication'),
    } satisfies Record<Group, ScheduleItem[]>;
  }, [q.data]);
  const proposals = useMemo(() => new Map((q.data?.proposals ?? []).map((p) => [p.taskId, p])), [q.data]);

  const moveToWeekend = async (item: ScheduleItem) => {
    setWeekendBusy(item.id);
    try {
      const res = await weekendProposals();
      const p = res.proposals.find((x) => x.taskId === item.id);
      if (!p?.date) notify('No weekend slot', p?.reason ?? 'This task cannot be moved automatically. Use Reschedule to pick a date.');
      else setDialog({ type: 'reschedule', item, initial: { date: p.date, time: p.time } });
    } catch (e) {
      notify('Could not load weekend slots', describeError(e));
    } finally {
      setWeekendBusy(null);
    }
  };

  const data = q.data;
  const placeable = (data?.proposals ?? []).filter((p): p is Proposal & { date: string } => Boolean(p.date));
  const rows = groups[group];

  return (
    <Screen testID="missed-screen" onRefresh={() => q.refetch()}>
      <RouterStack.Screen options={{ title: 'Missed & overdue' }} />
      {q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : !data ? (
        <LoadingState />
      ) : (
        <>
          <Text variant="small" tone="muted">
            Tasks from the last 60 days whose time passed without a start, completion or skip. Future tasks are never marked missed.
          </Text>
          {placeable.length ? (
            <Button
              testID="apply-recovery"
              icon="sparkles-outline"
              title={`Apply all proposals (${placeable.length})`}
              loading={apply.isPending}
              onPress={async () => {
                const ok = await confirm(
                  'Apply recovery plan',
                  `Move ${placeable.length} task${placeable.length === 1 ? '' : 's'} to the proposed free slots? Each one keeps its original date and miss count.`,
                  'Apply',
                  false,
                );
                if (ok) apply.mutate(placeable.map((p) => ({ taskId: p.taskId, date: p.date, time: p.time })));
              }}
            />
          ) : null}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
            {GROUPS.map((g) => (
              <Chip key={g.value} label={`${g.label} (${groups[g.value].length})`} selected={group === g.value} onPress={() => setGroup(g.value)} />
            ))}
          </ScrollView>
          {!rows.length ? (
            <EmptyState icon="checkmark-done-outline" title="Nothing here" body="No tasks in this group need recovery." />
          ) : (
            rows.map((i) => {
              const p = proposals.get(i.id);
              return (
                <Card key={i.id} testID={`missed-${i.id}`}>
                  <Stack gap={space.sm}>
                    <Row style={{ alignItems: 'flex-start' }}>
                      <Text weight="600" style={{ flex: 1 }} onPress={() => router.push(`/schedule/task/${i.id}`)}>
                        {i.title}
                      </Text>
                      <StateBadge item={i} />
                    </Row>
                    <KindLabel kind={i.kind} />
                    <Text variant="caption" tone="muted">
                      Original: {fmtDay(i.originalDueDate ?? i.dueDate!)}
                      {i.originalDueDate && i.originalDueDate !== i.dueDate ? ` · Now due: ${fmtDay(i.dueDate!)}` : ''}
                    </Text>
                    <Text variant="caption" tone="muted">
                      Reason: {reasonOf(i)}
                    </Text>
                    <Text variant="caption" tone={(i.missCount ?? 0) >= 2 ? 'danger' : 'muted'}>
                      Previous misses: {i.missCount ?? 0}
                    </Text>
                    {i.targetId ? (
                      <Text variant="caption" tone="primary" onPress={() => router.push(`/r/targets/${i.targetId}`)}>
                        Goal: {i.targetTitle ?? 'Goal'}
                      </Text>
                    ) : null}
                    <Text variant="caption">
                      Proposed: {p?.date ? `${fmtDay(p.date)} at ${fmtTime(p.time)} (${p.reason})` : (p?.reason ?? 'Not movable automatically (personal or started task)')}
                    </Text>
                    <Row wrap gap={6}>
                      <Button small variant="ghost" icon="calendar" title="Reschedule" onPress={() => setDialog({ type: 'reschedule', item: i, initial: p?.date ? { date: p.date, time: p.time } : undefined })} />
                      <Button small icon="checkmark-circle" title="Complete now" disabled={action.isPending} onPress={() => action.mutate({ id: i.id, action: 'complete' })} />
                      <Button small variant="ghost" icon="bed-outline" title="Move to weekend" loading={weekendBusy === i.id} onPress={() => moveToWeekend(i)} />
                      <Button small variant="ghost" icon="play-skip-forward" title="Skip with reason" onPress={() => setDialog({ type: 'skip', item: i })} />
                      <Button small variant="ghost" icon="close-circle-outline" title="Cancel" onPress={() => setDialog({ type: 'cancel', item: i })} />
                    </Row>
                  </Stack>
                </Card>
              );
            })
          )}
          <Card>
            <Text variant="title">Weekly recovery report</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md, marginTop: space.md }}>
              <Stat label="Currently missed" value={data.report.currentlyMissed} tone="danger" />
              <Stat label="Overdue" value={data.report.overdue} />
              <Stat label="Rescheduled (7 days)" value={data.report.rescheduledLast7} />
              <Stat label="Skipped (7 days)" value={data.report.skippedLast7} />
              <Stat label="Missed 2+ times" value={data.report.repeated} tone={data.report.repeated ? 'danger' : undefined} />
            </View>
            {Object.keys(data.report.byKind).length ? (
              <Row wrap style={{ marginTop: space.md }}>
                {Object.entries(data.report.byKind).map(([k, n]) => (
                  <Badge key={k} label={`${kindMeta(k).label}: ${n}`} color={kindMeta(k).color} />
                ))}
              </Row>
            ) : null}
          </Card>
          <Card>
            <Text variant="title">How recovery works</Text>
            <Stack gap={4} style={{ marginTop: space.sm }}>
              {[
                'Proposals look up to 14 days ahead, highest priority first.',
                "Slots stay inside each day's study window and avoid office hours, breaks, interviews and other timed tasks.",
                'Days already at their task limit are skipped. Personal tasks are never moved.',
                `Nothing moves until you apply it${data.autoRecover ? ', except that automatic recovery is on in Routines.' : '. Automatic recovery is off (Routines).'}`,
              ].map((t) => (
                <Text key={t} variant="small" tone="muted">
                  • {t}
                </Text>
              ))}
            </Stack>
          </Card>
        </>
      )}
      {dialog ? <ActionSheets item={dialog.item} dialog={dialog.type} initial={dialog.initial} onClose={() => setDialog(null)} /> : null}
    </Screen>
  );
}
