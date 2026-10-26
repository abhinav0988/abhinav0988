import { useCareNotifications } from '@/features/selfCare/notifications';
import '@/features/resources/registry';
import { QueryClientProvider } from '@tanstack/react-query';
import { SplashScreen, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { LogBox, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { queryClient, wireQueryEnvironment } from '@/core/api/queryClient';
import { useSession } from '@/core/auth/session';
import { usePreferenceSync } from '@/features/settings/usePreferenceSync';
import { useAppearance } from '@/theme/appearance';
import { ThemeProvider, useTheme } from '@/theme/ThemeProvider';
import { OfflineBanner } from '@/ui/states';

/**
 * Selective LogBox filters only — do not blanket-suppress.
 * Keep actionable warnings visible in the LogBox UI; ignore verified-benign Expo/RN noise
 * that previously collapsed into a bottom toast covering tabs/FABs (FP-007).
 */
if (__DEV__) {
  LogBox.ignoreLogs([
    'SafeAreaView has been deprecated',
    'Require cycle:',
    'Non-serializable values were found in the navigation state',
    'Sending `onAnimatedValueUpdate` with no listeners registered',
    'ViewPropTypes will be removed',
  ]);
}

SplashScreen.preventAutoHideAsync().catch(() => {});
wireQueryEnvironment();

function RootStack() {
  const status = useSession((s) => s.status);
  const { colors, scheme } = useTheme();
  usePreferenceSync();
  useCareNotifications();
  useEffect(() => {
    SystemUI.setBackgroundColorAsync(colors.background).catch(() => {});
  }, [colors.background]);
  if (status === 'loading') return <View style={{ flex: 1, backgroundColor: colors.background }} />;
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
        <Stack.Protected guard={status === 'signedIn'}>
          <Stack.Screen name="(app)" />
        </Stack.Protected>
        <Stack.Protected guard={status !== 'signedIn'}>
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
      </Stack>
      <OfflineBanner />
    </View>
  );
}

export default function RootLayout() {
  const hydrated = useAppearance((s) => s.hydrated);
  const status = useSession((s) => s.status);
  useEffect(() => {
    useAppearance.getState().hydrate();
    useSession.getState().bootstrap();
  }, []);
  useEffect(() => {
    if (hydrated && status !== 'loading') SplashScreen.hideAsync().catch(() => {});
  }, [hydrated, status]);
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <RootStack />
        </ThemeProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
