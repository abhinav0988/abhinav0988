import { labelOf, type CodeChange, type JournalEntry, type JournalItem, type WeakPoint, type WeakPointAction } from '@progressstack/shared';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Linking, Pressable, TextInput } from 'react-native';
import { api } from '@/core/api/client';
import { fmtDate, fmtDateTime } from '@/core/format';
import { AssessmentRecorder } from '../common/AssessmentRecorder';
import { useApiMutation } from '../resources/hooks';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space, TOUCH } from '@/theme/tokens';
import { Badge, Button, Card, Icon, ProgressBar, Row, SectionHeader, Stack, Text } from '@/ui/primitives';

function Check({ done, label, onPress, sub }: { done: boolean; label: string; onPress: () => void; sub?: string | null }) {
  const { colors } = useTheme();
  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: done }} accessibilityLabel={label} onPress={onPress} style={{ minHeight: TOUCH, flexDirection: 'row', alignItems: 'center', gap: space.md }}>
      <Icon name={done ? 'checkmark-circle' : 'ellipse-outline'} size={22} color={done ? colors.success : colors.textFaint} />
      <Stack gap={0} style={{ flex: 1 }}>
        <Text tone={done ? 'muted' : 'default'} style={{ textDecorationLine: done ? 'line-through' : 'none' }}>
          {label}
        </Text>
        {sub ? (
          <Text variant="caption" tone="faint">
            {sub}
          </Text>
        ) : null}
      </Stack>
    </Pressable>
  );
}

const actionPayload = (a: WeakPointAction, i: number) => ({ id: a.id, title: a.title, dueDate: a.dueDate, completed: a.completed, sortOrder: i });

