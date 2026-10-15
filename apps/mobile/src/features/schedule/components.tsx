import { labelOf, type ScheduleKind, type ScheduleState } from '@progressstack/shared';
import { useRouter } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { clockOf, fmtDay, fmtMinutes, fmtTime, minutesOf } from '@/core/format';
import type { FormValues } from '@/features/resources/types';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { DateField, TextField, TimeField } from '@/ui/fields';
import { Badge, Button, Dot, Row, Stack, Text, type BadgeTone } from '@/ui/primitives';
import { Sheet } from '@/ui/Sheet';
import { checkConflicts, useTaskAction } from './api';
import type { Conflicts, ScheduleItem } from './types';

export const KIND_META: Record<ScheduleKind, { label: string; color: string }> = {
  office: { label: 'Office', color: '#64748B' },
  study: { label: 'Study', color: '#3B82F6' },
  dsa: { label: 'DSA', color: '#8B5CF6' },
  system_design: { label: 'System Design', color: '#6366F1' },
  interview: { label: 'Interview Prep', color: '#F59E0B' },
  communication: { label: 'Communication', color: '#06B6D4' },
  application: { label: 'Job Applications', color: '#0EA5E9' },
  project: { label: 'Project', color: '#10B981' },
  exercise: { label: 'Exercise', color: '#84CC16' },
  personal: { label: 'Personal', color: '#EC4899' },
  revision: { label: 'Revision', color: '#F97316' },
};
export const kindMeta = (k: string) => KIND_META[k as ScheduleKind] ?? { label: labelOf(k), color: '#94A3B8' };

const STATE_TONE: Record<ScheduleState, BadgeTone> = {
  pending: 'warning',
  in_progress: 'info',
  paused: 'primary',
  completed: 'success',
  missed: 'danger',
  skipped: 'neutral',
  cancelled: 'neutral',
};

export const plannedMin = (i: { durationMin: number | null }) => (i.durationMin && i.durationMin > 0 ? i.durationMin : 30);
export const isOpen = (s: ScheduleState) => s === 'pending' || s === 'missed' || s === 'in_progress' || s === 'paused';
export function timeRange(i: Pick<ScheduleItem, 'dueTime' | 'durationMin'>) {
  if (!i.dueTime) return 'Any time';
  return `${fmtTime(i.dueTime)} – ${fmtTime(clockOf(minutesOf(i.dueTime) + plannedMin(i)))}`;
}

export function StateBadge({ item }: { item: Pick<ScheduleItem, 'state' | 'overdue'> }) {
  return (
    <Row gap={4} wrap>
      <Badge label={labelOf(item.state)} tone={STATE_TONE[item.state]} />
      {item.overdue && item.state !== 'missed' ? <Badge label="Overdue" tone="danger" /> : null}
    </Row>
  );
}

export function KindLabel({ kind }: { kind: string }) {
  const m = kindMeta(kind);
  return (
    <Row gap={4}>
      <Dot color={m.color} size={8} />
      <Text variant="caption" tone="muted">
        {m.label}
      </Text>
    </Row>
  );
}

export function ConflictNotice({ result }: { result: Conflicts | null }) {
  const { colors } = useTheme();
  if (!result?.conflicts.length) return null;
  return (
    <View accessibilityRole="alert" style={{ backgroundColor: colors.warningSoft, borderColor: colors.warning, borderWidth: 1, borderRadius: radius.md, padding: space.md, gap: 4 }}>
      <Text variant="small" weight="600" tone="warning">
        This slot overlaps your {labelOf(result.template)} routine:
      </Text>
      {result.conflicts.map((c, i) => (
        <Text key={i} variant="small" tone="warning">
          • {c.kind === 'task' ? `Task: ${c.label}` : c.label}
        </Text>
      ))}
    </View>
  );
}

