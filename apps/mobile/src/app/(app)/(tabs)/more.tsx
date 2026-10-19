import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { useSession } from '@/core/auth/session';
import { UserAvatar } from '@/features/settings/UserAvatar';
import { HubList } from '@/features/shell/HubList';
import { TabHeader } from '@/features/shell/TabHeader';
import { space } from '@/theme/tokens';
import { confirm } from '@/ui/confirm';
import { Button, Card, Row, Text } from '@/ui/primitives';
import { Screen } from '@/ui/Screen';

export default function More() {
  const router = useRouter();
  const user = useSession((s) => s.user);
  const logout = useSession((s) => s.logout);
  return (
    <Screen topInset testID="more-screen">
      <TabHeader title="More" />
      <Card onPress={() => router.push('/settings')} accessibilityLabel="Open profile">
        <Row gap={space.md}>
          <UserAvatar name={user?.fullName} avatarKey={user?.avatarKey} />
          <View style={{ flex: 1 }}>
            <Text variant="title" numberOfLines={1}>
              {user?.fullName ?? 'Your profile'}
            </Text>
            <Text variant="small" tone="muted" numberOfLines={1}>
              {user?.email ?? ''}
            </Text>
          </View>
        </Row>
      </Card>
      <HubList title="Self-Care & Wellness" links={[{ label: 'Self-Care', description: 'Health, meals, fitness, habits and learning', icon: 'heart-outline', href: '/self-care', testID: 'more-self-care' }]} />
      <HubList
        title="Insights"
        links={[
          { label: 'Analytics', description: 'Applications, interviews, study, time', icon: 'stats-chart-outline', href: '/analytics', testID: 'more-analytics' },
          { label: 'Calendar', description: 'Everything dated in one view', icon: 'calendar-number-outline', href: '/calendar', testID: 'more-calendar' },
          { label: 'Notifications', icon: 'notifications-outline', href: '/notifications' },
          { label: 'Search', icon: 'search-outline', href: '/search' },
        ]}
      />
      <HubList
        title="Developer growth"
        links={[
          { label: 'Dev Dashboard', description: 'Focus, streaks and weekly output', icon: 'speedometer-outline', href: '/dev', testID: 'more-dev' },
          { label: 'Code Changes', icon: 'git-commit-outline', href: '/r/code-changes' },
          { label: 'Microservices', icon: 'server-outline', href: '/r/microservices' },
          { label: 'Journal', icon: 'journal-outline', href: '/r/journal' },
          { label: 'Weak Points', icon: 'fitness-outline', href: '/r/weak-points' },
          { label: 'Communication', description: 'English, speaking and interview practice', icon: 'chatbubbles-outline', href: '/r/communication' },
        ]}
      />
      <HubList
        title="Career"
        links={[{ label: 'Salary Intelligence', icon: 'cash-outline', href: '/salary' }]}
      />
      <HubList
        title="Account"
        links={[
          { label: 'Settings', description: 'Profile, preferences, appearance, security', icon: 'settings-outline', href: '/settings', testID: 'more-settings' },
        ]}
      />
      <Button
        testID="more-logout"
        variant="ghost"
        icon="log-out-outline"
        title="Sign out"
        onPress={async () => {
          if (await confirm('Sign out?', 'You will need to sign in again on this device.', 'Sign out', false)) await logout();
        }}
      />
    </Screen>
  );
}