export function WeakPointExtras({ item }: { item: WeakPoint }) {
  const { colors } = useTheme();
  const [draft, setDraft] = useState('');
  const actions = item.actions ?? [];
  const save = useApiMutation((next: ReturnType<typeof actionPayload>[]) => api.patch(`/weak-points/${item.id}`, { actions: next }));
  const history = useQuery({ queryKey: ['weak-points', 'history', item.id], queryFn: () => api.get<{ progress: number; status: string; note?: string | null; createdAt: number }[]>(`/weak-points/${item.id}/history`) });
  const toggle = (idx: number) => save.mutate(actions.map((a, i) => ({ ...actionPayload(a, i), completed: i === idx ? !a.completed : a.completed })));
  const add = async () => {
    const title = draft.trim();
    if (!title) return;
    try {
      await save.mutateAsync([...actions.map(actionPayload), { id: undefined as unknown as string, title, dueDate: null, completed: false, sortOrder: actions.length }]);
      setDraft('');
    } catch {
      // useApiMutation already reported the failure; keep the draft so it can be retried.
    }
  };
  return (
    <Stack gap={18}>
      <Card>
        <Stack gap={8}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text weight="600">Progress</Text>
            <Text weight="700">{item.progress}%</Text>
          </Row>
          <ProgressBar value={item.progress} label="Weak point progress" />
          {item.improvement30d !== null ? (
            <Text variant="caption" tone="muted">
              {item.improvement30d >= 0 ? '+' : ''}
              {item.improvement30d} points in the last 30 days
            </Text>
          ) : null}
          {item.nextReviewDate ? (
            <Text variant="caption" tone="muted">
              Next review {fmtDate(item.nextReviewDate)}
            </Text>
          ) : null}
        </Stack>
      </Card>
      <AssessmentRecorder kind={item.category === 'communication' ? 'communication' : 'interview'} weakPointId={item.id} concept={item.title} label="Practice & record score" />
      <Stack gap={8}>
        <SectionHeader title={`Action plan (${actions.filter((a) => a.completed).length}/${actions.length})`} />
        <Card style={{ paddingVertical: 4 }}>
          {actions.length ? actions.map((a, i) => <Check key={a.id} done={a.completed} label={a.title} sub={a.dueDate ? `Due ${fmtDate(a.dueDate)}` : null} onPress={() => toggle(i)} />) : <Text tone="muted" style={{ paddingVertical: space.md }}>Add concrete actions to close this gap.</Text>}
        </Card>
        <Row>
          <TextInput value={draft} onChangeText={setDraft} onSubmitEditing={add} placeholder="New action" placeholderTextColor={colors.textFaint} accessibilityLabel="New action" style={{ flex: 1, minHeight: TOUCH, borderWidth: 1, borderColor: colors.input, borderRadius: radius.md, paddingHorizontal: space.md, color: colors.text, backgroundColor: colors.card }} />
          <Button small title="Add" icon="add" loading={save.isPending} onPress={add} />
        </Row>
      </Stack>
      {(item.milestones ?? []).length ? (
        <Stack gap={8}>
          <SectionHeader title="Milestones" />
          <Card style={{ gap: 8 }}>
            {(item.milestones ?? []).map((m) => (
              <Row key={m.id} style={{ justifyContent: 'space-between' }}>
                <Text style={{ flex: 1 }}>{m.title}</Text>
                <Badge label={`${m.targetPercent}%`} tone={m.completed ? 'success' : 'neutral'} />
              </Row>
            ))}
          </Card>
        </Stack>
      ) : null}
      {(item.links ?? []).length ? (
        <Stack gap={8}>
          <SectionHeader title="Linked" />
          {(item.links ?? []).map((l) => (
            <Card key={l.id} onPress={l.url ? () => Linking.openURL(l.url!) : undefined}>
              <Text weight="600">{l.label ?? labelOf(l.linkType)}</Text>
              <Text variant="caption" tone="muted">
                {labelOf(l.linkType)}
              </Text>
            </Card>
          ))}
        </Stack>
      ) : null}
      <Stack gap={8}>
        <SectionHeader title="History" />
        {history.isError ? <Text tone="danger">Could not load history.</Text> : null}
        {Array.isArray(history.data) && history.data.length === 0 ? <Text tone="muted">Progress updates will appear here.</Text> : null}
        {(Array.isArray(history.data) ? history.data : []).slice(0, 10).map((h, i) => (
          <Card key={i} style={{ padding: space.md }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text weight="600">{h.progress}% · {labelOf(h.status)}</Text>
              <Text variant="caption" tone="faint">
                {fmtDateTime(h.createdAt)}
              </Text>
            </Row>
            {h.note ? <Text tone="muted">{h.note}</Text> : null}
          </Card>
        ))}
      </Stack>
    </Stack>
  );
}

const ITEM_LABEL: Record<JournalItem['kind'], string> = { learned: 'What I learned', challenge: 'Challenges', next_step: 'Next steps' };

export function JournalExtras({ item }: { item: JournalEntry }) {
  const toggle = useApiMutation((it: JournalItem) => api.patch(`/journal/items/${it.id}`, { done: !it.done }));
  const groups = (['learned', 'challenge', 'next_step'] as const).map((k) => ({ kind: k, items: item.items.filter((i) => i.kind === k) })).filter((g) => g.items.length);
  return (
    <Stack gap={18}>
      {item.body ? (
        <Card>
          <Text selectable>{item.body}</Text>
        </Card>
      ) : null}
      {groups.map((g) => (
        <Stack key={g.kind} gap={8}>
          <SectionHeader title={ITEM_LABEL[g.kind]} />
          <Card style={{ paddingVertical: 4 }}>
            {g.items.map((it) => (
              <Check key={it.id} done={it.done} label={it.text} sub={it.dueDate ? `Due ${fmtDate(it.dueDate)}` : null} onPress={() => toggle.mutate(it)} />
            ))}
          </Card>
        </Stack>
      ))}
      {item.codeChange ? (
        <Card>
          <Text variant="caption" tone="muted">
            Linked code change
          </Text>
          <Text weight="600">{item.codeChange.title}</Text>
        </Card>
      ) : null}
    </Stack>
  );
}

export function CodeChangeExtras({ item }: { item: CodeChange }) {
  const { colors } = useTheme();
  return (
    <Stack gap={8}>
      <SectionHeader title={`Files changed (${item.files.length})`} />
      <Row>
        <Text weight="700" style={{ color: colors.success }}>+{item.additions}</Text>
        <Text weight="700" style={{ color: colors.danger }}>−{item.deletions}</Text>
      </Row>
      {item.files.map((f) => (
        <Card key={f.id} style={{ padding: space.md, gap: 4 }}>
          <Text variant="small" weight="600" style={{ fontFamily: 'monospace' }} selectable>
            {f.path}
          </Text>
          <Row>
            {f.changeKind ? <Badge label={labelOf(f.changeKind)} /> : null}
            <Text variant="caption" style={{ color: colors.success }}>+{f.additions ?? 0}</Text>
            <Text variant="caption" style={{ color: colors.danger }}>−{f.deletions ?? 0}</Text>
          </Row>
          {f.note ? <Text variant="small" tone="muted">{f.note}</Text> : null}
        </Card>
      ))}
    </Stack>
  );
}
