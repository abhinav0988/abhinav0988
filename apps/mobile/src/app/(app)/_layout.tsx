import { Stack } from 'expo-router';
import { useTheme } from '@/theme/ThemeProvider';

/** A deep link that cold-starts the app still gets the tabs underneath it, so Back and the header Up button work. */
export const unstable_settings = { initialRouteName: '(tabs)' };

export default function AppLayout() {
  const { colors } = useTheme();
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.card },
        headerTintColor: colors.text,
        headerTitleStyle: { fontWeight: '700' },
        headerShadowVisible: false,
        contentStyle: { backgroundColor: colors.background },
        headerBackButtonDisplayMode: 'minimal',
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="study" options={{ headerShown: false }} />
    </Stack>
  );
}
