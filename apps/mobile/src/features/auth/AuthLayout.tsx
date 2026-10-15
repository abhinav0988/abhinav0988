import type { ReactNode } from 'react';
import { View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { illustrationArtwork } from '@/ui/illustrationArtwork';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { Screen } from '@/ui/Screen';
import { Icon, Stack, Text } from '@/ui/primitives';

export function BrandMark({ size = 56 }: { size?: number }) {
  const { colors } = useTheme();
  return (
    <View
      accessibilityLabel="ProgressStack"
      style={{ width: size, height: size, borderRadius: radius.lg, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}
    >
      <Icon name="layers" size={size * 0.55} color={colors.onPrimary} />
    </View>
  );
}

export function AuthLayout({ title, subtitle, children, testID }: { title: string; subtitle?: string; children: ReactNode; testID?: string }) {
  return (
    <Screen topInset testID={testID} contentStyle={{ paddingTop: space.xxl * 2, maxWidth: 520, width: '100%', alignSelf: 'center' }}>
      <Stack gap={space.sm} style={{ alignItems: 'center', marginBottom: space.lg }}>
        <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ width: '100%', height: 110, marginBottom: space.sm }}>
          <SvgXml xml={illustrationArtwork.dashboard} width="100%" height="100%" />
        </View>
        <BrandMark />
        <Text variant="display" center accessibilityRole="header">
          {title}
        </Text>
        {subtitle ? (
          <Text tone="muted" center>
            {subtitle}
          </Text>
        ) : null}
      </Stack>
      {children}
    </Screen>
  );
}

export function FormError({ message }: { message: string | null }) {
  const { colors } = useTheme();
  if (!message) return null;
  return (
    <View accessibilityRole="alert" style={{ backgroundColor: colors.dangerSoft, borderRadius: radius.md, padding: space.md }}>
      <Text variant="small" tone="danger">
        {message}
      </Text>
    </View>
  );
}
