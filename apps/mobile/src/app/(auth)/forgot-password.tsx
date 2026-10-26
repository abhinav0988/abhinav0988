import { z } from 'zod';
import { Link, useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import {
  FormError,
  GradientButton,
  PremiumAuthLayout,
  PremiumTextInput,
  premium,
} from '@/features/auth/premium';
import { useAuthForm } from '@/features/auth/useAuthForm';
import { Text } from '@/ui/primitives';

/** Step 1 of password reset — email only. New password is collected on /reset-password. */
const emailOnlySchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email').max(254),
});

export default function ForgotPassword() {
  const router = useRouter();
  const f = useAuthForm(emailOnlySchema, { email: '' });
  const [sent, setSent] = useState(false);

  return (
    <PremiumAuthLayout
      title="Forgot Password?"
      subtitle="Enter your email and we will take you to set a new password."
      art="envelope"
      artHeight={140}
      showBack
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/login'))}
      footer={
        <Link href="/login" style={{ alignSelf: 'center' }}>
          <Text variant="small" weight="600" style={{ color: premium.purple }}>
            Back to Sign In
          </Text>
        </Link>
      }
    >
      <View testID="forgot-screen" style={{ gap: 14 }}>
        <FormError message={f.formError} />
        <PremiumTextInput
          testID="forgot-email"
          label="Email address"
          leftIcon="mail-outline"
          value={String(f.values.email)}
          onChangeText={(t) => {
            setSent(false);
            f.set('email')(t);
          }}
          error={f.errors.email}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          placeholder="you@example.com"
        />
        <GradientButton
          testID="forgot-submit"
          label="Send Reset Link →"
          loading={f.busy}
          onPress={() =>
            f.submit(async (d) => {
              setSent(true);
              router.push({ pathname: '/reset-password', params: { email: d.email } });
            })
          }
        />
        {sent ? (
          <View
            style={{
              backgroundColor: '#E8F0FF',
              borderRadius: 12,
              padding: 12,
              borderWidth: 1,
              borderColor: '#C7D2FE',
            }}
            accessibilityLiveRegion="polite"
          >
            <Text variant="small" weight="600" style={{ color: premium.navy }}>
              Check your email
            </Text>
            <Text variant="caption" style={{ color: premium.muted, marginTop: 4 }}>
              Continue on the next screen to choose a new password. Your password is not changed until you confirm it there.
            </Text>
          </View>
        ) : null}
      </View>
    </PremiumAuthLayout>
  );
}
