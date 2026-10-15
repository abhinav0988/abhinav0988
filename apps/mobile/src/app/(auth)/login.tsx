import { loginSchema } from '@progressstack/shared';
import { Link } from 'expo-router';
import { useSession } from '@/core/auth/session';
import { AuthLayout, FormError } from '@/features/auth/AuthLayout';
import { useAuthForm } from '@/features/auth/useAuthForm';
import { PasswordField, TextField } from '@/ui/fields';
import { Button, Row, Stack, Text } from '@/ui/primitives';

export default function Login() {
  const login = useSession((s) => s.login);
  const notice = useSession((s) => s.notice);
  const f = useAuthForm(loginSchema, { email: '', password: '', remember: true });
  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to continue your progress." testID="login-screen">
      <Stack>
        {notice ? (
          <Text variant="small" tone="warning" center accessibilityRole="alert">
            {notice}
          </Text>
        ) : null}
        <FormError message={f.formError} />
        <TextField
          testID="login-email"
          label="Email"
          value={String(f.values.email)}
          onChangeText={f.set('email')}
          error={f.errors.email}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          textContentType="emailAddress"
        />
        <PasswordField testID="login-password" label="Password" value={String(f.values.password)} onChangeText={f.set('password')} error={f.errors.password} autoComplete="current-password" />
        <Link href="/forgot-password" style={{ alignSelf: 'flex-end' }}>
          <Text variant="small" tone="primary" weight="600">
            Forgot password?
          </Text>
        </Link>
        <Button testID="login-submit" title="Sign in" loading={f.busy} onPress={() => f.submit((d) => login(d))} />
        <Row style={{ justifyContent: 'center' }}>
          <Text variant="small" tone="muted">
            New here?
          </Text>
          <Link href="/signup">
            <Text variant="small" tone="primary" weight="600">
              Create an account
            </Text>
          </Link>
        </Row>
        <Text variant="caption" tone="faint" center>
          Google and GitHub sign-in are available on the website; mobile uses email and password.
        </Text>
      </Stack>
    </AuthLayout>
  );
}