/** Debounced conflict check against office hours, breaks and other timed tasks (`POST /schedule/check`). */
export function useConflictCheck(date: string, time: string, durationMin: number, excludeTaskId?: string | null) {
  const [result, setResult] = useState<Conflicts | null>(null);
  useEffect(() => {
    if (!date || !/^\d{2}:\d{2}$/.test(time) || !durationMin) {
      setResult(null);
      return;
    }
    let live = true;
    const t = setTimeout(() => {
      checkConflicts({ date, time, durationMin, excludeTaskId })
        .then((r) => live && setResult(r))
        .catch(() => live && setResult(null));
    }, 300);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [date, time, durationMin, excludeTaskId]);
  return result;
}

/** `FormExtras` for the task form: warns about overlaps while the user picks a slot. */
export function TaskConflicts({ values, id }: { values: FormValues; id?: string }) {
  const result = useConflictCheck(String(values.dueDate ?? ''), String(values.dueTime ?? ''), Number(values.durationMin) || 30, id);
  return <ConflictNotice result={result} />;
}

type Dialog = 'skip' | 'cancel' | 'reschedule' | 'notes' | null;

export function ActionSheets({ item, dialog, onClose, initial }: { item: ScheduleItem; dialog: Dialog; onClose: () => void; initial?: { date: string; time: string | null } }) {
  const action = useTaskAction();
  const [reason, setReason] = useState('');
  const [notes, setNotes] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  useEffect(() => {
    if (!dialog) return;
    setReason('');
    setNotes(item.notes ?? '');
    setDate(initial?.date ?? item.dueDate ?? '');
    setTime(initial?.time ?? item.dueTime ?? '');
  }, [dialog, item, initial]);
  const conflicts = useConflictCheck(dialog === 'reschedule' ? date : '', time, plannedMin(item), item.id);
  const run = async (body: Omit<Parameters<typeof action.mutateAsync>[0], 'id'>) => {
    try {
      await action.mutateAsync({ id: item.id, ...body });
      onClose();
    } catch {
      // Reported by useApiMutation; keep the sheet open so the user can retry.
    }
  };
  return (
    <>
      <Sheet visible={dialog === 'skip' || dialog === 'cancel'} onClose={onClose} title={dialog === 'cancel' ? 'Cancel task' : 'Skip task'}>
        <Text tone="muted">{item.title}</Text>
        {dialog === 'skip' ? (
          <TextField label="Reason" required value={reason} onChangeText={setReason} placeholder="e.g. Office ran late" maxLength={300} testID="skip-reason" />
        ) : (
          <Text variant="small" tone="muted">
            The task stays in history as cancelled and stops counting as missed.
          </Text>
        )}
        <Button
          testID="skip-submit"
          title={dialog === 'cancel' ? 'Cancel task' : 'Skip task'}
          variant={dialog === 'cancel' ? 'danger' : 'primary'}
          loading={action.isPending}
          disabled={dialog === 'skip' && !reason.trim()}
          onPress={() => run(dialog === 'cancel' ? { action: 'cancel' } : { action: 'skip', reason: reason.trim() })}
        />
      </Sheet>
      <Sheet visible={dialog === 'reschedule'} onClose={onClose} title="Reschedule">
        <Text tone="muted">{item.title}</Text>
        <DateField label="Date" required value={date} onChange={setDate} />
        <TimeField label="Time" value={time} onChange={setTime} />
        {item.state === 'missed' ? (
          <Text variant="caption" tone="muted">
            This counts as miss #{(item.missCount ?? 0) + 1} for this task.
          </Text>
        ) : null}
        <ConflictNotice result={conflicts} />
        <Button testID="reschedule-submit" title="Reschedule" loading={action.isPending} disabled={!date} onPress={() => run({ action: 'reschedule', date, time: time || null })} />
      </Sheet>
      <Sheet visible={dialog === 'notes'} onClose={onClose} title="Task notes">
        <TextField label="Notes" multiline value={notes} onChangeText={setNotes} maxLength={2000} placeholder="What you covered, blockers, links..." />
        <Button title="Save notes" loading={action.isPending} onPress={() => run({ action: 'notes', notes: notes.trim() || null })} />
      </Sheet>
    </>
  );
}

/** Lifecycle buttons for one task. Nothing completes automatically; each change is an explicit tap. */
export function TaskActions({ item, compact = false, onEdit }: { item: ScheduleItem; compact?: boolean; onEdit?: () => void }) {
  const action = useTaskAction();
  const [dialog, setDialog] = useState<Dialog>(null);
  const run = (a: string) => action.mutate({ id: item.id, action: a });
  const busy = action.isPending;
  const s = item.state;
  return (
    <Row wrap gap={6}>
      {s === 'pending' || s === 'missed' ? <Button small variant="ghost" icon="play" title="Start" disabled={busy} onPress={() => run('start')} testID={`action-start-${item.id}`} /> : null}
      {s === 'in_progress' ? <Button small variant="ghost" icon="pause" title="Pause" disabled={busy} onPress={() => run('pause')} testID={`action-pause-${item.id}`} /> : null}
      {s === 'paused' ? <Button small variant="ghost" icon="play" title="Resume" disabled={busy} onPress={() => run('resume')} /> : null}
      {isOpen(s) ? <Button small icon="checkmark-circle" title="Complete" disabled={busy} onPress={() => run('complete')} testID={`action-complete-${item.id}`} /> : null}
      {isOpen(s) ? <Button small variant="ghost" icon="calendar" title="Reschedule" disabled={busy} onPress={() => setDialog('reschedule')} /> : null}
      {isOpen(s) ? <Button small variant="ghost" icon="play-skip-forward" title="Skip" disabled={busy} onPress={() => setDialog('skip')} /> : null}
      {!isOpen(s) ? <Button small variant="ghost" icon="refresh" title="Reopen" disabled={busy} onPress={() => run('reopen')} /> : null}
      {!compact ? <Button small variant="ghost" icon="close-circle-outline" title="Cancel" disabled={busy || s === 'cancelled'} onPress={() => setDialog('cancel')} /> : null}
      <Button small variant="ghost" icon="document-text-outline" title="Notes" onPress={() => setDialog('notes')} />
      {onEdit ? <Button small variant="ghost" icon="create-outline" title="Edit" onPress={onEdit} /> : null}
      <ActionSheets item={item} dialog={dialog} onClose={() => setDialog(null)} />
    </Row>
  );
}

/** One task card used by the timeline, agenda and missed lists. */
export function ItemCard({ item, showDate = false, children }: { item: ScheduleItem; showDate?: boolean; children?: ReactNode }) {
  const router = useRouter();
  const { colors } = useTheme();
  const meta = kindMeta(item.kind);
  const closed = item.state === 'completed' || item.state === 'skipped' || item.state === 'cancelled';
  return (
    <View
      testID={`schedule-item-${item.id}`}
      style={{
        borderRadius: radius.md,
        borderWidth: item.state === 'in_progress' ? 2 : 1,
        borderColor: item.state === 'in_progress' ? colors.primary : colors.border,
        borderLeftWidth: 4,
        borderLeftColor: meta.color,
        backgroundColor: colors.card,
        padding: space.md,
        gap: space.sm,
      }}
    >
      <Row style={{ alignItems: 'flex-start' }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text weight="600" onPress={() => router.push(`/schedule/task/${item.id}`)} style={closed ? { textDecorationLine: 'line-through', color: colors.textMuted } : undefined}>
            {item.title}
          </Text>
          <Text variant="caption" tone="muted">
            {[showDate && item.dueDate ? fmtDay(item.dueDate) : null, timeRange(item), item.liveMin > 0 ? `Tracked ${fmtMinutes(item.liveMin)}` : null].filter(Boolean).join(' · ')}
          </Text>
          <Row wrap gap={space.sm}>
            <KindLabel kind={item.kind} />
            {(item.missCount ?? 0) > 0 ? (
              <Text variant="caption" tone="danger">
                Missed {item.missCount}×
              </Text>
            ) : null}
            {item.targetId ? (
              <Text variant="caption" tone="primary" onPress={() => router.push(`/r/targets/${item.targetId}`)}>
                {item.targetTitle ?? 'Goal'}
              </Text>
            ) : null}
            {item.studyTopicId ? (
              <Text variant="caption" tone="primary" onPress={() => router.push(`/r/study-topics/${item.studyTopicId}`)}>
                {item.topicName ?? 'Topic'}
              </Text>
            ) : null}
          </Row>
          {item.skipReason ? (
            <Text variant="caption" tone="muted">
              Reason: {item.skipReason}
            </Text>
          ) : null}
          {item.notes ? (
            <Text variant="caption" tone="muted" numberOfLines={2} style={{ fontStyle: 'italic' }}>
              {item.notes}
            </Text>
          ) : null}
        </View>
        <StateBadge item={item} />
      </Row>
      <TaskActions item={item} compact onEdit={() => router.push({ pathname: '/r/[resource]/edit', params: { resource: 'tasks', id: item.id } })} />
      {children}
    </View>
  );
}

export function Stat({ label, value, tone }: { label: string; value: string | number; tone?: 'danger' | 'success' }) {
  return (
    <Stack gap={0} style={{ minWidth: '45%', flexGrow: 1 }}>
      <Text variant="caption" tone="muted">
        {label}
      </Text>
      <Text variant="heading" tone={tone}>
        {value}
      </Text>
    </Stack>
  );
}
