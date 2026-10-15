import { emailChangeSchema, passwordSchema, type User } from '@progressstack/shared';
import { Stack as RouterStack } from 'expo-router';
import { useState } from 'react';
import { z } from 'zod';
import { api, ApiError } from '@/core/api/client';
import { useSession } from '@/core/auth/session';
import { FormError } from '@/features/auth/AuthLayout';
import { useAuthForm } from '@/features/auth/useAuthForm';
import { REAUTH_ON_WEB } from '@/features/settings/api';
import { notify } from '@/ui/confirm';
import { PasswordField, TextField } from '@/ui/fields';
import { Button, Card, Stack, Text } from '@/ui/primitives';
import { Screen } from '@/ui/Screen';

type CredentialResponse = { user: User; token?: string };

const passwordForm = z
  .object({ currentPassword: z.string().max(128), newPassword: passwordSchema, confirm: z.string() })
  .refine((v) => v.newPassword === v.confirm, { message: 'Passwords do not match', path: ['confirm'] });

const isReauth = (e: unknown) => e instanceof ApiError && e.code === 'reauth_required';

/**
 * Email/password changes sign out other devices server-side and return a rotated token for
 * this device, which is stored before anything else so the session survives the rotation.
 */
export default function AccountSettings() {
  const user = useSession((s) => s.user);
  const setUser = useSession((s) => s.setUser);
  const adoptToken = useSession((s) => s.adoptToken);
  const [needsReauth, setNeedsReauth] = useState(false);
  const hasPassword = user?.hasPassword ?? true;
  const emailForm = useAuthForm(emailChangeSchema, { email: user?.email ?? '', currentPassword: '' });
  const pwForm = useAuthForm(passwordForm, { currentPassword: '', newPassword: '', confirm: '' });
  if (!user) return null;

  const apply = async (res: CredentialResponse) => {
    await adoptToken(res.token);
    setUser(res.user);
  };

  const changeEmail = () =>
    emailForm.submit(async ({ email, currentPassword }) => {
      if (hasPassword && !currentPassword) throw new ApiError(400, 'Enter your current password', { currentPassword: ['Enter your current password'] });
      try {
        await apply(await api.patch<CredentialResponse>('/me/email', { email, currentPassword: currentPassword || undefined }));
      } catch (e) {
        if (isReauth(e)) setNeedsReauth(true);
        throw e;
      }
      emailForm.setValues((v) => ({ ...v, currentPassword: '' }));
      notify('Email updated', 'Other devices were signed out.');
    });

  const changePassword = () =>
    pwForm.submit(async ({ currentPassword, newPassword }) => {
      if (hasPassword && !currentPassword) throw new ApiError(400, 'Enter your current password', { currentPassword: ['Required'] });
      try {
        await apply(await api.patch<CredentialResponse>('/me/password', { currentPassword: currentPassword || undefined, newPassword }));
      } catch (e) {
        if (isReauth(e)) setNeedsReauth(true);
        throw e;
      }
      pwForm.setValues({ currentPassword: '', newPassword: '', confirm: '' });
      notify(hasPassword ? 'Password changed' : 'Password set', hasPassword ? 'Other devices were signed out.' : 'You can now sign in with your email.');
    });

  return (
    <Screen testID="account-settings">
      <RouterStack.Screen options={{ title: 'Email & password' }} />
      {needsReauth && !hasPassword ? (
        <Card style={{ borderColor: '#F59E0B' }}>
          <Text variant="small">{REAUTH_ON_WEB}</Text>
        </Card>
      ) : null}
      <Card>
        <Stack>
          <Text variant="title">Email address</Text>
          {hasPassword ? (
            <Text variant="caption" tone="muted">
              Confirm with your current password. Other devices will be signed out.
            </Text>
          ) : null}
          <TextField
            label="Email"
            value={String(emailForm.values.email)}
            onChangeText={emailForm.set('email')}
            error={emailForm.errors.email}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
          />
          {hasPassword ? (
            <PasswordField
              label="Current password"
              value={String(emailForm.values.currentPassword)}
              onChangeText={emailForm.set('currentPassword')}
              error={emailForm.errors.currentPassword}
              autoComplete="current-password"
            />
          ) : null}
          <FormError message={emailForm.errors.email || emailForm.errors.currentPassword ? null : emailForm.formError} />
          <Button
            testID="account-update-email"
            variant="secondary"
            title="Update email"
            loading={emailForm.busy}
            disabled={!emailForm.values.email || String(emailForm.values.email).trim().toLowerCase() === user.email}
            onPress={changeEmail}
          />
        </Stack>
      </Card>
      <Card>
        <Stack>
          <Text variant="title">{hasPassword ? 'Change password' : 'Set a password'}</Text>
          <Text variant="caption" tone="muted">
            At least 6 characters with a number and a special character.{hasPassword ? ' Other devices will be signed out.' : ''}
          </Text>
          {hasPassword ? (
            <PasswordField
              label="Current password"
              required
              value={String(pwForm.values.currentPassword)}
              onChangeText={pwForm.set('currentPassword')}
              error={pwForm.errors.currentPassword}
              autoComplete="current-password"
            />
          ) : null}
          <PasswordField label="New password" required value={String(pwForm.values.newPassword)} onChangeText={pwForm.set('newPassword')} error={pwForm.errors.newPassword} autoComplete="new-password" />
          <PasswordField label="Confirm new password" required value={String(pwForm.values.confirm)} onChangeText={pwForm.set('confirm')} error={pwForm.errors.confirm} autoComplete="new-password" />
          <FormError message={pwForm.errors.currentPassword ? null : pwForm.formError} />
          <Button testID="account-change-password" title={hasPassword ? 'Change password' : 'Set password'} loading={pwForm.busy} onPress={changePassword} />
        </Stack>
      </Card>
    </Screen>
  );
}
