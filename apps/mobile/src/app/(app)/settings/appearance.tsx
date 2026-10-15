import { DENSITIES, FONT_SIZES, SIDEBAR_STYLES, type PreferencesInput } from '@progressstack/shared';
import { Stack as RouterStack } from 'expo-router';
import { Pressable, View } from 'react-native';
import { labelOf } from '@/core/format';
import { useSession } from '@/core/auth/session';
import { useSavePreferences } from '@/features/settings/api';
import { useTheme } from '@/theme/ThemeProvider';
import { ACCENTS, radius, space, type AccentName } from '@/theme/tokens';
import { SelectField, SwitchField } from '@/ui/fields';
import { Card, Divider, Icon, Row, Stack, Text, type IconName } from '@/ui/primitives';
import { Screen } from '@/ui/Screen';
import { LoadingState } from '@/ui/states';

const THEMES: { value: 'light' | 'dark' | 'system'; label: string; note: string; icon: IconName }[] = [
  { value: 'light', label: 'Light', note: 'Clean and bright', icon: 'sunny-outline' },
  { value: 'dark', label: 'Dark', note: 'Easy in low light', icon: 'moon-outline' },
  { value: 'system', label: 'System', note: 'Follow the device', icon: 'phone-portrait-outline' },
];

function Choice({ selected, label, note, icon, onPress }: { selected: boolean; label: string; note: string; icon: IconName; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={`${label} theme`}
      onPress={onPress}
      style={{
        flex: 1,
        minHeight: 96,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 4,
        padding: space.sm,
        borderRadius: radius.md,
        borderWidth: selected ? 2 : 1,
        borderColor: selected ? colors.primary : colors.border,
        backgroundColor: selected ? colors.primarySoft : 'transparent',
      }}
    >
      <Icon name={icon} size={24} color={colors.primary} />
      <Text weight="700" variant="small">
        {label}
      </Text>
      <Text variant="caption" tone="muted" center>
        {note}
      </Text>
    </Pressable>
  );
}

/** Saved to the account (same fields as the website); the theme provider applies them immediately via preference sync. */
export default function AppearanceSettings() {
  const prefs = useSession((s) => s.preferences);
  const save = useSavePreferences();
  if (!prefs) return <LoadingState />;
  const put = (input: PreferencesInput) => save.mutate(input);

  return (
    <Screen testID="appearance-settings">
      <RouterStack.Screen options={{ title: 'Appearance' }} />
      <Card>
        <Text variant="title">Theme</Text>
        <Row style={{ marginTop: space.md }}>
          {THEMES.map((t) => (
            <Choice key={t.value} selected={prefs.theme === t.value} label={t.label} note={t.note} icon={t.icon} onPress={() => put({ theme: t.value })} />
          ))}
        </Row>
      </Card>
      <Card>
        <Text variant="title">Primary colour</Text>
        <Row wrap gap={space.md} style={{ marginTop: space.md }}>
          {(Object.keys(ACCENTS) as AccentName[]).map((c) => (
            <Pressable
              key={c}
              accessibilityRole="radio"
              accessibilityState={{ selected: prefs.primaryColor === c }}
              accessibilityLabel={`Primary colour ${c}`}
              testID={`accent-${c}`}
              onPress={() => put({ primaryColor: c })}
              style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: ACCENTS[c].primary, alignItems: 'center', justifyContent: 'center' }}
            >
              {prefs.primaryColor === c ? <Icon name="checkmark" color="#FFFFFF" size={22} /> : null}
            </Pressable>
          ))}
        </Row>
      </Card>
      <Card>
        <Stack>
          <SelectField
            label="Font size"
            required
            clearable={false}
            value={prefs.fontSize}
            options={FONT_SIZES.map((f) => ({ value: f, label: labelOf(f) }))}
            onChange={(v) => put({ fontSize: v as PreferencesInput['fontSize'] })}
            hint="Applied on top of your phone's text size setting."
          />
          <Divider />
          <SwitchField label="Reduce motion" hint="Turns off loading shimmer and other animations." value={prefs.reduceMotion} onChange={(v) => put({ reduceMotion: v })} />
          <Divider />
          <SwitchField label="High contrast" hint="Stronger text and borders for readability." value={prefs.highContrast} onChange={(v) => put({ highContrast: v })} />
        </Stack>
      </Card>
      <Card>
        <Stack>
          <Text variant="title">Website layout</Text>
          <Text variant="caption" tone="muted">
            These only change the website. The app always uses a phone layout.
          </Text>
          <SelectField
            label="Density"
            required
            clearable={false}
            value={prefs.density}
            options={DENSITIES.map((d) => ({ value: d, label: labelOf(d) }))}
            onChange={(v) => put({ density: v as PreferencesInput['density'] })}
          />
          <SelectField
            label="Sidebar style"
            required
            clearable={false}
            value={prefs.sidebarStyle}
            options={SIDEBAR_STYLES.map((d) => ({ value: d, label: labelOf(d) }))}
            onChange={(v) => put({ sidebarStyle: v as PreferencesInput['sidebarStyle'] })}
          />
        </Stack>
      </Card>
      <View />
    </Screen>
  );
}
