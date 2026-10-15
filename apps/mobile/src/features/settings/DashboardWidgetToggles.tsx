import { View } from 'react-native';
import { useSession } from '@/core/auth/session';
import { DASHBOARD_WIDGETS } from '@/features/dashboard/types';
import { SwitchField } from '@/ui/fields';
import { Divider } from '@/ui/primitives';
import { useSavePreferences } from './api';

/** Same `dashboardWidgets` map the website's dashboard preferences edit; hidden widgets are hidden on both clients. */
export function DashboardWidgetToggles() {
  const prefs = useSession((s) => s.preferences);
  const save = useSavePreferences();
  if (!prefs) return null;
  const widgets = prefs.dashboardWidgets ?? {};
  return (
    <View>
      {DASHBOARD_WIDGETS.map((w, i) => (
        <View key={w.key}>
          {i ? <Divider /> : null}
          <SwitchField
            label={w.label}
            hint={w.key === 'studyGoal' ? `Daily study goal: ${prefs.dailyStudyGoalMin / 60} hours` : undefined}
            value={widgets[w.key] !== false}
            onChange={(v) => save.mutate({ dashboardWidgets: { ...widgets, [w.key]: v } })}
          />
        </View>
      ))}
    </View>
  );
}
