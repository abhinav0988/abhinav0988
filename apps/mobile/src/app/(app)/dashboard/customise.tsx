import { Stack as RouterStack } from 'expo-router';
import { DashboardWidgetToggles } from '@/features/settings/DashboardWidgetToggles';
import { Card, Text } from '@/ui/primitives';
import { Screen } from '@/ui/Screen';

export default function CustomiseDashboard() {
  return (
    <Screen testID="dashboard-customise">
      <RouterStack.Screen options={{ title: 'Customise dashboard' }} />
      <Text variant="small" tone="muted">
        Turn widgets on or off. Changes save to your account and also apply to the website dashboard.
      </Text>
      <Card>
        <DashboardWidgetToggles />
      </Card>
    </Screen>
  );
}
