import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router/js-tabs';
import type { ComponentProps } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { premium } from '@/features/auth/premium';
import { useTheme } from '@/theme/ThemeProvider';

type IconName = ComponentProps<typeof Ionicons>['name'];

const TABS: { name: string; title: string; icon: IconName; active: IconName }[] = [
  { name: 'index', title: 'Home', icon: 'home-outline', active: 'home' },
  { name: 'schedule', title: 'My Schedule', icon: 'calendar-outline', active: 'calendar' },
  { name: 'jobs', title: 'Job Tracker', icon: 'briefcase-outline', active: 'briefcase' },
  { name: 'study', title: 'Study', icon: 'school-outline', active: 'school' },
  { name: 'more', title: 'More', icon: 'grid-outline', active: 'grid' },
];

export default function TabsLayout() {
  const { colors, scheme } = useTheme();
  const insets = useSafeAreaInsets();
  const active = scheme === 'dark' ? colors.primary : premium.purple;
  const inactive = scheme === 'dark' ? colors.textMuted : premium.muted;
  const bottom = Math.max(insets.bottom, 8);
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: active,
        tabBarInactiveTintColor: inactive,
        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopColor: scheme === 'dark' ? colors.border : premium.border,
          paddingTop: 4,
          paddingBottom: bottom,
          height: 54 + bottom,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600', marginBottom: 2 },
        sceneStyle: { backgroundColor: scheme === 'dark' ? colors.background : premium.background },
      }}
    >
      {TABS.map((t) => (
        <Tabs.Screen
          key={t.name}
          name={t.name}
          options={{
            title: t.title,
            tabBarButtonTestID: `tab-${t.name}`,
            tabBarIcon: ({ color, focused, size }) => <Ionicons name={focused ? t.active : t.icon} color={color} size={size} />,
          }}
        />
      ))}
    </Tabs>
  );
}
