import { useRouter, type Href } from 'expo-router';
import { Pressable, View } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { Card, Icon, Text, type IconName } from '@/ui/primitives';

export interface HubLink {
  label: string;
  description?: string;
  icon: IconName;
  href: Href;
  testID?: string;
}

/** Grouped navigation list used by the Job Tracker, Study and More tabs. */
export function HubList({ title, links }: { title?: string; links: HubLink[] }) {
  const router = useRouter();
  const { colors } = useTheme();
  return (
    <View style={{ gap: space.sm }}>
      {title ? (
        <Text variant="caption" weight="700" tone="muted" style={{ textTransform: 'uppercase', letterSpacing: 0.6, marginTop: space.sm }}>
          {title}
        </Text>
      ) : null}
      <Card style={{ padding: 0, overflow: 'hidden' }}>
        {links.map((l, i) => (
          <Pressable
            key={l.label}
            testID={l.testID}
            accessibilityRole="button"
            accessibilityLabel={l.label}
            accessibilityHint={l.description}
            onPress={() => router.push(l.href)}
            style={({ pressed }) => ({
              flexDirection: 'row',
              alignItems: 'center',
              gap: space.md,
              minHeight: 60,
              paddingHorizontal: space.lg,
              paddingVertical: space.sm,
              borderTopWidth: i ? 1 : 0,
              borderTopColor: colors.border,
              backgroundColor: pressed ? colors.muted : 'transparent',
            })}
          >
            <View style={{ width: 36, height: 36, borderRadius: radius.md, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name={l.icon} size={19} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text weight="600">{l.label}</Text>
              {l.description ? (
                <Text variant="caption" tone="muted" numberOfLines={1}>
                  {l.description}
                </Text>
              ) : null}
            </View>
            <Icon name="chevron-forward" size={18} />
          </Pressable>
        ))}
      </Card>
    </View>
  );
}
