import { labelOf, PRIORITIES, TASK_CATEGORIES, type Task } from '@progressstack/shared';
import { Stack as RouterStack, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { api } from '@/core/api/client';
import { useGet } from '@/core/api/useGet';
import { fmtDate, fmtTime } from '@/core/format';
import { useDebounced } from '@/core/useDebounced';
import { enumOptions } from '@/features/resources/form';
import { useApiMutation } from '@/features/resources/hooks';
import { useScheduleClock } from '@/features/schedule/api';
import { useTheme } from '@/theme/ThemeProvider';
import { categoryColor, radius, space, TOUCH } from '@/theme/tokens';
import { SelectField } from '@/ui/fields';
import { Badge, Button, Card, Fab, Icon, Row, Stack, StatCard, Text } from '@/ui/primitives';
import { Screen } from '@/ui/Screen';
import { EmptyState, ErrorState, LoadingState } from '@/ui/states';

const statusOf = (t: Task) => t.status ?? (t.done ? 'complete' : 'pending');

function TaskLine({ task, today }: { task: Task; today: string }) {
  const router = useRouter();
  const { colors } = useTheme();
  const { timeFormat } = useScheduleClock();
  const toggle = useApiMutation((complete: boolean) => api.patch(`/tasks/${task.id}`, { status: complete ? 'complete' : 'pending' }));
  const status = statusOf(task);
  const done = status === 'complete';
  const overdue = status === 'pending' && !!task.dueDate && task.dueDate < today;
  return (
    <Row style={{ borderLeftWidth: 3, borderLeftColor: categoryColor(task.category), paddingLeft: space.sm, minHeight: TOUCH }}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: done, disabled: status === 'cancel' }}
        accessibilityLabel={`Mark ${task.title} ${done ? 'not done' : 'done'}`}
        hitSlop={8}
        disabled={toggle.isPending || status === 'cancel'}
        onPress={() => toggle.mutate(!done)}
        testID={`board-toggle-${task.id}`}
      >
        <Icon name={done ? 'checkbox' : status === 'cancel' ? 'close-circle-outline' : 'square-outline'} size={24} color={done ? colors.success : colors.textMuted} />
      </Pressable>
      <Pressable style={{ flex: 1 }} accessibilityRole="button" onPress={() => router.push(task.dueDate ? `/schedule/task/${task.id}` : `/r/tasks/${task.id}`)}>
        <Text weight="600" numberOfLines={2} style={done || status === 'cancel' ? { textDecorationLine: 'line-through', color: colors.textMuted } : undefined}>
          {task.title}
        </Text>
        <Text variant="caption" tone={overdue ? 'danger' : 'muted'}>
          {[task.dueDate ? fmtDate(task.dueDate) : null, task.dueTime ? fmtTime(task.dueTime, timeFormat) : null, task.category ? labelOf(task.category) : null].filter(Boolean).join(' · ') || 'No due date'}
        </Text>
      </Pressable>
      {task.priority ? <Badge label={labelOf(task.priority)} tone={task.priority === 'high' ? 'danger' : task.priority === 'medium' ? 'warning' : 'neutral'} /> : null}
    </Row>
  );
}

