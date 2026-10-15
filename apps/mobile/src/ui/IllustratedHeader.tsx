import { View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { Text } from './primitives';
import { illustrationArtwork } from './illustrationArtwork';
import { artworkCategory } from './artworkCategory';

/** Compact decoration above existing content. No touch interception or data dependencies. */
export function IllustratedHeader({ title, category, subtitle }: { title: string; category: string; subtitle?: string }) {
  const { colors, scheme } = useTheme();
  const key = artworkCategory(category);
  return (
    <View style={{ minHeight: 108, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, padding: space.lg, justifyContent: 'center', overflow: 'hidden' }}>
      <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ position: 'absolute', right: -45, bottom: 0, width: 230, height: 108, opacity: scheme === 'dark' ? 0.28 : 0.5 }}>
        <SvgXml xml={illustrationArtwork[key] ?? illustrationArtwork.dashboard} width="100%" height="100%" />
      </View>
      <View style={{ maxWidth: '58%', gap: space.xs }}>
        <Text variant="heading" accessibilityRole="header">{title}</Text>
        {subtitle ? <Text variant="small" tone="muted">{subtitle}</Text> : null}
      </View>
    </View>
  );
}
