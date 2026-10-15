import { EXPERIENCE_LEVELS, profileSchema } from '@progressstack/shared';
import { Stack as RouterStack } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { api, ApiError, describeError } from '@/core/api/client';
import { useSession } from '@/core/auth/session';
import { fileForm, MAX_UPLOAD_BYTES, pickFile } from '@/core/files';
import { FormError } from '@/features/auth/AuthLayout';
import { enumOptions, serverFieldErrors } from '@/features/resources/form';
import { patchProfile } from '@/features/settings/api';
import { UserAvatar } from '@/features/settings/UserAvatar';
import { space } from '@/theme/tokens';
import { notify } from '@/ui/confirm';
import { SelectField, TextField } from '@/ui/fields';
import { Button, Card, Row, Stack, Text } from '@/ui/primitives';
import { Screen } from '@/ui/Screen';

const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
const SOCIAL = ['github', 'linkedin', 'portfolio'] as const;
const trimOrNull = (s: string) => s.trim() || null;

export default function ProfileSettings() {
  const user = useSession((s) => s.user);
  const [form, setForm] = useState(() => ({
    fullName: user?.fullName ?? '',
    headline: user?.headline ?? '',
    location: user?.location ?? '',
    currentRole: user?.currentRole ?? '',
    targetRole: user?.targetRole ?? '',
    experience: user?.experience ?? '',
    careerGoal: user?.careerGoal ?? '',
    bio: user?.bio ?? '',
    github: user?.socialLinks?.github ?? '',
    linkedin: user?.socialLinks?.linkedin ?? '',
    portfolio: user?.socialLinks?.portfolio ?? '',
  }));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  if (!user) return null;
  type Key = keyof typeof form;
  const set = (k: Key) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  const uploadPhoto = async () => {
    const file = await pickFile(IMAGE_TYPES);
    if (!file) return;
    if (file.size && file.size > MAX_UPLOAD_BYTES) return notify('Photo too large', 'Choose an image under 10 MB.');
    setUploading(true);
    try {
      const { key } = await api.upload<{ key: string }>('/uploads', fileForm(file, { purpose: 'avatars' }));
      await patchProfile({ avatarKey: key });
      notify('Profile photo updated');
    } catch (e) {
      notify('Could not upload photo', describeError(e));
    } finally {
      setUploading(false);
    }
  };

  const save = async () => {
    setFormError(null);
    const payload = {
      fullName: form.fullName.trim(),
      headline: trimOrNull(form.headline),
      location: trimOrNull(form.location),
      currentRole: trimOrNull(form.currentRole),
      targetRole: trimOrNull(form.targetRole),
      experience: form.experience || null,
      careerGoal: trimOrNull(form.careerGoal),
      bio: trimOrNull(form.bio),
      socialLinks: Object.fromEntries(SOCIAL.map((k) => [k, trimOrNull(form[k])])),
    };
    const parsed = profileSchema.safeParse(payload);
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const i of parsed.error.issues) next[String(i.path[i.path[0] === 'socialLinks' ? 1 : 0])] ??= i.path[0] === 'socialLinks' ? 'Enter a full https:// link' : i.message;
      return setErrors(next);
    }
    setErrors({});
    setSaving(true);
    try {
      await patchProfile(parsed.data);
      notify('Profile saved');
    } catch (e) {
      if (e instanceof ApiError && e.fields) setErrors(serverFieldErrors(e.fields));
      setFormError(describeError(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen testID="profile-settings">
      <RouterStack.Screen options={{ title: 'Profile information' }} />
      <Card>
        <Row gap={space.lg}>
          <UserAvatar name={user.fullName} avatarKey={user.avatarKey} size={72} />
          <Stack gap={space.sm} style={{ flex: 1 }}>
            <Button small variant="secondary" icon="camera-outline" title="Upload photo" loading={uploading} onPress={uploadPhoto} testID="profile-upload-photo" />
            {user.avatarKey ? (
              <Button
                small
                variant="ghost"
                title="Remove photo"
                onPress={() => patchProfile({ avatarKey: null }).catch((e) => notify('Could not remove photo', describeError(e)))}
              />
            ) : null}
          </Stack>
        </Row>
      </Card>
      <Card>
        <Stack>
          <Text variant="caption" tone="muted">
            How you appear in the app.
          </Text>
          <TextField label="Full name" required value={form.fullName} onChangeText={set('fullName')} error={errors.fullName} autoComplete="name" maxLength={100} />
          <TextField label="Headline" value={form.headline} onChangeText={set('headline')} error={errors.headline} placeholder="e.g. Backend engineer" maxLength={160} />
          <TextField label="Location" value={form.location} onChangeText={set('location')} error={errors.location} placeholder="e.g. Bangalore" maxLength={100} />
          <SelectField label="Experience" value={form.experience} options={enumOptions(EXPERIENCE_LEVELS)} onChange={set('experience')} placeholder="Not set" error={errors.experience} />
          <TextField label="Current role" value={form.currentRole} onChangeText={set('currentRole')} error={errors.currentRole} maxLength={100} />
          <TextField label="Target role" value={form.targetRole} onChangeText={set('targetRole')} error={errors.targetRole} maxLength={100} />
          <TextField label="Career goal" value={form.careerGoal} onChangeText={set('careerGoal')} error={errors.careerGoal} placeholder="e.g. Staff engineer in distributed systems" maxLength={300} />
          <TextField label="Bio" multiline value={form.bio} onChangeText={set('bio')} error={errors.bio} maxLength={2000} />
          <TextField label="GitHub" value={form.github} onChangeText={set('github')} error={errors.github} placeholder="https://github.com/..." autoCapitalize="none" keyboardType="url" />
          <TextField label="LinkedIn" value={form.linkedin} onChangeText={set('linkedin')} error={errors.linkedin} placeholder="https://linkedin.com/in/..." autoCapitalize="none" keyboardType="url" />
          <TextField label="Portfolio" value={form.portfolio} onChangeText={set('portfolio')} error={errors.portfolio} placeholder="https://..." autoCapitalize="none" keyboardType="url" />
          <FormError message={formError} />
          <View>
            <Button testID="profile-save" title="Save changes" loading={saving} disabled={!form.fullName.trim()} onPress={save} />
          </View>
        </Stack>
      </Card>
    </Screen>
  );
}
