import { signupSchema } from '@progressstack/shared';
import { Link } from 'expo-router';
import { useSession } from '@/core/auth/session';
import { AuthLayout, FormError } from '@/features/auth/AuthLayout';
import { useAuthForm } from '@/features/auth/useAuthForm';
import { PasswordField, TextField } from '@/ui/fields';
import { Button, Row, Stack, Text } from '@/ui/primitives';

export default function Signup() {
  const signup = useSession((s) => s.signup);
  const f = useAuthForm(signupSchema, { fullName: '', email: '', password: '' });
  return (
    <AuthLayout title="Create your account" subtitle="One workspace for your job search, study and schedule." testID="signup-screen">
      <Stack>
        <FormError message={f.formError} />
        <TextField testID="signup-name" label="Full name" value={String(f.values.fullName)} onChangeText={f.set('fullName')} error={f.errors.fullName} autoComplete="name" />
        <TextField
          testID="signup-email"
          label="Email"
          value={String(f.values.email)}
          onChangeText={f.set('email')}
          error={f.errors.email}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
        />
        <PasswordField
          testID="signup-password"
          label="Password"
          value={String(f.values.password)}
          onChangeText={f.set('password')}
          error={f.errors.password}
          hint="At least 6 characters, including a number and a special character."
          autoComplete="new-password"
        />
        <Button testID="signup-submit" title="Create account" loading={f.busy} onPress={() => f.submit((d) => signup(d))} />
        <Row style={{ justifyContent: 'center' }}>
          <Text variant="small" tone="muted">
            Already have an account?
          </Text>
          <Link href="/login">
            <Text variant="small" tone="primary" weight="600">
              Sign in
            </Text>
          </Link>
        </Row>
      </Stack>
    </AuthLayout>
  );
}
