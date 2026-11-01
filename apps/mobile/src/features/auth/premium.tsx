import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps, ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SvgXml } from 'react-native-svg';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { PREMIUM } from '@/theme/premium';
import { Gradient } from '@/ui/Gradient';
import { illustrationArtwork } from '@/ui/illustrationArtwork';
import { Text } from '@/ui/primitives';

/** @deprecated Prefer `PREMIUM` from `@/theme/premium` — kept for auth screen imports. */
export const premium = PREMIUM;

const envelopeArt = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 220" fill="none">
  <circle cx="260" cy="40" r="28" fill="#EEF0FF"/>
  <circle cx="48" cy="170" r="22" fill="#E0E7FF"/>
  <rect x="70" y="60" width="180" height="120" rx="18" fill="#FFFFFF" stroke="#C7D2FE" stroke-width="3"/>
  <path d="M70 78 L160 140 L250 78" stroke="#818CF8" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M88 156 L130 118" stroke="#A5B4FC" stroke-width="2.5" stroke-linecap="round"/>
  <path d="M232 156 L190 118" stroke="#A5B4FC" stroke-width="2.5" stroke-linecap="round"/>
  <circle cx="250" cy="150" r="18" fill="#345CFF"/>
  <path d="M242 150 L248 156 L260 142" stroke="#fff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

const lockArt = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 220" fill="none">
  <circle cx="160" cy="118" r="70" fill="#EEF0FF"/>
  <circle cx="160" cy="118" r="54" fill="#345CFF"/>
  <rect x="132" y="112" width="56" height="44" rx="10" fill="#FFFFFF"/>
  <path d="M142 112 V98 a18 18 0 0 1 36 0 v14" stroke="#FFFFFF" stroke-width="8" stroke-linecap="round"/>
  <circle cx="160" cy="132" r="5" fill="#345CFF"/>
  <circle cx="230" cy="70" r="22" fill="#8137F5"/>
  <path d="M222 70 L228 76 L240 62" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

export type BrandArtKind = 'workspace' | 'envelope' | 'lock';

export function BrandIllustration({ kind = 'workspace', height = 160 }: { kind?: BrandArtKind; height?: number }) {
  const xml = kind === 'envelope' ? envelopeArt : kind === 'lock' ? lockArt : illustrationArtwork.dashboard;
  return (
    <View style={{ alignItems: 'center', marginVertical: space.xs }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={{ width: '100%', maxWidth: 320, height, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: premium.softLavender }}>
        <SvgXml xml={xml} width="100%" height="100%" />
      </View>
    </View>
  );
}

export function PremiumLogo({ size = 48 }: { size?: number }) {
  return (
    <Gradient
      colors={premium.gradient}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{ width: size, height: size, borderRadius: size * 0.28, alignItems: 'center', justifyContent: 'center' }}
    >
      <View style={{ flexDirection: 'row', gap: 3, alignItems: 'flex-end', height: size * 0.48 }}>
        <View style={{ width: size * 0.12, height: size * 0.28, borderRadius: 2, backgroundColor: '#fff' }} />
        <View style={{ width: size * 0.12, height: size * 0.4, borderRadius: 2, backgroundColor: '#fff' }} />
        <View style={{ width: size * 0.12, height: size * 0.34, borderRadius: 2, backgroundColor: '#fff' }} />
      </View>
    </Gradient>
  );
}

export function GradientButton({
  label,
  onPress,
  loading,
  disabled,
  testID,
}: {
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  testID?: string;
}) {
  const blocked = disabled || loading;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: blocked, busy: !!loading }}
      disabled={blocked}
      onPress={onPress}
      style={({ pressed }) => [
        { alignSelf: 'stretch' },
        { opacity: blocked ? 0.55 : pressed ? 0.9 : 1, transform: [{ scale: pressed && !blocked ? 0.98 : 1 }] },
      ]}
    >
      <Gradient colors={premium.gradient} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={styles.gradientBtn}>
        {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.gradientBtnText}>{label}</Text>}
      </Gradient>
    </Pressable>
  );
}

