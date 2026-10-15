import { NOTIFICATION_FREQUENCIES, type PreferencesInput } from '@progressstack/shared';
import { Stack as RouterStack } from 'expo-router';
import { View } from 'react-native';
import { useSession } from '@/core/auth/session';
import { enumOptions } from '@/features/resources/form';
import { useSavePreferences } from '@/features/settings/api';
import { space } from '@/theme/tokens';
import { SelectField, SwitchField, TimeField } from '@/ui/fields';
import { Card, Divider, Row, Stack, Text } from '@/ui/primitives';
import { Screen } from '@/ui/Screen';
import { LoadingState } from '@/ui/states';

/** Same keys the hourly reminder job reads (`notificationSettings[key] !== false`). */
const REMINDER_TYPES = [
  { key: 'interviewReminders', label: 'Interview reminders', description: 'Upcoming interviews in the next 24 hours.' },
  { key: 'followUpReminders', label: 'Follow-up reminders', description: 'Application follow-up dates that are due.' },
  { key: 'targetAlerts', label: 'Target alerts', description: 'Targets that are due or overdue.' },
  { key: 'taskReminders', label: 'Task reminders', description: 'Tasks due today that are still open.' },
];

export default function NotificationSettings() {
  const prefs = useSession((s) => s.preferences);
  const user = useSession((s) => s.user);
  const save = useSavePreferences();
  if (!prefs) return <LoadingState />;
  const settings = prefs.notificationSettings ?? {};
  const put = (input: PreferencesInput) => save.mutate(input);

  return (
    <Screen testID="notification-settings">
      <RouterStack.Screen options={{ title: 'Notifications' }} />
      <Text variant="small" tone="muted">
        In-app reminders from the hourly job. Quiet hours and digest frequency are enforced by the server, so they apply on the website and here.
      </Text>
      <Card>
        <Text variant="title">Reminder types</Text>
        <Text variant="caption" tone="muted">
          Turning a type off stops the server from creating that reminder.
        </Text>
        <Stack gap={0} style={{ marginTop: space.sm }}>
          {REMINDER_TYPES.map((t, i) => (
            <View key={t.key}>
              {i ? <Divider /> : null}
              <SwitchField label={t.label} hint={t.description} value={settings[t.key] !== false} onChange={(v) => put({ notificationSettings: { ...settings, [t.key]: v } })} />
            </View>
          ))}
        </Stack>
      </Card>
      <Card>
        <Stack>
          <Text variant="title">Quiet hours</Text>
          <SwitchField
            label="Enable quiet hours"
            hint={`No new reminders are created in this window. Uses your timezone (${prefs.timezone}).`}
            value={prefs.quietHoursEnabled}
            onChange={(v) => put({ quietHoursEnabled: v })}
          />
          {prefs.quietHoursEnabled ? (
            <Row style={{ alignItems: 'flex-start' }}>
              <View style={{ flex: 1 }}>
                <TimeField label="Starts" value={prefs.quietHoursStart} onChange={(v) => v && put({ quietHoursStart: v })} />
              </View>
              <View style={{ flex: 1 }}>
                <TimeField label="Ends" value={prefs.quietHoursEnd} onChange={(v) => v && put({ quietHoursEnd: v })} />
              </View>
            </Row>
          ) : null}
        </Stack>
      </Card>
      <Card>
        <Stack>
          <Text variant="title">Digest frequency</Text>
          <SelectField
            label="Frequency"
            required
            clearable={false}
            value={prefs.notificationFrequency}
            options={enumOptions(NOTIFICATION_FREQUENCIES)}
            onChange={(v) => put({ notificationFrequency: v as PreferencesInput['notificationFrequency'] })}
            hint="How often the server may create new reminders (still checked every hour). Daily and weekly digests land at 09:00 in your timezone."
          />
          <Text variant="caption" tone="muted">
            Signed in as {user?.email}. Reminders appear under the bell icon. Push notifications to this phone are not available yet because the server has no device-token endpoint.
          </Text>
        </Stack>
      </Card>
    </Screen>
  );
}
