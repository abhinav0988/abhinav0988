import { labelOf, type Task } from '@progressstack/shared';
import { useQuery } from '@tanstack/react-query';
import { Redirect, Stack as RouterStack, useLocalSearchParams, useRouter } from 'expo-router';
import { api } from '@/core/api/client';
import { fmtDate, fmtMinutes, fmtTime } from '@/core/format';
import { useDeleteResource } from '@/features/resources/hooks';
import { getResource } from '@/features/resources/registry';
import { useScheduleClock, useScheduleItems } from '@/features/schedule/api';
import { KindLabel, plannedMin, StateBadge, TaskActions } from '@/features/schedule/components';
import { space } from '@/theme/tokens';
import { confirm } from '@/ui/confirm';
import { Button, Card, Row, Stack, Text } from '@/ui/primitives';
import { Screen } from '@/ui/Screen';
import { ErrorState, LoadingState, NotFound } from '@/ui/states';

function Line({ label, value }: { label: string; value: string | null | undefined }) {
  if (!value) return null;
  return (
    <Row style={{ alignItems: 'flex-start' }}>
      <Text variant="small" tone="muted" style={{ width: 110 }}>
        {label}
      </Text>
      <Text variant="small" style={{ flex: 1 }}>
        {value}
      </Text>
    </Row>
  );
}

/** Schedule view of one task: lifecycle state and actions come from `/schedule/items` for the task's day. */
export default function ScheduleTask() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { timeFormat } = useScheduleClock();
  const tasks = getResource('tasks')!;
  const remove = useDeleteResource(tasks);
  const task = useQuery({ queryKey: ['tasks', 'item', id], queryFn: () => api.get<Task>(`/tasks/${id}`), enabled: !!id });
  const day = task.data?.dueDate ?? '';
  const items = useScheduleItems(day, day, {}, !!day);
  const item = items.data?.items.find((i) => i.id === id);

  if (task.isError) return <ErrorState error={task.error} onRetry={() => task.refetch()} />;
  if (!task.data) return <LoadingState />;
  if (!task.data.dueDate) return <Redirect href={`/r/tasks/${id}`} />;
  if (items.isError) return <ErrorState error={items.error} onRetry={() => items.refetch()} />;
  if (!items.data) return <LoadingState />;
  if (!item) return <NotFound title="Task not found" body="This task was removed or moved off the schedule." />;

  const onDelete = async () => {
    if (!(await confirm('Delete task?', `"${item.title}" will be removed from your schedule.`))) return;
    await remove.mutateAsync(item.id);
    router.back();
  };

  return (
    <Screen testID="schedule-task-screen" onRefresh={() => Promise.all([task.refetch(), items.refetch()])}>
      <RouterStack.Screen options={{ title: 'Task' }} />
      <Card>
        <Stack gap={space.sm}>
          <Text variant="title">{item.title}</Text>
          <Row wrap>
            <KindLabel kind={item.kind} />
            <StateBadge item={item} />
          </Row>
          <Line label="When" value={`${fmtDate(item.dueDate)}${item.dueTime ? ` · ${fmtTime(item.dueTime, timeFormat)}` : ''}`} />
          <Line label="Planned" value={plannedMin(item) ? fmtMinutes(plannedMin(item)) : null} />
          <Line label="Tracked" value={item.liveMin ? fmtMinutes(item.liveMin) : null} />
          <Line label="Priority" value={item.priority ? labelOf(item.priority) : null} />
          <Line label="Goal" value={item.targetTitle} />
          <Line label="Topic" value={item.topicName} />
          <Line label="Skip reason" value={item.skipReason} />
          <Line label="Notes" value={item.notes} />
        </Stack>
      </Card>
      <Card>
        <Text variant="title">Actions</Text>
        <Stack style={{ marginTop: space.md }}>
          <TaskActions item={item} onEdit={() => router.push({ pathname: '/r/[resource]/edit', params: { resource: 'tasks', id: item.id } })} />
        </Stack>
      </Card>
      <Button variant="danger" icon="trash-outline" title="Delete task" loading={remove.isPending} onPress={onDelete} />
    </Screen>
  );
}