export function PremiumTextInput({
  label,
  error,
  leftIcon,
  right,
  onFocus,
  onBlur,
  ...props
}: TextInputProps & {
  label: string;
  error?: string;
  leftIcon?: ComponentProps<typeof Ionicons>['name'];
  right?: ReactNode;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      <Text variant="caption" weight="600" style={{ color: premium.muted }}>
        {label}
      </Text>
      <View
        style={[
          styles.inputWrap,
          error ? { borderColor: premium.danger } : focused ? { borderColor: premium.blue } : null,
          props.editable === false ? { opacity: 0.7 } : null,
        ]}
      >
        {leftIcon ? <Ionicons name={leftIcon} size={18} color={premium.muted} style={{ marginRight: 8 }} /> : null}
        <TextInput
          placeholderTextColor="#9AA6C8"
          style={styles.input}
          accessibilityLabel={label}
          underlineColorAndroid="transparent"
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          {...props}
        />
        {right}
      </View>
      {error ? (
        <Text variant="caption" style={{ color: premium.danger }}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

export function PasswordInput({
  label,
  value,
  onChangeText,
  error,
  visible,
  onToggleVisible,
  testID,
  ...props
}: Omit<TextInputProps, 'secureTextEntry'> & {
  label: string;
  error?: string;
  visible: boolean;
  onToggleVisible: () => void;
}) {
  return (
    <PremiumTextInput
      label={label}
      value={value}
      onChangeText={onChangeText}
      error={error}
      leftIcon="lock-closed-outline"
      secureTextEntry={!visible}
      autoCapitalize="none"
      autoCorrect={false}
      textContentType="password"
      testID={testID}
      right={
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={visible ? 'Hide password' : 'Show password'}
          onPress={onToggleVisible}
          hitSlop={8}
          style={{ padding: 4 }}
        >
          <Ionicons name={visible ? 'eye-off-outline' : 'eye-outline'} size={20} color={premium.muted} />
        </Pressable>
      }
      {...props}
    />
  );
}

export function FormError({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <View style={styles.formError} accessibilityLiveRegion="polite">
      <Ionicons name="alert-circle" size={18} color={premium.danger} />
      <Text variant="small" style={{ color: premium.danger, flex: 1 }}>
        {message}
      </Text>
    </View>
  );
}

export function PremiumAuthLayout({
  title,
  subtitle,
  children,
  footer,
  art,
  artHeight,
  showBack,
  onBack,
  brandTagline,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  art?: BrandArtKind;
  artHeight?: number;
  showBack?: boolean;
  onBack?: () => void;
  brandTagline?: string;
}) {
  const insets = useSafeAreaInsets();
  const { scheme } = useTheme();
  const fade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fade, { toValue: 1, duration: 320, useNativeDriver: true }).start();
  }, [fade]);

  const bg = scheme === 'dark' ? undefined : premium.background;
  const topPad = Math.max(insets.top, Platform.OS === 'android' ? 28 : 12);

  return (
    // Android edge-to-edge does not shrink the window; keep the back control outside the scroll
    // so status-bar insets always apply, and scroll the form so the CTA stays reachable.
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: bg }} behavior="padding" keyboardVerticalOffset={Platform.OS === 'android' ? topPad : 0}>
      {showBack && onBack ? (
        <View style={{ paddingTop: topPad + 8, paddingHorizontal: space.lg, paddingBottom: 4 }}>
          <Pressable
            testID="auth-back"
            accessibilityRole="button"
            accessibilityLabel="Go back"
            onPress={onBack}
            hitSlop={12}
            style={styles.backBtn}
          >
            <Ionicons name="arrow-back" size={22} color={premium.navy} />
          </Pressable>
        </View>
      ) : (
        <View style={{ height: topPad + 8 }} />
      )}
      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          paddingTop: space.sm,
          paddingBottom: Math.max(insets.bottom, 24) + 48,
          paddingHorizontal: space.lg,
          gap: space.sm,
        }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        contentInsetAdjustmentBehavior="always"
      >
        <Animated.View style={{ opacity: fade, alignItems: 'center', gap: space.sm }}>
          <PremiumLogo size={52} />
          <Text weight="800" style={{ color: premium.navy, fontSize: 22, letterSpacing: -0.3 }}>
            ProgressStack
          </Text>
          {brandTagline ? (
            <Text variant="small" style={{ color: premium.muted, textAlign: 'center' }}>
              {brandTagline}
            </Text>
          ) : null}
        </Animated.View>

        <View style={{ gap: 4, alignItems: 'center' }}>
          <Text weight="800" style={{ color: premium.navy, fontSize: 26, textAlign: 'center', letterSpacing: -0.4 }}>
            {title}
          </Text>
          {subtitle ? (
            <Text variant="body" style={{ color: premium.muted, textAlign: 'center', lineHeight: 22 }}>
              {subtitle}
            </Text>
          ) : null}
        </View>

        {art ? <BrandIllustration kind={art} height={artHeight ?? (art === 'workspace' ? 150 : 140)} /> : null}

        <View style={styles.formCard}>{children}</View>
        {footer}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  gradientBtn: {
    height: 52,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.lg,
    width: '100%',
  },
  gradientBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: premium.border,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: premium.text,
    paddingVertical: Platform.OS === 'android' ? 10 : 12,
  },
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: premium.border,
    padding: space.lg,
    gap: space.md,
    shadowColor: '#101744',
    shadowOpacity: 0.06,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  formError: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFF1F3',
    borderRadius: 12,
    padding: space.sm,
    borderWidth: 1,
    borderColor: '#FECDD3',
  },
  backBtn: {
    alignSelf: 'flex-start',
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: premium.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
