import { Stack as RouterStack } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { api, ApiError, describeError } from '@/core/api/client';
import { useSession } from '@/core/auth/session';
import { shareTextFile } from '@/core/files';
import { FormError } from '@/features/auth/AuthLayout';
import { REAUTH_ON_WEB } from '@/features/settings/api';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';
import { confirm, notify } from '@/ui/confirm';
import { PasswordField } from '@/ui/fields';
import { Button, Card, Chip, Row, Stack, Text } from '@/ui/primitives';
import { Screen } from '@/ui/Screen';

/** Entities `/me/export?entity=` accepts (server allow-list). */
const CSV_ENTITIES = [
  ['companies', 'Companies'],
  ['applications', 'Applications'],
  ['interviews', 'Interviews'],
  ['study_topics', 'Study topics'],
  ['daily_logs', 'Daily logs'],
  ['targets', 'Targets'],
  ['tasks', 'Tasks'],
  ['notes', 'Notes'],
  ['resources', 'Resources'],
  ['calendar_events', 'Calendar events'],
  ['code_changes', 'Code changes'],
  ['journal_entries', 'Journal'],
  ['weak_points', 'Weak points'],
] as const;

export default function DataSettings() {
  const { colors } = useTheme();
  const user = useSession((s) => s.user);
  const logout = useSession((s) => s.logout);
  const hasPassword = user?.hasPassword ?? true;
  const [exporting, setExporting] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [needsReauth, setNeedsReauth] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const exportJson = async () => {
    setExporting('json');
    try {
      const dump = await api.get<Record<string, unknown[]>>('/me/export', { format: 'json' });
      await shareTextFile('progressstack-export.json', JSON.stringify(dump, null, 2), 'application/json');
    } catch (e) {
      notify('Export failed', describeError(e));
    } finally {
      setExporting(null);
    }
  };

  const exportCsv = async (entity: string) => {
    setExporting(entity);
    try {
      const csv = await api.get<string | null>('/me/export', { entity, format: 'csv' });
      if (!csv) return notify('Nothing to export', 'There are no records of this type yet.');
      await shareTextFile(`${entity}.csv`, String(csv), 'text/csv');
    } catch (e) {
      notify('Export failed', describeError(e));
    } finally {
      setExporting(null);
    }
  };

  const deleteAccount = async () => {
    if (!(await confirm('Delete account?', 'All of your data, files and settings will be permanently deleted. This cannot be undone.', 'Delete account'))) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await api.del('/me', { currentPassword: password || undefined });
      await logout();
    } catch (e) {
      if (e instanceof ApiError && e.code === 'reauth_required') setNeedsReauth(true);
      else if (e instanceof ApiError && e.fields?.currentPassword) setDeleteError(e.fields.currentPassword[0] ?? 'Incorrect password');
      else setDeleteError(describeError(e));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Screen testID="data-settings">
      <RouterStack.Screen options={{ title: 'Data & privacy' }} />
      <Card>
        <Text variant="title">Privacy</Text>
        <Text variant="small" tone="muted">
          There is no public profile. Your applications, study logs and journal are visible only to you.
        </Text>
      </Card>
      <Card>
        <Stack>
          <Text variant="title">Download my data</Text>
          <Text variant="caption" tone="muted">
            A full JSON copy of your records, or one CSV per section. Files open in your phone's share sheet.
          </Text>
          <Button testID="export-json" icon="download-outline" title="Export everything (JSON)" loading={exporting === 'json'} disabled={!!exporting} onPress={exportJson} />
          <Row wrap>
            {CSV_ENTITIES.map(([key, label]) => (
              <Chip key={key} label={exporting === key ? `${label}…` : `${label} CSV`} onPress={exporting ? undefined : () => exportCsv(key)} />
            ))}
          </Row>
        </Stack>
      </Card>
      <Card style={{ borderColor: colors.danger }}>
        <Stack>
          <Text variant="title" tone="danger">
            Danger zone
          </Text>
          <Text variant="caption" tone="muted">
            Deleting your account is permanent and signs you out everywhere.
          </Text>
          {needsReauth && !hasPassword ? <Text variant="small">{REAUTH_ON_WEB}</Text> : null}
          {hasPassword ? (
            <PasswordField label="Current password" value={password} onChangeText={setPassword} autoComplete="current-password" hint="Required to confirm" />
          ) : (
            <Text variant="small" tone="muted">
              You need to have signed in with your connected account in the last 10 minutes.
            </Text>
          )}
          <FormError message={deleteError} />
          <View style={{ marginTop: space.sm }}>
            <Button testID="delete-account" variant="danger" icon="trash-outline" title="Delete my account" loading={deleting} disabled={hasPassword && !password} onPress={deleteAccount} />
          </View>
        </Stack>
      </Card>
    </Screen>
  );
}
