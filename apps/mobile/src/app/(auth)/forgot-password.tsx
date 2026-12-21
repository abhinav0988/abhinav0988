import { Link, useRouter } from 'expo-router';
import { PremiumAuthLayout, premium } from '@/features/auth/premium';
import { Text } from '@/ui/primitives';

export default function ForgotPassword() {
  const router = useRouter();
  return (
    <PremiumAuthLayout
      title="Password recovery"
      subtitle="Self-service password recovery is temporarily unavailable."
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
      <Text variant="small" style={{ color: premium.muted }}>
        Use an existing connected sign-in method, change your password in Account Settings if you know it and are signed in,
        or contact your account administrator.
      </Text>
    </PremiumAuthLayout>
  );
}
