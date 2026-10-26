import { forgotPasswordSchema } from '@progressstack/shared';
import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { api } from '@/core/api/client';
import {
  FormError,
  GradientButton,
  PasswordInput,
  PremiumAuthLayout,
  PremiumTextInput,
  premium,
} from '@/features/auth/premium';
import { useAuthForm } from '@/features/auth/useAuthForm';
import { notify } from '@/ui/confirm';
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

/**
 * Step 2 of password reset. Uses the existing forgotPasswordSchema (email + newPassword).
 * There is no token-based email link in the current API — this screen completes the reset.
 */
export default function ResetPassword() {
  const router = useRouter();
  const params = useLocalSearchParams<{ email?: string }>();
  const initialEmail = typeof params.email === 'string' ? params.email : '';
  const f = useAuthForm(forgotPasswordSchema, { email: initialEmail, newPassword: '' });
  const [confirm, setConfirm] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [confirmError, setConfirmError] = useState<string | undefined>();

  return (
    <PremiumAuthLayout
      title="Reset Your Password"
      subtitle="Choose a strong password. All signed-in devices will be signed out."
      art="lock"
      artHeight={140}
      showBack
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/forgot-password'))}
      footer={
        <Link href="/login" style={{ alignSelf: 'center' }}>
          <Text variant="small" weight="600" style={{ color: premium.purple }}>
            Back to Sign In
          </Text>
        </Link>
      }
    >
      <View testID="reset-screen" style={{ gap: 14 }}>
        <FormError message={f.formError} />
        <PremiumTextInput
          testID="reset-email"
          label="Email address"
          leftIcon="mail-outline"
          value={String(f.values.email)}
          onChangeText={f.set('email')}
          error={f.errors.email}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          editable={!initialEmail}
        />
        <PasswordInput
          testID="reset-password"
          label="New Password"
          value={String(f.values.newPassword)}
          onChangeText={f.set('newPassword')}
          error={f.errors.newPassword}
          visible={showPw}
          onToggleVisible={() => setShowPw((v) => !v)}
          autoComplete="new-password"
          placeholder="New password"
        />
        <PasswordRules value={String(f.values.newPassword)} />
        <PasswordInput
          testID="reset-confirm"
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
        <GradientButton
          testID="reset-submit"
          label="Reset Password →"
          loading={f.busy}
          onPress={async () => {
            setConfirmError(undefined);
            if (confirm !== String(f.values.newPassword)) {
              setConfirmError('Passwords do not match');
              return;
            }
            const ok = await f.submit(async (d) => {
              const res = await api.post<{ message: string }>('/auth/forgot-password', d);
              notify('Password updated', res.message);
            });
            if (ok) router.replace('/login');
          }}
        />
      </View>
    </PremiumAuthLayout>
  );
}
