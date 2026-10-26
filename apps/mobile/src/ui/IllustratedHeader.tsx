import { View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { PREMIUM } from '@/theme/premium';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { artworkCategory } from './artworkCategory';
import { illustrationArtwork } from './illustrationArtwork';
import { Text } from './primitives';

/** Premium module hero used above list/detail content. Soft lavender wash + illustration. */
export function IllustratedHeader({ title, category, subtitle }: { title: string; category: string; subtitle?: string }) {
  const { colors, scheme } = useTheme();
  const key = artworkCategory(category);
  const bg = scheme === 'dark' ? colors.card : PREMIUM.softLavender;
  const border = scheme === 'dark' ? colors.border : PREMIUM.border;
  return (
    <View
      style={{
        minHeight: 120,
        borderRadius: radius.xl,
        borderWidth: 1,
        borderColor: border,
        backgroundColor: bg,
        padding: space.lg,
        justifyContent: 'center',
        overflow: 'hidden',
        shadowColor: PREMIUM.navy,
        shadowOpacity: scheme === 'dark' ? 0 : 0.05,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 4 },
        elevation: scheme === 'dark' ? 0 : 2,
      }}
    >
      <View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{ position: 'absolute', right: -36, bottom: -2, width: 200, height: 120, opacity: scheme === 'dark' ? 0.32 : 0.95 }}
      >
        <SvgXml xml={illustrationArtwork[key] ?? illustrationArtwork.dashboard} width="100%" height="100%" />
      </View>
      <View style={{ maxWidth: '62%', gap: 6, zIndex: 1 }}>
        <Text weight="800" accessibilityRole="header" style={{ fontSize: 24, letterSpacing: -0.4, color: colors.text }}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="small" tone="muted" style={{ lineHeight: 18 }}>
            {subtitle}
          </Text>
        ) : null}
      </View>
    </View>
  );
}
