import { JOB_TYPES, LANGUAGES, WORK_MODES, type PreferencesInput } from '@progressstack/shared';
import { Stack as RouterStack } from 'expo-router';
import { useState } from 'react';
import { labelOf } from '@/core/format';
import { useSession } from '@/core/auth/session';
import { enumOptions } from '@/features/resources/form';
import { useSavePreferences } from '@/features/settings/api';
import { DashboardWidgetToggles } from '@/features/settings/DashboardWidgetToggles';
import { notify } from '@/ui/confirm';
import { SelectField, TextField } from '@/ui/fields';
import { Button, Card, Stack, Text } from '@/ui/primitives';
import { Screen } from '@/ui/Screen';
import { LoadingState } from '@/ui/states';

function timezones(): string[] {
  try {
    const all = (Intl as unknown as { supportedValuesOf?: (k: string) => string[] }).supportedValuesOf?.('timeZone');
    if (all?.length) return all;
  } catch {
    // Older Hermes builds lack Intl.supportedValuesOf.
  }
  return ['UTC', 'Asia/Kolkata', 'Asia/Dubai', 'Asia/Singapore', 'Asia/Tokyo', 'Australia/Sydney', 'Europe/London', 'Europe/Berlin', 'America/New_York', 'America/Chicago', 'America/Los_Angeles'];
}

const DATE_FORMATS = ['dd MMM yyyy', 'dd/MM/yyyy', 'MM/dd/yyyy', 'yyyy-MM-dd'];
const STUDY_GOALS = [60, 120, 180, 240, 300, 360, 480];

export default function PreferenceSettings() {
  const prefs = useSession((s) => s.preferences);
  const save = useSavePreferences();
  const [defaults, setDefaults] = useState<Record<string, string>>(() => ({ ...(prefs?.applicationDefaults ?? {}) }) as Record<string, string>);
  if (!prefs) return <LoadingState />;
  const put = (input: PreferencesInput) => save.mutate(input);
  const tzList = timezones();
  const tzOptions = (tzList.includes(prefs.timezone) ? tzList : [prefs.timezone, ...tzList]).map((z) => ({ value: z, label: z }));

  return (
    <Screen testID="preference-settings">
      <RouterStack.Screen options={{ title: 'Preferences' }} />
      <Card>
        <Stack>
          <Text variant="title">Language & region</Text>
          <SelectField
            label="Language"
            required
            clearable={false}
            value={prefs.language ?? 'en'}
            options={LANGUAGES.map((l) => ({ value: l, label: labelOf(l) }))}
            onChange={(v) => put({ language: v as PreferencesInput['language'] })}
            hint="Stored on your account; the app interface is English for now."
          />
          <SelectField label="Time zone" required clearable={false} value={prefs.timezone} options={tzOptions} onChange={(v) => put({ timezone: v })} hint="Used for today, reminders and quiet hours." />
          <SelectField
            label="Date format"
            required
            clearable={false}
            value={prefs.dateFormat ?? 'dd MMM yyyy'}
            options={DATE_FORMATS.map((f) => ({ value: f, label: f }))}
            onChange={(v) => put({ dateFormat: v })}
            hint="Used on the website. The app shows dates in a short, phone-friendly format."
          />
          <SelectField
            label="Time format"
            required
            clearable={false}
            value={prefs.timeFormat ?? '12h'}
            options={[
              { value: '12h', label: '12-hour' },
              { value: '24h', label: '24-hour' },
            ]}
            onChange={(v) => put({ timeFormat: v as '12h' | '24h' })}
          />
          <SelectField
            label="Week starts on"
            required
            clearable={false}
            value={prefs.weekStart}
            options={[
              { value: 'monday', label: 'Monday' },
              { value: 'sunday', label: 'Sunday' },
            ]}
            onChange={(v) => put({ weekStart: v as 'monday' | 'sunday' })}
          />
        </Stack>
      </Card>
      <Card>
        <Stack>
          <Text variant="title">Application defaults</Text>
          <Text variant="caption" tone="muted">
            Pre-filled when you add a new application.
          </Text>
          <SelectField label="Job type" value={defaults.jobType ?? ''} options={enumOptions(JOB_TYPES)} onChange={(v) => setDefaults({ ...defaults, jobType: v })} placeholder="None" />
          <SelectField label="Work mode" value={defaults.workMode ?? ''} options={enumOptions(WORK_MODES)} onChange={(v) => setDefaults({ ...defaults, workMode: v })} placeholder="None" />
          <TextField label="Location" value={defaults.location ?? ''} onChangeText={(v) => setDefaults({ ...defaults, location: v })} placeholder="e.g. Bangalore" maxLength={100} />
          <TextField label="Expected CTC" value={defaults.expectedCtc ?? ''} onChangeText={(v) => setDefaults({ ...defaults, expectedCtc: v })} placeholder="e.g. 8 - 12 LPA" maxLength={50} />
          <Button
            testID="preferences-save-defaults"
            title="Save defaults"
            loading={save.isPending}
            onPress={() =>
              save.mutate(
                { applicationDefaults: { jobType: defaults.jobType || undefined, workMode: defaults.workMode || undefined, location: defaults.location || undefined, expectedCtc: defaults.expectedCtc || undefined } },
                { onSuccess: () => notify('Preferences saved') },
              )
            }
          />
        </Stack>
      </Card>
      <Card>
        <Text variant="title">Dashboard</Text>
        <Text variant="caption" tone="muted">
          Choose the widgets shown on Home and the website dashboard.
        </Text>
        <DashboardWidgetToggles />
      </Card>
      <Card>
        <Stack>
          <Text variant="title">Study plan</Text>
          <SelectField
            label="Daily study goal"
            required
            clearable={false}
            value={String(prefs.dailyStudyGoalMin)}
            options={(STUDY_GOALS.includes(prefs.dailyStudyGoalMin) ? STUDY_GOALS : [prefs.dailyStudyGoalMin, ...STUDY_GOALS]).map((m) => ({ value: String(m), label: `${m / 60} hours` }))}
            onChange={(v) => put({ dailyStudyGoalMin: Number(v) })}
            hint="Used by the Study tab and the dashboard study goal ring."
          />
        </Stack>
      </Card>
      <Card>
        <Text variant="title">Privacy</Text>
        <Text variant="small" tone="muted">
          Your data stays private to your account. Public profiles and activity status are not offered in this release.
        </Text>
      </Card>
    </Screen>
  );
}
