import { useRouter } from 'expo-router';
import { useState } from 'react';
import { FlatList, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BrandMark } from '@/features/auth/AuthLayout';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';
import { Button, Icon, Stack, Text, type IconName } from '@/ui/primitives';

const SLIDES: { icon: IconName; title: string; body: string }[] = [
  { icon: 'briefcase-outline', title: 'Track every application', body: 'Companies, applications, interviews and documents in one pipeline, synced with the website.' },
  { icon: 'calendar-outline', title: 'Plan your day', body: 'My Schedule turns study plans, routines and workouts into a timeline you can start, pause and complete.' },
  { icon: 'school-outline', title: 'Study with intent', body: 'Topics, daily logs, notes and weak points connect so every interview teaches you something.' },
  { icon: 'trending-up-outline', title: 'See your progress', body: 'Analytics, goals and salary intelligence built from your own data, never invented numbers.' },
];

export default function Welcome() {
  const router = useRouter();
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [index, setIndex] = useState(0);
  return (
    <View testID="welcome-screen" style={{ flex: 1, backgroundColor: colors.background, paddingTop: insets.top + space.xxl, paddingBottom: insets.bottom + space.xl }}>
      <Stack gap={space.sm} style={{ alignItems: 'center' }}>
        <BrandMark size={64} />
        <Text variant="display">ProgressStack</Text>
      </Stack>
      <FlatList
        data={SLIDES}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(s) => s.title}
        onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
        renderItem={({ item }) => (
          <View style={{ width, padding: space.xl, justifyContent: 'center', alignItems: 'center', gap: space.md }}>
            <View style={{ width: 120, height: 120, borderRadius: 60, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name={item.icon} size={56} color={colors.primary} />
            </View>
            <Text variant="heading" center>
              {item.title}
            </Text>
            <Text tone="muted" center style={{ maxWidth: 360 }}>
              {item.body}
            </Text>
          </View>
        )}
      />
      <View accessible accessibilityLabel={`Slide ${index + 1} of ${SLIDES.length}`} style={{ flexDirection: 'row', gap: 6, justifyContent: 'center', marginBottom: space.lg }}>
        {SLIDES.map((s, i) => (
          <View key={s.title} style={{ width: i === index ? 22 : 8, height: 8, borderRadius: 4, backgroundColor: i === index ? colors.primary : colors.border }} />
        ))}
      </View>
      <Stack style={{ paddingHorizontal: space.xl }}>
        <Button title="Create account" testID="welcome-signup" onPress={() => router.push('/signup')} />
        <Button title="Sign in" variant="ghost" testID="welcome-login" onPress={() => router.push('/login')} />
      </Stack>
    </View>
  );
}
