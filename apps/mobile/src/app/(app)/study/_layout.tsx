import { Stack } from 'expo-router';
import { useTheme } from '@/theme/ThemeProvider';

const TITLES: Record<string, string> = {
  topics: 'Study Topics',
  topic: 'Topic Details',
  task: 'Add Study Task',
  timer: 'Study Timer',
  notes: 'Study Notes',
  practice: 'Practice Test',
  progress: 'Progress & Goals',
  board: 'Task board',
  productivity: 'Weekly productivity',
};

/** Nested study routes use the native stack back control (same as Settings / resources). */
export default function StudyLayout() {
  const { colors } = useTheme();
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.card },
        headerTintColor: colors.text,
        headerTitleStyle: { fontWeight: '700' },
        headerShadowVisible: false,
        headerBackButtonDisplayMode: 'minimal',
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      {Object.entries(TITLES).map(([name, title]) => (
        <Stack.Screen key={name} name={name} options={{ title }} />
      ))}
    </Stack>
  );
}
