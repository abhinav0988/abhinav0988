import { Stack } from 'expo-router';
import { premium } from '@/features/auth/premium';
import { useTheme } from '@/theme/ThemeProvider';

export default function AuthLayout() {
  const { scheme } = useTheme();
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: scheme === 'dark' ? undefined : premium.background },
        animation: 'slide_from_right',
      }}
    />
  );
}
