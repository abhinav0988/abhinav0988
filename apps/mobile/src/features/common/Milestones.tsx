import { useState } from 'react';
import { Pressable, TextInput } from 'react-native';
import { api } from '@/core/api/client';
import { useApiMutation } from '../resources/hooks';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space, TOUCH } from '@/theme/tokens';
import { confirm, notify } from '@/ui/confirm';
import { Button, Card, Icon, IconButton, ProgressBar, Row, SectionHeader, Stack, Text } from '@/ui/primitives';

interface Milestone {
  id: string;
  title: string;
  done: boolean;
}

/**
 * Checklist backed by `POST /<base>/:id/milestones`, `PATCH|DELETE /<base>/milestones/:mid`
 * (study topics and goals share this contract).
 */
export function Milestones({ base, ownerId, items }: { base: '/study-topics' | '/targets'; ownerId: string; items: Milestone[] }) {
  const { colors } = useTheme();
  const [draft, setDraft] = useState('');
  const add = useApiMutation((title: string) => api.post(`${base}/${ownerId}/milestones`, { title }), { silent: true });
  const toggle = useApiMutation((m: Milestone) => api.patch(`${base}/milestones/${m.id}`, { done: !m.done }));
  const remove = useApiMutation((id: string) => api.del(`${base}/milestones/${id}`));
  const done = items.filter((m) => m.done).length;

  const onAdd = async () => {
    const title = draft.trim();
    if (!title) return;
    try {
      await add.mutateAsync(title);
      setDraft('');
    } catch (e) {
      notify('Could not add milestone', e instanceof Error ? e.message : undefined);
    }
  };

  return (
    <Stack gap={8}>
      <SectionHeader title={`Milestones (${done}/${items.length})`} />
      {items.length ? <ProgressBar value={(done / items.length) * 100} label="Milestones completed" /> : null}
      <Card style={{ paddingVertical: 4 }}>
        {items.length === 0 ? (
          <Text tone="muted" style={{ paddingVertical: space.md }}>
            Break this into milestones to track progress.
          </Text>
        ) : null}
        {items.map((m) => (
          <Row key={m.id}>
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: m.done }}
              accessibilityLabel={m.title}
              onPress={() => toggle.mutate(m)}
              style={{ flex: 1, minHeight: TOUCH, flexDirection: 'row', alignItems: 'center', gap: space.md }}
            >
              <Icon name={m.done ? 'checkmark-circle' : 'ellipse-outline'} size={22} color={m.done ? colors.success : colors.textFaint} />
              <Text style={{ flex: 1, textDecorationLine: m.done ? 'line-through' : 'none' }} tone={m.done ? 'muted' : 'default'}>
                {m.title}
              </Text>
            </Pressable>
            <IconButton icon="close" size={18} label={`Delete ${m.title}`} onPress={async () => (await confirm('Delete milestone?', m.title)) && remove.mutate(m.id)} />
          </Row>
        ))}
      </Card>
      <Row>
        <TextInput
          value={draft}
          onChangeText={setDraft}
          onSubmitEditing={onAdd}
          placeholder="New milestone"
          placeholderTextColor={colors.textFaint}
          accessibilityLabel="New milestone"
          style={{ flex: 1, minHeight: TOUCH, borderWidth: 1, borderColor: colors.input, borderRadius: radius.md, paddingHorizontal: space.md, color: colors.text, backgroundColor: colors.card }}
        />
        <Button small title="Add" icon="add" loading={add.isPending} onPress={onAdd} />
      </Row>
    </Stack>
  );
}
