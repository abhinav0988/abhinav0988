import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps, ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text as RNText,
  View,
  type PressableProps,
  type StyleProp,
  type TextProps as RNTextProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PREMIUM } from '@/theme/premium';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space, TOUCH, typeScale } from '@/theme/tokens';
import { Gradient } from '@/ui/Gradient';

export type IconName = ComponentProps<typeof Ionicons>['name'];

type Variant = keyof typeof typeScale;
type Tone = 'default' | 'muted' | 'faint' | 'primary' | 'danger' | 'success' | 'warning' | 'onPrimary';

export interface TextProps extends RNTextProps {
  variant?: Variant;
  tone?: Tone;
  weight?: '400' | '500' | '600' | '700' | '800';
  center?: boolean;
}

export function Text({ variant = 'body', tone = 'default', weight, center, style, ...rest }: TextProps) {
  const { colors, fontScale } = useTheme();
  const color = {
    default: colors.text,
    muted: colors.textMuted,
    faint: colors.textFaint,
    primary: colors.primaryText,
    danger: colors.danger,
    success: colors.success,
    warning: colors.warning,
    onPrimary: colors.onPrimary,
  }[tone];
  const size = typeScale[variant] * fontScale;
  const defaultWeight = variant === 'display' || variant === 'heading' ? '700' : variant === 'title' ? '600' : '400';
  return (
    <RNText
      maxFontSizeMultiplier={1.6}
      style={[{ color, fontSize: size, lineHeight: Math.round(size * 1.35), fontWeight: weight ?? defaultWeight }, center && { textAlign: 'center' }, style]}
      {...rest}
    />
  );
}

export function Icon({ name, size = 20, color, style }: { name: IconName; size?: number; color?: string; style?: StyleProp<TextStyle> }) {
  const { colors } = useTheme();
  return <Ionicons name={name} size={size} color={color ?? colors.textMuted} style={style} />;
}

export function Card({ children, style, onPress, accessibilityLabel, testID }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; accessibilityLabel?: string; testID?: string }) {
  const { colors, scheme } = useTheme();
  const base: ViewStyle = {
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space.lg,
    shadowColor: scheme === 'dark' ? '#000' : PREMIUM.navy,
    shadowOpacity: scheme === 'dark' ? 0.25 : 0.06,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  };
  if (!onPress) return <View testID={testID} style={[base, style]}>{children}</View>;
  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [base, pressed && { opacity: 0.9, transform: [{ scale: 0.985 }] }, style]}
    >
      {children}
    </Pressable>
  );
}

export function Row({ children, gap = space.sm, style, wrap }: { children: ReactNode; gap?: number; style?: StyleProp<ViewStyle>; wrap?: boolean }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, wrap && { flexWrap: 'wrap' }, style]}>{children}</View>;
}

export function Stack({ children, gap = space.md, style }: { children: ReactNode; gap?: number; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ gap }, style]}>{children}</View>;
}

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

export interface ButtonProps extends Omit<PressableProps, 'children' | 'style'> {
  title: string;
  variant?: ButtonVariant;
  icon?: IconName;
  loading?: boolean;
  small?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function Button({ title, variant = 'primary', icon, loading, small, disabled, style, ...rest }: ButtonProps) {
  const { colors } = useTheme();
  const palette = {
    primary: { bg: colors.primary, fg: colors.onPrimary, border: colors.primary },
    secondary: { bg: colors.card, fg: colors.primaryText, border: colors.border },
    ghost: { bg: 'transparent', fg: colors.text, border: colors.border },
    danger: { bg: colors.danger, fg: '#FFFFFF', border: colors.danger },
  }[variant];
  const isDisabled = disabled || loading;
  const shell: ViewStyle = {
    height: small ? 40 : 52,
    paddingHorizontal: small ? space.md : space.lg,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    overflow: 'hidden',
    backgroundColor: variant === 'primary' ? 'transparent' : palette.bg,
    borderWidth: variant === 'primary' ? 0 : 1.5,
    borderColor: palette.border,
  };
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: !!isDisabled, busy: !!loading }}
      disabled={isDisabled}
      style={({ pressed }) => [
        shell,
        { opacity: isDisabled ? 0.55 : pressed ? 0.9 : 1, transform: [{ scale: pressed && !isDisabled ? 0.98 : 1 }] },
        style,
      ]}
      {...rest}
    >
      {variant === 'primary' ? (
        <Gradient colors={PREMIUM.gradient} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={StyleSheet.absoluteFill} />
      ) : null}
      {loading ? <ActivityIndicator color={palette.fg} /> : icon ? <Ionicons name={icon} size={small ? 16 : 18} color={palette.fg} /> : null}
      <Text weight="700" variant={small ? 'small' : 'body'} numberOfLines={1} style={{ color: palette.fg }}>
        {title}
      </Text>
    </Pressable>
  );
}

export function IconButton({ icon, label, onPress, color, size = 22, testID }: { icon: IconName; label: string; onPress: () => void; color?: string; size?: number; testID?: string }) {
  const { colors } = useTheme();
  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      style={({ pressed }) => ({ width: TOUCH, height: TOUCH, alignItems: 'center', justifyContent: 'center', borderRadius: radius.pill, opacity: pressed ? 0.6 : 1 })}
    >
      <Ionicons name={icon} size={size} color={color ?? colors.text} />
    </Pressable>
  );
}

