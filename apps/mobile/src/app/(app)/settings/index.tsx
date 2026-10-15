import { Stack as RouterStack, useRouter } from 'expo-router';
import { View } from 'react-native';
import { fmtDate, fmtMinutes, labelOf, pct } from '@/core/format';
import { useGet } from '@/core/api/useGet';
import { useSession } from '@/core/auth/session';
import type { ProfileSummary } from '@/features/settings/api';
import { UserAvatar } from '@/features/settings/UserAvatar';
import { HubList } from '@/features/shell/HubList';
import { space } from '@/theme/tokens';
import { Ring } from '@/ui/charts';
import { Card, Row, SectionHeader, Stack, StatCard, Text } from '@/ui/primitives';
import { Screen } from '@/ui/Screen';
import { EmptyState, ErrorState } from '@/ui/states';

const show = (v: number | null | undefined) => (v === undefined || v === null ? '—' : String(v));

function Fact({ title, value, empty }: { title: string; value: string | null | undefined; empty: string }) {
  return (
    <Card style={{ flex: 1, minWidth: 150 }}>
      <Text weight="700">{title}</Text>
      <Text variant="small" tone={value ? 'muted' : 'faint'} style={value ? undefined : { fontStyle: 'italic' }}>
        {value || empty}
      </Text>
    </Card>
  );
}

/** Profile overview (website `/settings` without a tab) plus links to every settings section. */
export default function SettingsHome() {
  const router = useRouter();
  const user = useSession((s) => s.user);
  const q = useGet<ProfileSummary>('/me/profile-summary');
  const s = q.data;
  if (!user) return null;
  const streak = s?.learning.studyStreak ?? 0;

  return (
    <Screen testID="settings-screen" onRefresh={() => q.refetch()}>
      <RouterStack.Screen options={{ title: 'Profile & settings' }} />
      <Card onPress={() => router.push('/settings/profile')} accessibilityLabel="Edit profile">
        <Row gap={space.md}>
          <UserAvatar name={user.fullName} avatarKey={user.avatarKey} size={72} />
          <View style={{ flex: 1 }}>
            <Text variant="heading" numberOfLines={2}>
              {user.fullName}
            </Text>
            {user.headline ? <Text variant="small">{user.headline}</Text> : null}
            <Text variant="caption" tone="muted" numberOfLines={1}>
              {user.email}
            </Text>
            <Text variant="caption" tone="muted">
              {[user.location, user.currentRole, user.experience ? labelOf(user.experience) : null].filter(Boolean).join(' · ') || `Member since ${fmtDate(new Date(user.createdAt).toISOString().slice(0, 10))}`}
            </Text>
          </View>
        </Row>
      </Card>
      {q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} compact /> : null}
      <Row wrap gap={space.sm}>
        <StatCard label="Applications" value={show(s?.career.totalApplications)} icon="briefcase-outline" />
        <StatCard label="Interviews" value={show(s?.career.interviews)} icon="people-outline" />
        <StatCard label="Study topics" value={show(s?.learning.topics)} icon="book-outline" />
        <StatCard label="Study this month" value={s ? fmtMinutes(s.learning.studyMinutesThisMonth) : '—'} icon="time-outline" />
      </Row>
      <Card>
        <Row>
          <Text variant="title" style={{ flex: 1 }}>
            Study streak
          </Text>
          <Text variant="heading">{s ? `${streak} ${streak === 1 ? 'day' : 'days'}` : '—'}</Text>
        </Row>
      </Card>
      <Row wrap gap={space.sm}>
        <Fact title="Career goal" value={user.careerGoal} empty="Not set yet" />
        <Fact title="Target role" value={user.targetRole} empty="Not set yet" />
        <Fact title="Current focus" value={s?.focus.join(', ')} empty="No study topics in progress" />
      </Row>
      <Card>
        <SectionHeader title="Goal progress" action="View all" onAction={() => router.push('/r/targets')} />
        {s?.activeTargets.length ? (
          <Row wrap style={{ justifyContent: 'space-around', marginTop: space.sm }}>
            {s.activeTargets.map((t) => (
              <Stack key={t.id} gap={4} style={{ alignItems: 'center', width: 100 }}>
                <Ring percent={pct(t.currentValue ?? 0, t.targetValue)} size={76} stroke={8} />
                <Text variant="caption" numberOfLines={1} center>
                  {t.title}
                </Text>
                <Text variant="caption" tone="muted">
                  by {fmtDate(t.targetDate)}
                </Text>
              </Stack>
            ))}
          </Row>
        ) : (
          <EmptyState icon="flag-outline" title="No active targets" body="Set a target to track your progress here." actionLabel="Add target" onAction={() => router.push('/r/targets/edit')} compact />
        )}
      </Card>
      <Card>
        <Text variant="title">Summary</Text>
        <Stack gap={4} style={{ marginTop: space.sm }}>
          {[
            [show(s?.career.offers), 'Offers'],
            [show(s?.productivity.completedTasks), 'Tasks completed'],
            [show(s?.personalDevelopment.journalEntries), 'Journal entries'],
            [`${show(s?.personalDevelopment.weakPointsResolved)} / ${show(s?.personalDevelopment.weakPoints)}`, 'Weak points resolved'],
            [show(s?.personalDevelopment.communicationEntries), 'Communication entries'],
            [show(s?.personalDevelopment.communicationStreak), 'Communication streak (days)'],
            [show(s?.development.codeChanges), 'Code changes'],
            [show(s?.development.microservicesTouched), 'Microservices touched'],
          ].map(([v, label]) => (
            <Text key={label} variant="small">
              <Text variant="small" weight="700">
                {v}
              </Text>{' '}
              {label}
            </Text>
          ))}
        </Stack>
      </Card>
      <HubList
        title="Account settings"
        links={[
          { label: 'Profile information', description: 'Name, photo, roles and links', icon: 'person-outline', href: '/settings/profile', testID: 'settings-profile' },
          { label: 'Email & password', description: 'Sign-in details', icon: 'key-outline', href: '/settings/account', testID: 'settings-account' },
          { label: 'Notifications', description: 'Reminder types, quiet hours, digest', icon: 'notifications-outline', href: '/settings/notifications', testID: 'settings-notifications' },
          { label: 'Preferences', description: 'Region, defaults, dashboard, study goal', icon: 'options-outline', href: '/settings/preferences', testID: 'settings-preferences' },
          { label: 'Appearance', description: 'Theme, colour, font size, motion', icon: 'color-palette-outline', href: '/settings/appearance', testID: 'settings-appearance' },
          { label: 'Connected accounts', description: 'Google and GitHub sign-in', icon: 'link-outline', href: '/settings/connections', testID: 'settings-connections' },
          { label: 'Data & privacy', description: 'Export data, delete account', icon: 'shield-checkmark-outline', href: '/settings/data', testID: 'settings-data' },
        ]}
      />
    </Screen>
  );
}
