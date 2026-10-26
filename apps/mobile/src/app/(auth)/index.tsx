import { useRouter } from 'expo-router';
import { useEffect, useRef } from 'react';
import { Animated, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  BrandIllustration,
  GradientButton,
  PremiumLogo,
  premium,
} from '@/features/auth/premium';
import { space } from '@/theme/tokens';
import { Text } from '@/ui/primitives';

/**
 * Illustrated Get Started onboarding (not the native Expo splash).
 * Single panel — no fake carousel; matches mockup panel 01.
 */
export default function Welcome() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const fade = useRef(new Animated.Value(0)).current;
  const rise = useRef(new Animated.Value(16)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fade, { toValue: 1, duration: 420, useNativeDriver: true }),
      Animated.timing(rise, { toValue: 0, duration: 420, useNativeDriver: true }),
    ]).start();
  }, [fade, rise]);

  return (
    <View
      testID="welcome-screen"
      style={{
        flex: 1,
        backgroundColor: premium.background,
        paddingTop: insets.top + space.xl,
        paddingBottom: insets.bottom + space.lg,
        paddingHorizontal: space.lg,
      }}
    >
      <Animated.View style={{ flex: 1, opacity: fade, transform: [{ translateY: rise }], justifyContent: 'space-between' }}>
        <View style={{ alignItems: 'center', gap: space.sm, paddingTop: space.md }}>
          <PremiumLogo size={56} />
          <Text weight="800" style={{ color: premium.navy, fontSize: 28, letterSpacing: -0.5 }}>
            ProgressStack
          </Text>
          <Text weight="600" style={{ color: premium.purple, fontSize: 15 }}>
            Plan Today, Build Tomorrow.
          </Text>
        </View>

        <BrandIllustration kind="workspace" height={220} />

        <View style={{ gap: space.md, paddingBottom: space.sm }}>
          <Text variant="body" style={{ color: premium.muted, textAlign: 'center', lineHeight: 22, paddingHorizontal: space.sm }}>
            Track applications, learn, and achieve your goals — all in one place.
          </Text>
          <View accessible accessibilityLabel="Onboarding step 1 of 1" style={{ flexDirection: 'row', gap: 6, justifyContent: 'center' }}>
            <View style={{ width: 22, height: 8, borderRadius: 4, backgroundColor: premium.purple }} />
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: premium.border }} />
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: premium.border }} />
          </View>
          <GradientButton testID="welcome-login" label="Get Started →" onPress={() => router.push('/login')} />
          <Text
            testID="welcome-signup"
            accessibilityRole="link"
            onPress={() => router.push('/signup')}
            style={{ color: premium.muted, textAlign: 'center', fontSize: 14, paddingVertical: 8 }}
          >
            Create an account
          </Text>
        </View>
      </Animated.View>
    </View>
  );
}