/** Task board grouped like the website's Tasks page: overdue, today, upcoming, no date, completed, cancelled. */
export default function TaskBoard() {
  const router = useRouter();
  const { colors } = useTheme();
  const { today } = useScheduleClock();
  const [category, setCategory] = useState('');
  const [priority, setPriority] = useState('');
  const [search, setSearch] = useState('');
  const [quick, setQuick] = useState('');
  const [showDone, setShowDone] = useState(false);
  const [showCancel, setShowCancel] = useState(false);
  const q = useDebounced(search.trim(), 300);
  const tasks = useGet<{ items: Task[]; total: number }>('/tasks', { limit: 500, sort: 'due', dir: 'asc', category: category || undefined, priority: priority || undefined, q: q || undefined });
  const add = useApiMutation((title: string) => api.post('/tasks', { title, dueDate: today }));

  const groups = useMemo(() => {
    const items = tasks.data?.items ?? [];
    const open = items.filter((t) => statusOf(t) === 'pending');
    return [
      { key: 'overdue', title: 'Overdue', items: open.filter((t) => t.dueDate && t.dueDate < today) },
      { key: 'today', title: 'Today', items: open.filter((t) => t.dueDate === today) },
      { key: 'upcoming', title: 'Upcoming', items: open.filter((t) => t.dueDate && t.dueDate > today) },
      { key: 'someday', title: 'No due date', items: open.filter((t) => !t.dueDate) },
      { key: 'done', title: 'Completed', items: items.filter((t) => statusOf(t) === 'complete') },
      { key: 'cancel', title: 'Cancelled', items: items.filter((t) => statusOf(t) === 'cancel') },
    ];
  }, [tasks.data, today]);
  const countOf = (k: string) => groups.find((g) => g.key === k)?.items.length ?? 0;

  const quickAdd = async () => {
    const title = quick.trim();
    if (!title) return;
    await add.mutateAsync(title);
    setQuick('');
  };

  return (
    <Screen
      testID="task-board"
      onRefresh={() => tasks.refetch()}
      overlay={<Fab label="Add task" onPress={() => router.push({ pathname: '/r/[resource]/edit', params: { resource: 'tasks' } })} testID="board-add" />}
    >
      <RouterStack.Screen options={{ title: 'Task board' }} />
      <Row wrap gap={space.sm}>
        {(
          [
            ['Due today', countOf('today'), 'calendar-outline'],
            ['Overdue', countOf('overdue'), 'alert-circle-outline'],
            ['Upcoming', countOf('upcoming') + countOf('someday'), 'list-outline'],
            ['Completed', countOf('done'), 'checkmark-done-outline'],
          ] as const
        ).map(([label, value, icon]) => (
          <StatCard key={label} label={label} value={value} icon={icon} />
        ))}
      </Row>
      <Row style={{ borderWidth: 1, borderColor: colors.input, borderRadius: radius.md, paddingHorizontal: space.md, backgroundColor: colors.card, minHeight: TOUCH }}>
        <Icon name="add" />
        <TextInput
          testID="board-quick-add"
          value={quick}
          onChangeText={setQuick}
          onSubmitEditing={quickAdd}
          returnKeyType="done"
          placeholder="Quick add a task for today"
          placeholderTextColor={colors.textFaint}
          accessibilityLabel="Quick add a task for today"
          maxLength={200}
          style={{ flex: 1, color: colors.text, fontSize: 16 }}
        />
        {quick.trim() ? <Button small title="Add" loading={add.isPending} onPress={quickAdd} /> : null}
      </Row>
      <Row style={{ borderWidth: 1, borderColor: colors.input, borderRadius: radius.md, paddingHorizontal: space.md, backgroundColor: colors.card, minHeight: TOUCH }}>
        <Icon name="search" />
        <TextInput value={search} onChangeText={setSearch} placeholder="Search tasks" placeholderTextColor={colors.textFaint} accessibilityLabel="Search tasks" style={{ flex: 1, color: colors.text, fontSize: 16 }} />
      </Row>
      <Row style={{ alignItems: 'flex-start' }}>
        <View style={{ flex: 1 }}>
          <SelectField label="Category" value={category} options={enumOptions(TASK_CATEGORIES)} onChange={setCategory} placeholder="All" />
        </View>
        <View style={{ flex: 1 }}>
          <SelectField label="Priority" value={priority} options={enumOptions(PRIORITIES)} onChange={setPriority} placeholder="Any" />
        </View>
      </Row>
      {tasks.isError ? (
        <ErrorState error={tasks.error} onRetry={() => tasks.refetch()} />
      ) : !tasks.data ? (
        <LoadingState />
      ) : !tasks.data.items.length ? (
        <EmptyState compact icon="checkbox-outline" title="No tasks" body="Add tasks to plan your day." />
      ) : (
        <>
          {groups
            .filter((g) => g.items.length && (g.key !== 'done' || showDone) && (g.key !== 'cancel' || showCancel))
            .map((g) => (
              <Card key={g.key}>
                <Text variant="caption" weight="700" tone={g.key === 'overdue' ? 'danger' : 'muted'} style={{ textTransform: 'uppercase' }}>
                  {g.title} ({g.items.length})
                </Text>
                <Stack gap={space.xs} style={{ marginTop: space.sm }}>
                  {g.items.map((t) => (
                    <TaskLine key={t.id} task={t} today={today} />
                  ))}
                </Stack>
              </Card>
            ))}
          <Row wrap>
            {countOf('done') ? <Button small variant="ghost" title={showDone ? 'Hide completed' : `Show completed (${countOf('done')})`} onPress={() => setShowDone((v) => !v)} /> : null}
            {countOf('cancel') ? <Button small variant="ghost" title={showCancel ? 'Hide cancelled' : `Show cancelled (${countOf('cancel')})`} onPress={() => setShowCancel((v) => !v)} /> : null}
          </Row>
          {tasks.data.total > tasks.data.items.length ? (
            <Text variant="caption" tone="muted">
              Showing {tasks.data.items.length} of {tasks.data.total} tasks. Use search or filters to narrow down.
            </Text>
          ) : null}
        </>
      )}
    </Screen>
  );
}
