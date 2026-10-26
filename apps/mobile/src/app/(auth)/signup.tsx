import { signupSchema } from '@progressstack/shared';
import { Link, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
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

function PasswordRules({ value }: { value: string }) {
  const rules = useMemo(
    () => [
      { ok: value.length >= 6, label: 'At least 6 characters' },
      { ok: /\d/.test(value), label: 'One number' },
      { ok: /[^A-Za-z0-9]/.test(value), label: 'One special character' },
    ],
    [value],
  );
  return (
    <View style={{ gap: 4 }}>
      {rules.map((r) => (
        <View key={r.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Ionicons name={r.ok ? 'checkmark-circle' : 'ellipse-outline'} size={16} color={r.ok ? premium.success : premium.muted} />
          <Text variant="caption" style={{ color: r.ok ? premium.success : premium.muted }}>
            {r.label}
          </Text>
        </View>
      ))}
    </View>
  );
}

export default function Signup() {
  const router = useRouter();
  const signup = useSession((s) => s.signup);
  const f = useAuthForm(signupSchema, { fullName: '', email: '', password: '' });
  const [confirm, setConfirm] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [terms, setTerms] = useState(false);
  const [confirmError, setConfirmError] = useState<string | undefined>();
  const [termsError, setTermsError] = useState<string | undefined>();

  const onSubmit = () => {
    setConfirmError(undefined);
    setTermsError(undefined);
    if (!terms) {
      setTermsError('Please agree to the Terms of Service and Privacy Policy.');
      return;
    }
    if (confirm !== String(f.values.password)) {
      setConfirmError('Passwords do not match');
      return;
    }
    void f.submit((d) => signup(d));
  };

  return (
    <PremiumAuthLayout
      title="Create Your Account"
      subtitle="One workspace for your job search, study and schedule."
      art="workspace"
      artHeight={88}
      showBack
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/login'))}
      footer={
        <Text variant="small" style={{ color: premium.muted, textAlign: 'center' }}>
          Already have an account?{' '}
          <Link href="/login">
            <Text variant="small" weight="700" style={{ color: premium.purple }}>
              Sign In
            </Text>
          </Link>
        </Text>
      }
    >
      <View testID="signup-screen" style={{ gap: 14 }}>
        <FormError message={f.formError} />
        <PremiumTextInput
          testID="signup-name"
          label="Full Name"
          leftIcon="person-outline"
          value={String(f.values.fullName)}
          onChangeText={f.set('fullName')}
          error={f.errors.fullName}
          autoComplete="name"
          placeholder="Your full name"
        />
        <PremiumTextInput
          testID="signup-email"
          label="Email address"
          leftIcon="mail-outline"
          value={String(f.values.email)}
          onChangeText={f.set('email')}
          error={f.errors.email}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          placeholder="you@example.com"
        />
        <PasswordInput
          testID="signup-password"
          label="Password"
          value={String(f.values.password)}
          onChangeText={f.set('password')}
          error={f.errors.password}
          visible={showPw}
          onToggleVisible={() => setShowPw((v) => !v)}
          autoComplete="new-password"
          placeholder="Create a password"
        />
        <PasswordRules value={String(f.values.password)} />
        <PasswordInput
          testID="signup-confirm"
          label="Confirm Password"
          value={confirm}
          onChangeText={(t) => {
            setConfirm(t);
            setConfirmError(undefined);
          }}
          error={confirmError}
          visible={showConfirm}
          onToggleVisible={() => setShowConfirm((v) => !v)}
          autoComplete="new-password"
          placeholder="Re-enter password"
        />
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: terms }}
          onPress={() => {
            setTerms((t) => !t);
            setTermsError(undefined);
          }}
          style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}
        >
          <Ionicons name={terms ? 'checkbox' : 'square-outline'} size={22} color={terms ? premium.purple : premium.muted} style={{ marginTop: 1 }} />
          <Text variant="small" style={{ color: premium.text, flex: 1, lineHeight: 20 }}>
            I agree to the Terms of Service and Privacy Policy.
          </Text>
        </Pressable>
        {termsError ? (
          <Text variant="caption" style={{ color: premium.danger }}>
            {termsError}
          </Text>
        ) : null}
        <GradientButton testID="signup-submit" label="Create Account →" loading={f.busy} onPress={onSubmit} />
      </View>
    </PremiumAuthLayout>
  );
}
