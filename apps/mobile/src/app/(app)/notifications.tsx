import { IllustratedHeader } from '@/ui/IllustratedHeader';
import type { Notification } from '@progressstack/shared';
import { Stack as RouterStack, useRouter } from 'expo-router';
import { View } from 'react-native';
import { api } from '@/core/api/client';
import { relativeTime } from '@/core/format';
import { webLinkToHref } from '@/core/navigation';
import { useApiMutation } from '@/features/resources/hooks';
import { useNotifications } from '@/features/shell/TabHeader';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';
import { Button, Card, Dot, Icon, Row, Text, type IconName } from '@/ui/primitives';
import { Screen } from '@/ui/Screen';
import { EmptyState, ErrorState, LoadingState } from '@/ui/states';

const KIND_ICON: Record<string, IconName> = {
  interview_reminder: 'people-outline',
  follow_up: 'briefcase-outline',
  target_overdue: 'flag-outline',
  task_due: 'checkbox-outline',
  task_start: 'play-circle-outline',
  task_repeated_miss: 'alert-circle-outline',
};

/** The server keeps the latest 30; tapping one marks it read and opens the linked screen. */
export default function Notifications() {
  const router = useRouter();
  const { colors } = useTheme();
  const q = useNotifications();
  const markRead = useApiMutation((id: string) => api.patch(`/notifications/${id}/read`, {}), { silent: true });
  const readAll = useApiMutation(() => api.post('/notifications/read-all'));

  const open = (n: Notification) => {
    if (!n.readAt) markRead.mutate(n.id);
    const href = webLinkToHref(n.link);
    if (href) router.push(href);
  };

  return (
    <Screen testID="notifications-screen" onRefresh={() => q.refetch()}>
      <IllustratedHeader title="Notifications" category="settings" />
      <RouterStack.Screen
        options={{
          title: 'Notifications',
          headerRight: q.data?.unread ? () => <Button small variant="ghost" title="Mark all read" loading={readAll.isPending} onPress={() => readAll.mutate()} testID="notifications-read-all" /> : undefined,
        }}
      />
      {q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : !q.data ? (
        <LoadingState />
      ) : !q.data.items.length ? (
        <EmptyState icon="notifications-off-outline" title="You're all caught up" body="Interview, follow-up, target and task reminders will show up here." />
      ) : (
        q.data.items.map((n) => {
          const unread = !n.readAt;
          return (
            <Card
              key={n.id}
              testID={`notification-${n.id}`}
              onPress={() => open(n)}
              accessibilityLabel={`${unread ? 'Unread. ' : ''}${n.title}`}
              style={unread ? { borderColor: colors.primary, backgroundColor: colors.primarySoft } : undefined}
            >
              <Row gap={space.md} style={{ alignItems: 'flex-start' }}>
                <Icon name={KIND_ICON[n.kind] ?? 'notifications-outline'} color={unread ? colors.primary : colors.textMuted} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text weight={unread ? '700' : '400'}>{n.title}</Text>
                  <Text variant="caption" tone="muted">
                    {relativeTime(n.createdAt)}
                  </Text>
                </View>
                {unread ? <Dot color={colors.primary} size={8} /> : null}
              </Row>
            </Card>
          );
        })
      )}
    </Screen>
  );
}
