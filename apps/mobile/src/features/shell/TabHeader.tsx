import type { Notification } from '@progressstack/shared';
import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { useGet } from '@/core/api/useGet';
import { PREMIUM } from '@/theme/premium';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';
import { illustrationArtwork } from '@/ui/illustrationArtwork';
import { IconButton, Row, Text } from '@/ui/primitives';

export type NotificationFeed = { items: Notification[]; unread: number };

export function useNotifications() {
  return useGet<NotificationFeed>('/notifications', undefined, { refetchInterval: 60_000 });
}

/** Premium title row used by every tab: search + notification bell. */
export function TabHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  const router = useRouter();
  const { colors, scheme } = useTheme();
  const unread = useNotifications().data?.unread ?? 0;
  const category = title === 'Study' ? 'study-plan' : title === 'Job Tracker' ? 'companies' : title === 'My Schedule' ? 'schedule' : title === 'More' ? 'settings' : 'dashboard';
  const bg = scheme === 'dark' ? colors.card : PREMIUM.softLavender;
  return (
    <View
      style={{
        borderRadius: 22,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: bg,
        padding: space.md,
        overflow: 'hidden',
        gap: space.sm,
        shadowColor: PREMIUM.navy,
        shadowOpacity: scheme === 'dark' ? 0 : 0.05,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 4 },
        elevation: scheme === 'dark' ? 0 : 2,
      }}
    >
      <View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{ position: 'absolute', right: -28, bottom: -4, width: 190, height: 120, opacity: scheme === 'dark' ? 0.2 : 0.9 }}
      >
        <SvgXml xml={illustrationArtwork[category]} width="100%" height="100%" />
      </View>
      <View style={{ paddingTop: 44, paddingHorizontal: space.xs, paddingRight: 96, zIndex: 1 }}>
        <Text weight="800" accessibilityRole="header" style={{ fontSize: 24, letterSpacing: -0.4, color: colors.text }}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="small" tone="muted" style={{ marginTop: 4, lineHeight: 18 }}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      <Row gap={0} style={{ position: 'absolute', right: 4, top: 0, zIndex: 2 }}>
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
              style={{
                position: 'absolute',
                top: 8,
                right: 8,
                minWidth: 10,
                height: 10,
                borderRadius: 5,
                backgroundColor: PREMIUM.danger,
              }}
            />
          ) : null}
        </View>
      </Row>
    </View>
  );
}
