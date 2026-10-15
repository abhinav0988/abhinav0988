import type { Notification } from '@progressstack/shared';
import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { useGet } from '@/core/api/useGet';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';
import { IconButton, Row, Text } from '@/ui/primitives';

export type NotificationFeed = { items: Notification[]; unread: number };

export function useNotifications() {
  return useGet<NotificationFeed>('/notifications', undefined, { refetchInterval: 60_000 });
}

/** Title row used by every tab: global search and the notification bell are reachable from anywhere. */
export function TabHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  const router = useRouter();
  const { colors } = useTheme();
  const unread = useNotifications().data?.unread ?? 0;
  return (
    <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
      <View style={{ flex: 1 }}>
        <Text variant="display" accessibilityRole="header" numberOfLines={2}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="small" tone="muted">
            {subtitle}
          </Text>
        ) : null}
      </View>
      <Row gap={0}>
        {actions}
        <IconButton testID="header-search" icon="search" label="Search" onPress={() => router.push('/search')} />
        <View>
          <IconButton
            testID="header-notifications"
            icon="notifications-outline"
            label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
            onPress={() => router.push('/notifications')}
          />
          {unread > 0 ? (
            <View
              pointerEvents="none"
              style={{ position: 'absolute', top: 6, right: 6, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: colors.danger, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.xs }}
            >
              <Text variant="caption" weight="700" style={{ color: '#FFFFFF', fontSize: 10, lineHeight: 12 }}>
                {unread > 99 ? '99+' : unread}
              </Text>
            </View>
          ) : null}
        </View>
      </Row>
    </Row>
  );
}
