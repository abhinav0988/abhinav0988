import { loginSchema } from '@progressstack/shared';
import { Link, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useSession } from '@/core/auth/session';
import {
  FormError,
  GradientButton,
  PasswordInput,
  PremiumAuthLayout,
  PremiumTextInput,
  premium,
} from '@/features/auth/premium';
import { useAuthForm } from '@/features/auth/useAuthForm';
import { Text } from '@/ui/primitives';
import Ionicons from '@expo/vector-icons/Ionicons';

export default function Login() {
  const router = useRouter();
  const login = useSession((s) => s.login);
  const notice = useSession((s) => s.notice);
  const f = useAuthForm(loginSchema, { email: '', password: '', remember: true });
  const [showPw, setShowPw] = useState(false);
  const remember = Boolean(f.values.remember);

  return (
    <PremiumAuthLayout
      title="Welcome Back!"
      subtitle="Sign in to continue your progress."
      art="workspace"
      artHeight={130}
      showBack
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      footer={
        <View style={{ alignItems: 'center', gap: 8, paddingTop: 4 }}>
          <Text variant="small" style={{ color: premium.muted }}>
            Don&apos;t have an account?{' '}
            <Link href="/signup">
              <Text variant="small" weight="700" style={{ color: premium.purple }}>
                Create Account
              </Text>
            </Link>
          </Text>
          <Text variant="caption" style={{ color: premium.muted, textAlign: 'center', opacity: 0.85 }}>
            Social sign-in is available on the website. Mobile uses email and password.
          </Text>
        </View>
      }
    >
      <View testID="login-screen" style={{ gap: 14 }}>
        {notice ? (
          <Text variant="small" style={{ color: '#B45309', textAlign: 'center' }} accessibilityRole="alert">
            {notice}
          </Text>
        ) : null}
        <FormError message={f.formError} />
        <PremiumTextInput
          testID="login-email"
          label="Email address"
          leftIcon="mail-outline"
          value={String(f.values.email)}
          onChangeText={f.set('email')}
          error={f.errors.email}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          textContentType="emailAddress"
          placeholder="you@example.com"
        />
        <PasswordInput
          testID="login-password"
          label="Password"
          value={String(f.values.password)}
          onChangeText={f.set('password')}
          error={f.errors.password}
          visible={showPw}
          onToggleVisible={() => setShowPw((v) => !v)}
          autoComplete="current-password"
          placeholder="Enter your password"
        />
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 28, gap: 12 }}>
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: remember }}
            accessibilityLabel="Remember me"
            onPress={() => f.set('remember')(!remember)}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 }}
            hitSlop={6}
          >
            <View style={{ width: 22, height: 22, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name={remember ? 'checkbox' : 'square-outline'} size={22} color={remember ? premium.purple : premium.muted} />
            </View>
            <Text variant="small" style={{ color: premium.text, lineHeight: 20 }}>
              Remember me
            </Text>
          </Pressable>
          <Link href="/forgot-password" style={{ flexShrink: 0 }}>
            <Text variant="small" weight="600" style={{ color: premium.purple, lineHeight: 20 }}>
              Forgot password?
            </Text>
          </Link>
        </View>
        <GradientButton testID="login-submit" label="Sign In →" loading={f.busy} onPress={() => f.submit((d) => login(d))} />
      </View>
    </PremiumAuthLayout>
  );
}
