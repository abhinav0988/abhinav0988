import { forgotPasswordSchema } from '@progressstack/shared';
import { useRouter } from 'expo-router';
import { api } from '@/core/api/client';
import { AuthLayout, FormError } from '@/features/auth/AuthLayout';
import { useAuthForm } from '@/features/auth/useAuthForm';
import { notify } from '@/ui/confirm';
import { PasswordField, TextField } from '@/ui/fields';
import { Button, Stack } from '@/ui/primitives';

export default function ForgotPassword() {
  const router = useRouter();
  const f = useAuthForm(forgotPasswordSchema, { email: '', newPassword: '' });
  return (
    <AuthLayout title="Reset password" subtitle="Set a new password for your account. All signed-in devices will be signed out." testID="forgot-screen">
      <Stack>
        <FormError message={f.formError} />
        <TextField
          testID="forgot-email"
          label="Email"
          value={String(f.values.email)}
          onChangeText={f.set('email')}
          error={f.errors.email}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
        />
        <PasswordField testID="forgot-password" label="New password" value={String(f.values.newPassword)} onChangeText={f.set('newPassword')} error={f.errors.newPassword} autoComplete="new-password" />
        <Button
          testID="forgot-submit"
          title="Update password"
          loading={f.busy}
          onPress={async () => {
            const ok = await f.submit(async (d) => {
              const res = await api.post<{ message: string }>('/auth/forgot-password', d);
              notify('Password updated', res.message);
            });
            if (ok) router.replace('/login');
          }}
        />
        <Button title="Back to sign in" variant="ghost" onPress={() => router.back()} />
      </Stack>
    </AuthLayout>
  );
}
