import type { Notification } from '@progressstack/shared';
import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { illustrationArtwork } from '@/ui/illustrationArtwork';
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
  const { colors, scheme } = useTheme();
  const unread = useNotifications().data?.unread ?? 0;
  const category = title === 'Study' ? 'study-plan' : title === 'Job Tracker' ? 'companies' : title === 'My Schedule' ? 'schedule' : title === 'More' ? 'settings' : 'dashboard';
  return (
    <View style={{ borderRadius: 22, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, padding: space.md, overflow: 'hidden', gap: space.sm }}>
      <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ position: 'absolute', right: -35, bottom: 0, width: 210, height: 110, opacity: scheme === 'dark' ? 0.14 : 0.16 }}>
        <SvgXml xml={illustrationArtwork[category]} width="100%" height="100%" />
      </View>
      <View style={{ paddingTop: 44, paddingHorizontal: space.xs }}>
        <Text variant="heading" accessibilityRole="header">
          {title}
        </Text>
        {subtitle ? (
          <Text variant="small" tone="muted">
            {subtitle}
          </Text>
        ) : null}
      </View>
      <Row gap={0} style={{ position: 'absolute', right: 4, top: 0 }}>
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
    </View>
  );
}