export function Chip({ label, selected, onPress, color, testID }: { label: string; selected?: boolean; onPress?: () => void; color?: string; testID?: string }) {
  const { colors } = useTheme();
  const selectedBg = selected ? color ?? colors.primary : colors.card;
  const fg = selected ? colors.onPrimary : color ?? colors.text;
  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityState={{ selected: !!selected }}
      style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1, alignSelf: 'flex-start' })}
    >
      <View
        style={{
          minHeight: 40,
          paddingHorizontal: 14,
          paddingVertical: 8,
          borderRadius: 14,
          justifyContent: 'center',
          alignItems: 'center',
          backgroundColor: selectedBg,
          borderWidth: selected ? 0 : 1.5,
          borderColor: colors.border,
        }}
      >
        <Text variant="small" weight={selected ? '700' : '600'} numberOfLines={1} style={{ color: fg }}>
          {label}
        </Text>
      </View>
    </Pressable>
  );
}

export type BadgeTone = 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'info';

export function Badge({ label, tone = 'neutral', color }: { label: string; tone?: BadgeTone; color?: string }) {
  const { colors } = useTheme();
  const map = {
    neutral: [colors.muted, colors.textMuted],
    primary: [colors.primarySoft, colors.primaryText],
    success: [colors.successSoft, colors.success],
    warning: [colors.warningSoft, colors.warning],
    danger: [colors.dangerSoft, colors.danger],
    info: [colors.infoSoft, colors.info],
  } as const;
  const [bg, fg] = color ? [`${color}22`, color] : map[tone];
  return (
    <View style={{ alignSelf: 'flex-start', backgroundColor: bg, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 3 }}>
      <Text variant="caption" weight="600" style={{ color: fg }} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

export function ProgressBar({ value, color, height = 8, label }: { value: number; color?: string; height?: number; label?: string }) {
  const { colors } = useTheme();
  const v = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0));
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(v) }}
      style={{ height, borderRadius: height, backgroundColor: colors.muted, overflow: 'hidden' }}
    >
      <View style={{ width: `${v}%`, height, borderRadius: height, backgroundColor: color ?? colors.primary }} />
    </View>
  );
}

export function Divider() {
  const { colors } = useTheme();
  return <View style={{ height: 1, backgroundColor: colors.border }} />;
}

export function Dot({ color, size = 10 }: { color: string; size?: number }) {
  return <View style={{ width: size, height: size, borderRadius: size, backgroundColor: color }} />;
}

export function SectionHeader({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <Row style={{ justifyContent: 'space-between', marginTop: space.sm }}>
      <Text variant="title" accessibilityRole="header" style={{ flex: 1 }}>
        {title}
      </Text>
      {action && onAction ? (
        <Pressable onPress={onAction} accessibilityRole="button" hitSlop={10}>
          <Text variant="small" tone="primary" weight="600">
            {action}
          </Text>
        </Pressable>
      ) : null}
    </Row>
  );
}

/** Place directly inside a wrapping row. `alignSelf: 'stretch'` matters: under `Row`'s centred alignment Yoga inflates the card height on Android. */
export function StatCard({ label, value, hint, icon, color, onPress, testID }: { label: string; value: string | number; hint?: string; icon?: IconName; color?: string; onPress?: () => void; testID?: string }) {
  const { colors } = useTheme();
  const accent = color ?? colors.primary;
  return (
    <Card testID={testID} style={{ flex: 1, minWidth: 140, alignSelf: 'stretch', padding: space.md, gap: 6 }} onPress={onPress} accessibilityLabel={`${label}: ${value}`}>
      <Row gap={8}>
        {icon ? (
          <View style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: `${accent}18`, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name={icon} size={18} color={accent} />
          </View>
        ) : null}
        <Text variant="caption" tone="muted" style={{ flex: 1 }} numberOfLines={2}>
          {label}
        </Text>
      </Row>
      <Text weight="800" style={{ fontSize: 24, letterSpacing: -0.4, color: colors.text }}>
        {value}
      </Text>
      {hint ? (
        <Text variant="caption" tone="muted" numberOfLines={1}>
          {hint}
        </Text>
      ) : null}
    </Card>
  );
}

export function Fab({ onPress, label, icon = 'add', testID }: { onPress: () => void; label: string; icon?: IconName; testID?: string }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => ({
        position: 'absolute',
        right: space.xl,
        // Stack screens hide the main tab bar; clear the gesture/home inset only.
        bottom: Math.max(insets.bottom, 8) + 16,
        width: 58,
        height: 58,
        borderRadius: 29,
        overflow: 'hidden',
        alignItems: 'center',
        justifyContent: 'center',
        elevation: 6,
        shadowColor: PREMIUM.navy,
        shadowOpacity: 0.22,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: 4 },
        opacity: pressed ? 0.9 : 1,
        transform: [{ scale: pressed ? 0.96 : 1 }],
      })}
    >
      <Gradient colors={PREMIUM.gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <Ionicons name={icon} size={28} color={colors.onPrimary} />
    </Pressable>
  );
}

export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  const { colors } = useTheme();
  return (
    <View accessibilityRole="tablist" style={{ flexDirection: 'row', backgroundColor: colors.muted, borderRadius: radius.md, padding: 3 }}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(o.value)}
            style={{ flex: 1, minHeight: TOUCH, paddingVertical: space.sm, paddingHorizontal: space.xs, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center', backgroundColor: active ? colors.card : 'transparent' }}
          >
            <Text variant="small" weight={active ? '700' : '500'} tone={active ? 'primary' : 'muted'} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
