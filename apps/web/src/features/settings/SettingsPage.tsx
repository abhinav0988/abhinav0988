import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { useForm } from '@/lib/useSubmitOnce';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { z } from 'zod';
import { Bell, BookOpen, Briefcase, Camera, Check, ChevronRight, Database, Download, Globe2, KeyRound, Link2, Monitor, Moon, Palette, Pencil, Shield, ShieldAlert, Sun, Target, Trash2, User as UserIcon } from 'lucide-react';
import {
  EXPERIENCE_LEVELS,
  JOB_TYPES,
  LANGUAGES,
  NOTIFICATION_FREQUENCIES,
  WORK_MODES,
  labelOf,
  passwordSchema,
  type PreferencesInput,
  type ProfileSummary,
  type User,
} from '@progressstack/shared';
import { ApiError, api } from '@/lib/api';
import { fmtDate, fmtHours, pct } from '@/lib/format';
import { useApiQuery } from '@/lib/queries';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Field, Input, Select, toOptions } from '@/components/ui/form';
import { Card, CardHeader, EmptyState, Switch } from '@/components/ui/misc';
import { UserAvatar } from '@/components/shared/badges';
import { useConfirm } from '@/components/shared/confirm';
import { PageHeader } from '@/components/shared/StatCard';
import { useAuth } from '@/features/auth/AuthProvider';
import { DASHBOARD_WIDGETS } from '@/features/dashboard/widgets';

const TABS = [
  { key: 'profileInfo', label: 'Profile Information', icon: UserIcon },
  { key: 'account', label: 'Email & Password', icon: KeyRound },
  { key: 'notifications', label: 'Notifications', icon: Bell },
  { key: 'preferences', label: 'Preferences', icon: Palette },
  { key: 'connections', label: 'Connected Accounts', icon: Link2 },
  { key: 'data', label: 'Data & Privacy', icon: Database },
  { key: 'appearance', label: 'Appearance', icon: Palette },
] as const;

const COLORS: { value: NonNullable<PreferencesInput['primaryColor']>; hex: string }[] = [
  { value: 'blue', hex: '#2563eb' },
  { value: 'violet', hex: '#7c3aed' },
  { value: 'pink', hex: '#db2777' },
  { value: 'orange', hex: '#ea580c' },
  { value: 'green', hex: '#16a34a' },
  { value: 'teal', hex: '#0d9488' },
];

/** Keys actually read by the hourly reminder cron (`NOTIFICATION_KINDS` in the API). */
const NOTIFICATION_OPTIONS = [
  { key: 'interviewReminders', label: 'Interview Reminders', description: 'Upcoming interviews in the next 24 hours.', icon: Bell, tone: 'text-red-500 bg-red-50' },
  { key: 'followUpReminders', label: 'Follow-up Reminders', description: 'Application follow-up dates that are due.', icon: Briefcase, tone: 'text-blue-600 bg-blue-50' },
  { key: 'targetAlerts', label: 'Target Alerts', description: 'Targets that are due or overdue.', icon: Target, tone: 'text-violet-600 bg-violet-50' },
  { key: 'taskReminders', label: 'Task Reminders', description: 'Tasks due today that are still open.', icon: BookOpen, tone: 'text-emerald-600 bg-emerald-50' },
] as const;

function timezones(): string[] {
  try {
    return (Intl as unknown as { supportedValuesOf: (k: string) => string[] }).supportedValuesOf('timeZone');
  } catch {
    return ['UTC', 'Asia/Kolkata', 'America/New_York', 'Europe/London'];
  }
}

function Row({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t py-4 first:border-t-0">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">{title}</p>
        {description && <p className="text-xs text-muted-foreground">{description}</p>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function ProfileSection() {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState({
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
  });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  if (!user) return null;

  const set = (key: keyof typeof form, value: string) => setForm((f) => ({ ...f, [key]: value }));
  const patch = async (data: Record<string, unknown>) => {
    const res = await api.patch<{ user: User }>('/me/profile', data);
    setUser(res.user);
  };
  const uploadAvatar = async (file: File) => {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('purpose', 'avatars');
      const { key } = await api.upload<{ key: string }>('/uploads', fd);
      await patch({ avatarKey: key });
      toast.success('Profile photo updated');
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <Card>
      <CardHeader title="Profile" subtitle="How you appear in the app." />
      <div className="space-y-5 px-5 pb-5">
        <div className="flex items-center gap-4">
          <div className="relative">
            <UserAvatar name={user.fullName} avatarKey={user.avatarKey} size={72} />
            <button
              onClick={() => input.current?.click()}
              className="absolute -right-1 -bottom-1 rounded-full border bg-card p-1.5 shadow hover:bg-muted"
              aria-label="Change photo"
            >
              <Camera className="size-3.5" />
            </button>
          </div>
          <div className="space-x-2">
            <Button variant="outline" size="sm" onClick={() => input.current?.click()} loading={uploading}>
              Upload photo
            </Button>
            {user.avatarKey && (
              <Button variant="ghost" size="sm" onClick={() => patch({ avatarKey: null })}>
                Remove
              </Button>
            )}
          </div>
          <input ref={input} type="file" accept="image/*" hidden onChange={(e) => e.target.files?.[0] && uploadAvatar(e.target.files[0])} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full Name" required>
            <Input value={form.fullName} onChange={(e) => set('fullName', e.target.value)} />
          </Field>
          <Field label="Headline">
            <Input value={form.headline} onChange={(e) => set('headline', e.target.value)} placeholder="e.g. Backend engineer" />
          </Field>
          <Field label="Location">
            <Input value={form.location} onChange={(e) => set('location', e.target.value)} placeholder="e.g. Bangalore" />
          </Field>
          <Field label="Experience">
            <Select
              options={toOptions(EXPERIENCE_LEVELS)}
              placeholder="Not set"
              value={form.experience}
              onChange={(e) => set('experience', e.target.value)}
            />
          </Field>
          <Field label="Current Role">
            <Input value={form.currentRole} onChange={(e) => set('currentRole', e.target.value)} />
          </Field>
          <Field label="Target Role">
            <Input value={form.targetRole} onChange={(e) => set('targetRole', e.target.value)} />
          </Field>
          <Field label="Career Goal" className="sm:col-span-2">
            <Input value={form.careerGoal} onChange={(e) => set('careerGoal', e.target.value)} placeholder="e.g. Staff engineer in distributed systems" />
          </Field>
          <Field label="Bio" className="sm:col-span-2">
            <textarea
              value={form.bio}
              onChange={(e) => set('bio', e.target.value)}
              rows={3}
              className="ps-field w-full rounded-xl border bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
            />
          </Field>
          <Field label="GitHub">
            <Input value={form.github} onChange={(e) => set('github', e.target.value)} placeholder="https://github.com/..." />
          </Field>
          <Field label="LinkedIn">
            <Input value={form.linkedin} onChange={(e) => set('linkedin', e.target.value)} placeholder="https://linkedin.com/in/..." />
          </Field>
          <Field label="Portfolio" className="sm:col-span-2">
            <Input value={form.portfolio} onChange={(e) => set('portfolio', e.target.value)} placeholder="https://..." />
          </Field>
        </div>
        <div className="flex justify-end">
          <Button
            variant="gradient"
            loading={saving}
            disabled={!form.fullName.trim()}
            onClick={async () => {
              setSaving(true);
              try {
                await patch({
                  fullName: form.fullName.trim(),
                  headline: form.headline.trim() || null,
                  location: form.location.trim() || null,
                  currentRole: form.currentRole.trim() || null,
                  targetRole: form.targetRole.trim() || null,
                  experience: form.experience || null,
                  careerGoal: form.careerGoal.trim() || null,
                  bio: form.bio.trim() || null,
                  socialLinks: {
                    github: form.github.trim() || null,
                    linkedin: form.linkedin.trim() || null,
                    portfolio: form.portfolio.trim() || null,
                  },
                });
                toast.success('Profile saved');
              } catch (e) {
                toast.error((e as Error).message);
              } finally {
                setSaving(false);
              }
            }}
          >
            Save Changes
          </Button>
        </div>
      </div>
    </Card>
  );
}

const passwordForm = z
  .object({ currentPassword: z.string(), newPassword: passwordSchema, confirm: z.string() })
  .refine((v) => v.newPassword === v.confirm, { message: 'Passwords do not match', path: ['confirm'] });

const isReauthError = (e: unknown) => e instanceof ApiError && e.code === 'reauth_required';

/**
 * Accounts created through Google/GitHub have no password, so sensitive actions are confirmed
 * by signing in again with a connected provider (the API accepts sessions under 10 minutes old).
 */
function ReauthNotice({ tab, action }: { tab: 'account' | 'data'; action: string }) {
  const { data: connections } = useQuery({
    queryKey: ['connections'],
    queryFn: () => api.get<{ items: { provider: string }[] }>('/me/connections'),
  });
  return (
    <div className="rounded-xl border border-amber-300/60 bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
      <p>Your account signs in with a connected account and has no password. To {action}, sign in again first, then retry within 10 minutes.</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {connections?.items.map((c) => (
          <Button key={c.provider} size="sm" variant="outline" onClick={() => (window.location.href = `/api/auth/oauth/${c.provider}?reauth=1&tab=${tab}`)}>
            Sign in again with <span className="capitalize">{c.provider}</span>
          </Button>
        ))}
      </div>
    </div>
  );
}

function AccountSection() {
  const { user, setUser } = useAuth();
  const [email, setEmail] = useState(user?.email ?? '');
  const [emailPassword, setEmailPassword] = useState('');
  const [emailErrors, setEmailErrors] = useState<{ email?: string; currentPassword?: string }>({});
  const [savingEmail, setSavingEmail] = useState(false);
  const [needsReauth, setNeedsReauth] = useState(false);
  const form = useForm<z.infer<typeof passwordForm>>({ resolver: zodResolver(passwordForm), defaultValues: { currentPassword: '', newPassword: '', confirm: '' } });
  if (!user) return null;
  const hasPassword = user.hasPassword;

  const changeEmail = async () => {
    if (hasPassword && !emailPassword) return setEmailErrors({ currentPassword: 'Enter your current password' });
    setSavingEmail(true);
    setEmailErrors({});
    try {
      const res = await api.patch<{ user: User }>('/me/email', { email, currentPassword: emailPassword || undefined });
      setUser(res.user);
      setEmailPassword('');
      toast.success('Email updated. Other devices were signed out.');
    } catch (e) {
      if (isReauthError(e)) setNeedsReauth(true);
      else if (e instanceof ApiError && e.fields) setEmailErrors({ email: e.fields.email?.[0], currentPassword: e.fields.currentPassword?.[0] });
      else toast.error((e as Error).message);
    } finally {
      setSavingEmail(false);
    }
  };

  const changePassword = form.handleSubmit(async ({ currentPassword, newPassword }) => {
    if (hasPassword && !currentPassword) return form.setError('currentPassword', { message: 'Required' });
    try {
      const res = await api.patch<{ user: User }>('/me/password', { currentPassword: currentPassword || undefined, newPassword });
      setUser(res.user);
      toast.success(hasPassword ? 'Password changed. Other devices were signed out.' : 'Password set. You can now sign in with your email.');
      form.reset();
    } catch (e) {
      if (isReauthError(e)) setNeedsReauth(true);
      else if (e instanceof ApiError && e.fields?.currentPassword) form.setError('currentPassword', { message: e.fields.currentPassword[0] });
      else toast.error((e as Error).message);
    }
  });

  return (
    <div className="space-y-4">
      {needsReauth && !hasPassword && <ReauthNotice tab="account" action="change your email or password" />}
      <Card>
        <CardHeader title="Email Address" subtitle={hasPassword ? 'Confirm with your current password. Other devices will be signed out.' : undefined} />
        <div className="flex flex-wrap items-start gap-3 px-5 pb-5">
          <Field label="Email" className="min-w-64 flex-1" error={emailErrors.email}>
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          {hasPassword && (
            <Field label="Current Password" className="min-w-56 flex-1" error={emailErrors.currentPassword}>
              <Input type="password" autoComplete="current-password" value={emailPassword} onChange={(e) => setEmailPassword(e.target.value)} />
            </Field>
          )}
          <Button variant="outline" className="mt-6" loading={savingEmail} disabled={!email || email === user.email} onClick={changeEmail}>
            Update Email
          </Button>
        </div>
      </Card>
      <Card>
        <CardHeader
          title={hasPassword ? 'Change Password' : 'Set a Password'}
          subtitle={`At least 6 characters with a number and a special character.${hasPassword ? ' Other devices will be signed out.' : ''}`}
        />
        <form onSubmit={changePassword} className="grid gap-4 px-5 pb-5 sm:grid-cols-2">
          {hasPassword && (
            <Field label="Current Password" required error={form.formState.errors.currentPassword?.message} className="sm:col-span-2">
              <Input type="password" autoComplete="current-password" {...form.register('currentPassword')} />
            </Field>
          )}
          <Field label="New Password" required error={form.formState.errors.newPassword?.message}>
            <Input type="password" autoComplete="new-password" {...form.register('newPassword')} />
          </Field>
          <Field label="Confirm New Password" required error={form.formState.errors.confirm?.message}>
            <Input type="password" autoComplete="new-password" {...form.register('confirm')} />
          </Field>
          <div className="flex justify-end sm:col-span-2">
            <Button type="submit" variant="gradient" loading={form.formState.isSubmitting}>
              {hasPassword ? 'Change Password' : 'Set Password'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}

function NotificationsSection() {
  const { user, preferences, updatePreferences } = useAuth();
  if (!preferences) return null;
  const settings = preferences.notificationSettings ?? {};
  const change = (key: string, value: boolean) =>
    updatePreferences({ notificationSettings: { ...settings, [key]: value } }).catch((e: Error) => toast.error(e.message));
  const save = (input: PreferencesInput) => updatePreferences(input).catch((e: Error) => toast.error(e.message));
  return (
    <div className="space-y-4">
      <section className="flex items-center gap-3">
        <span className="grid size-13 place-items-center rounded-xl bg-amber-100 text-amber-500">
          <Bell className="size-7" />
        </span>
        <div>
          <h2 className="text-xl font-bold">Notifications</h2>
          <p className="text-sm text-muted-foreground">In-app reminders from the hourly job. Quiet hours and digest frequency are enforced server-side.</p>
        </div>
      </section>
      <Card className="overflow-hidden">
        <CardHeader title="Reminder types" subtitle="Turning a type off stops the server from creating that reminder." />
        <div className="px-4 pb-3">
          {NOTIFICATION_OPTIONS.map((o) => {
            const Icon = o.icon;
            return (
              <div key={o.key} className="flex items-center gap-3 border-t py-3 first:border-t-0">
                <span className={cn('rounded-lg p-2', o.tone)}>
                  <Icon className="size-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">{o.label}</p>
                  <p className="text-xs text-muted-foreground">{o.description}</p>
                </div>
                <Switch checked={settings[o.key] !== false} onCheckedChange={(v) => change(o.key, v)} />
              </div>
            );
          })}
        </div>
      </Card>
      <Card>
        <CardHeader title="Quiet hours" subtitle="No new reminders are created while you are in this local-time window." />
        <div className="space-y-4 px-5 pb-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold">Enable quiet hours</p>
              <p className="text-xs text-muted-foreground">Uses your preferences timezone ({preferences.timezone}).</p>
            </div>
            <Switch checked={preferences.quietHoursEnabled} onCheckedChange={(v) => save({ quietHoursEnabled: v })} />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Starts">
              <Input
                type="time"
                value={preferences.quietHoursStart}
                disabled={!preferences.quietHoursEnabled}
                onChange={(e) => save({ quietHoursStart: e.target.value })}
              />
            </Field>
            <Field label="Ends">
              <Input
                type="time"
                value={preferences.quietHoursEnd}
                disabled={!preferences.quietHoursEnabled}
                onChange={(e) => save({ quietHoursEnd: e.target.value })}
              />
            </Field>
          </div>
        </div>
      </Card>
      <Card>
        <CardHeader title="Digest frequency" subtitle="How often the server may create new reminders (still checked every hour)." />
        <div className="space-y-3 px-5 pb-5">
          <Field label="Frequency">
            <Select
              options={toOptions(NOTIFICATION_FREQUENCIES)}
              value={preferences.notificationFrequency}
              onChange={(e) => save({ notificationFrequency: e.target.value as PreferencesInput['notificationFrequency'] })}
            />
          </Field>
          <p className="text-xs text-muted-foreground">
            Daily and weekly digests land at 09:00 in your timezone. Weekly uses your week-start day.
          </p>
          <p className="text-xs text-muted-foreground">
            Signed in as <span className="font-medium text-foreground">{user?.email}</span>. Reminders appear in the in-app bell.
          </p>
        </div>
      </Card>
    </div>
  );
}

function PreferencesSection() {
  const { preferences, updatePreferences } = useAuth();
  const [defaults, setDefaults] = useState<Record<string, string>>(preferences?.applicationDefaults ?? {});
  if (!preferences) return null;
  const widgets = preferences.dashboardWidgets ?? {};
  const save = (input: PreferencesInput) => updatePreferences(input).catch((e: Error) => toast.error(e.message));

  return (
    <div className="space-y-4">
      <section className="flex items-center gap-3">
        <span className="grid size-13 place-items-center rounded-xl bg-violet-100 text-violet-600"><Palette className="size-7" /></span>
        <div><h2 className="text-xl font-bold">Appearance</h2><p className="text-sm text-muted-foreground">Choose your theme, colors and display preferences.</p></div>
      </section>
      <div className="grid gap-4 xl:grid-cols-2">
      <Card>
        <CardHeader title="Theme" subtitle="Pick the interface that feels right for you." />
        <div className="space-y-5 px-5 pb-5">
          <div>
            <div className="grid grid-cols-3 gap-3">
              {(
                [
                  { value: 'light', label: 'Light', icon: Sun },
                  { value: 'dark', label: 'Dark', icon: Moon },
                  { value: 'system', label: 'System', icon: Monitor },
                ] as const
              ).map((t) => (
                <button
                  key={t.value}
                  onClick={() => save({ theme: t.value })}
                  className={cn('relative flex min-h-28 flex-col items-center justify-center gap-2 rounded-xl border p-3 text-sm transition hover:bg-muted', preferences.theme === t.value && 'border-primary ring-2 ring-primary/30')}
                >
                  {preferences.theme === t.value && <Check className="absolute top-2 right-2 size-4 rounded-full bg-primary p-0.5 text-white" />}
                  <t.icon className="size-6" />
                  <span className="font-semibold">{t.label}</span>
                  <span className="text-center text-[11px] leading-tight text-muted-foreground">{t.value === 'light' ? 'Clean and bright interface' : t.value === 'dark' ? 'Easy on the eyes in low light' : 'Follow your device settings'}</span>
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="mb-2 text-sm font-medium">Primary Color</p>
            <div className="flex gap-3">
              {COLORS.map((c) => (
                <button
                  key={c.value}
                  onClick={() => save({ primaryColor: c.value })}
                  className="flex size-9 items-center justify-center rounded-full ring-offset-2 ring-offset-card transition hover:scale-110"
                  style={{ background: c.hex, boxShadow: preferences.primaryColor === c.value ? `0 0 0 2px var(--card), 0 0 0 4px ${c.hex}` : undefined }}
                  aria-label={`Primary color ${c.value}`}
                >
                  {preferences.primaryColor === c.value && <Check className="size-4 text-white" />}
                </button>
              ))}
            </div>
          </div>
        </div>
      </Card>

      <Card>
        <CardHeader title="Language & Region" subtitle="Set your language, time zone and regional preferences." icon={<span className="rounded-xl bg-blue-50 p-2 text-blue-600"><Globe2 className="size-5" /></span>} />
        <div className="grid gap-4 px-5 pb-5 sm:grid-cols-2">
          <Field label="Language" hint="Sets the document language; full UI translation comes later.">
            <Select
              options={LANGUAGES.map((l) => ({ value: l, label: labelOf(l) }))}
              value={preferences.language ?? 'en'}
              onChange={(e) => save({ language: e.target.value as PreferencesInput['language'] })}
            />
          </Field>
          <Field label="Time Zone">
            <Select options={timezones().map((z) => ({ value: z, label: z }))} value={preferences.timezone} onChange={(e) => save({ timezone: e.target.value })} />
          </Field>
          <Field label="Date Format">
            <Select
              options={['dd MMM yyyy', 'dd/MM/yyyy', 'MM/dd/yyyy', 'yyyy-MM-dd'].map((f) => ({ value: f, label: f }))}
              value={preferences.dateFormat ?? 'dd MMM yyyy'}
              onChange={(e) => save({ dateFormat: e.target.value })}
            />
          </Field>
          <Field label="Time Format">
            <Select
              options={[
                { value: '12h', label: '12-hour' },
                { value: '24h', label: '24-hour' },
              ]}
              value={preferences.timeFormat ?? '12h'}
              onChange={(e) => save({ timeFormat: e.target.value as '12h' | '24h' })}
            />
          </Field>
          <Field label="Week Start Day">
            <Select
              options={[
                { value: 'monday', label: 'Monday' },
                { value: 'sunday', label: 'Sunday' },
              ]}
              value={preferences.weekStart}
              onChange={(e) => save({ weekStart: e.target.value as 'monday' | 'sunday' })}
            />
          </Field>
        </div>
      </Card>

      <Card>
        <CardHeader title="Application Defaults" subtitle="Pre-filled when you add a new application." />
        <div className="grid gap-4 px-5 pb-5 sm:grid-cols-2">
          <Field label="Job Type">
            <Select options={toOptions(JOB_TYPES)} placeholder="None" value={defaults.jobType ?? ''} onChange={(e) => setDefaults({ ...defaults, jobType: e.target.value })} />
          </Field>
          <Field label="Work Mode">
            <Select options={toOptions(WORK_MODES)} placeholder="None" value={defaults.workMode ?? ''} onChange={(e) => setDefaults({ ...defaults, workMode: e.target.value })} />
          </Field>
          <Field label="Location">
            <Input value={defaults.location ?? ''} onChange={(e) => setDefaults({ ...defaults, location: e.target.value })} placeholder="e.g. Bangalore" />
          </Field>
          <Field label="Expected CTC">
            <Input value={defaults.expectedCtc ?? ''} onChange={(e) => setDefaults({ ...defaults, expectedCtc: e.target.value })} placeholder="e.g. 8 - 12 LPA" />
          </Field>
          <div className="flex justify-end sm:col-span-2"><Button variant="gradient" onClick={() => save({ applicationDefaults: { jobType: defaults.jobType, workMode: defaults.workMode, location: defaults.location, expectedCtc: defaults.expectedCtc } }).then(() => toast.success('Preferences saved'))}>Save Preferences</Button></div>
        </div>
      </Card>
      <Card>
        <CardHeader title="Dashboard Preferences" subtitle="Customize what you see on your dashboard." icon={<span className="rounded-xl bg-blue-50 p-2 text-blue-600"><Monitor className="size-5" /></span>} />
        <div className="grid gap-x-6 px-5 pb-3">
          {DASHBOARD_WIDGETS.map((w) => (
            <Row key={w.key} title={w.label.replace('Show ', 'Show ')} description={w.key === 'studyGoal' ? `Daily study goal: ${preferences.dailyStudyGoalMin / 60} hours` : undefined}>
              <Switch checked={widgets[w.key] !== false} onCheckedChange={(v) => save({ dashboardWidgets: { ...widgets, [w.key]: v } })} />
            </Row>
          ))}
        </div>
      </Card>
      <Card>
        <CardHeader title="Study Plan Preferences" subtitle="Customize your learning experience." icon={<span className="rounded-xl bg-violet-50 p-2 text-violet-600"><BookOpen className="size-5" /></span>} />
        <div className="px-5 pb-4">
          <Row title="Daily study goal" description="Used by Study Plan and the dashboard study goal ring.">
            <Select
              options={[60, 120, 180, 240, 300, 360, 480].map((m) => ({ value: String(m), label: `${m / 60} hours` }))}
              value={String(preferences.dailyStudyGoalMin)}
              onChange={(e) => save({ dailyStudyGoalMin: Number(e.target.value) })}
            />
          </Row>
        </div>
      </Card>
      <Card>
        <CardHeader title="Privacy Preferences" subtitle="Public profiles are not available yet." icon={<span className="rounded-xl bg-blue-50 p-2 text-blue-600"><Shield className="size-5" /></span>} />
        <p className="px-5 pb-5 text-sm text-muted-foreground">Your data stays private to your account. Public profiles and activity status are not offered in this release.</p>
      </Card>
      </div>
    </div>
  );
}

function AppearanceSection() {
  const { preferences, updatePreferences } = useAuth();
  if (!preferences) return null;
  const save = (input: PreferencesInput) => updatePreferences(input).catch((e: Error) => toast.error(e.message));
  const choice = (
    value: string,
    active: string,
    onPick: (v: string) => void,
    label: string,
    note: string,
    Icon: typeof Sun,
  ) => (
    <button
      key={value}
      onClick={() => onPick(value)}
      className={cn(
        'relative flex min-h-25 flex-1 flex-col items-center justify-center rounded-xl border p-3 text-center',
        active === value && 'border-primary bg-primary-soft ring-1 ring-primary',
      )}
    >
      <Icon className="size-5 text-primary" />
      {active === value && <Check className="absolute top-2 right-2 size-4 rounded-full bg-primary p-0.5 text-white" />}
      <span className="mt-1 text-sm font-semibold">{label}</span>
      <span className="text-[11px] text-muted-foreground">{note}</span>
    </button>
  );
  return (
    <div className="space-y-4">
      <section className="flex items-center gap-3 rounded-2xl border bg-card p-4">
        <span className="grid size-12 place-items-center rounded-xl bg-violet-100 text-violet-600">
          <Palette className="size-7" />
        </span>
        <div>
          <h2 className="text-xl font-bold">Appearance</h2>
          <p className="text-sm text-muted-foreground">Changes save immediately to your account.</p>
        </div>
      </section>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.1fr)_minmax(320px,.9fr)]">
        <div className="space-y-4">
          <Card>
            <CardHeader title="Theme" subtitle="Choose your preferred theme for the application." />
            <div className="grid grid-cols-3 gap-3 px-5 pb-4">
              {(
                [
                  { value: 'light' as const, label: 'Light', note: 'Clean and bright interface', icon: Sun },
                  { value: 'dark' as const, label: 'Dark', note: 'Easy on the eyes in low light', icon: Moon },
                  { value: 'system' as const, label: 'System', note: 'Follow your device settings', icon: Monitor },
                ] as const
              ).map((item) => (
                <button
                  key={item.value}
                  onClick={() => save({ theme: item.value })}
                  className={cn(
                    'relative flex min-h-28 flex-col items-center justify-center rounded-xl border p-3 text-center',
                    preferences.theme === item.value && 'border-primary bg-primary-soft ring-1 ring-primary',
                  )}
                >
                  <item.icon className="size-6 text-primary" />
                  {preferences.theme === item.value && <Check className="absolute top-2 right-2 size-4 rounded-full bg-primary p-0.5 text-white" />}
                  <span className="mt-1 text-sm font-semibold">{item.label}</span>
                  <span className="text-[11px] text-muted-foreground">{item.note}</span>
                </button>
              ))}
            </div>
          </Card>
          <Card>
            <CardHeader title="Primary Color" subtitle="Choose a primary color to personalize the application." />
            <div className="flex flex-wrap gap-4 px-5 pb-5">
              {COLORS.map((c) => (
                <button
                  key={c.value}
                  aria-label={`Primary color ${c.value}`}
                  onClick={() => save({ primaryColor: c.value })}
                  className="grid size-10 place-items-center rounded-full"
                  style={{ background: c.hex }}
                >
                  {preferences.primaryColor === c.value && <Check className="size-5 text-white" />}
                </button>
              ))}
            </div>
          </Card>
          <div className="grid gap-4 sm:grid-cols-2">
            <Card>
              <CardHeader title="Layout & Density" subtitle="Adjust the spacing of the interface." />
              <div className="flex gap-2 px-5 pb-4">
                {choice('compact', preferences.density, (v) => save({ density: v as PreferencesInput['density'] }), 'Compact', 'More content', Monitor)}
                {choice('comfortable', preferences.density, (v) => save({ density: v as PreferencesInput['density'] }), 'Comfortable', 'Balanced', Monitor)}
                {choice('spacious', preferences.density, (v) => save({ density: v as PreferencesInput['density'] }), 'Spacious', 'More space', Monitor)}
              </div>
            </Card>
            <Card>
              <CardHeader title="Font Size" subtitle="Adjust text size across the app." />
              <div className="flex gap-2 px-5 pb-4">
                {choice('small', preferences.fontSize, (v) => save({ fontSize: v as PreferencesInput['fontSize'] }), 'Small', '90%', Sun)}
                {choice('medium', preferences.fontSize, (v) => save({ fontSize: v as PreferencesInput['fontSize'] }), 'Medium', '100%', Sun)}
                {choice('large', preferences.fontSize, (v) => save({ fontSize: v as PreferencesInput['fontSize'] }), 'Large', '110%', Sun)}
              </div>
            </Card>
          </div>
        </div>
        <aside className="space-y-4">
          <Card>
            <CardHeader title="Additional Options" />
            <div className="px-5 pb-4">
              <Row title="Reduce Motion" description="Minimize animations for a smoother experience.">
                <Switch checked={preferences.reduceMotion} onCheckedChange={(v) => save({ reduceMotion: v })} />
              </Row>
              <Row title="High Contrast" description="Increase contrast for better accessibility.">
                <Switch checked={preferences.highContrast} onCheckedChange={(v) => save({ highContrast: v })} />
              </Row>
            </div>
          </Card>
          <Card>
            <CardHeader title="Sidebar Style" subtitle="Choose how the sidebar looks." />
            <div className="flex gap-2 px-5 pb-5">
              {choice('expanded', preferences.sidebarStyle, (v) => save({ sidebarStyle: v as PreferencesInput['sidebarStyle'] }), 'Expanded', 'Show text and icons', Monitor)}
              {choice('collapsed', preferences.sidebarStyle, (v) => save({ sidebarStyle: v as PreferencesInput['sidebarStyle'] }), 'Collapsed', 'Show icons only', Monitor)}
            </div>
          </Card>
        </aside>
      </div>
    </div>
  );
}

function ConnectionsSection() {
  const confirm = useConfirm();
  const qc = useQueryClient();
  const { data: providers } = useQuery({ queryKey: ['oauth-providers'], queryFn: () => api.get<Record<string, boolean>>('/auth/oauth/providers') });
  const { data: connections } = useQuery({ queryKey: ['connections'], queryFn: () => api.get<{ items: { provider: string; createdAt: number | null }[] }>('/me/connections') });
  const linked = new Set(connections?.items.map((c) => c.provider));

  const disconnect = async (p: string) => {
    if (!(await confirm({ message: `Disconnect ${p}? Make sure you can still sign in with your password or another connected account.`, confirmLabel: 'Disconnect' }))) return;
    try {
      await api.del(`/me/connections/${p}`);
      qc.invalidateQueries({ queryKey: ['connections'] });
      toast.success('Disconnected');
    } catch (e) {
      toast.error((e as Error).message);
    }
  };
  const available = [
    { provider: 'google', name: 'Google', description: 'Sign in with Google.', mark: 'G', tone: 'bg-red-50 text-red-500' },
    { provider: 'github', name: 'GitHub', description: 'Sign in with GitHub.', mark: '◉', tone: 'bg-slate-100 text-slate-900' },
    { provider: 'linkedin', name: 'LinkedIn', description: 'Coming soon.', mark: 'in', tone: 'bg-blue-600 text-white' },
    { provider: 'gmail', name: 'Gmail', description: 'Coming soon.', mark: 'M', tone: 'bg-red-50 text-red-500' },
    { provider: 'notion', name: 'Notion', description: 'Coming soon.', mark: 'N', tone: 'bg-slate-100 text-slate-900' },
    { provider: 'calendar', name: 'Calendar', description: 'Coming soon.', mark: '31', tone: 'bg-blue-50 text-blue-600' },
  ];
  return (
    <div className="space-y-4">
      <section className="flex items-center gap-3 rounded-2xl border bg-card p-4"><span className="grid size-12 place-items-center rounded-xl bg-emerald-100 text-emerald-600"><Link2 className="size-6" /></span><div><h2 className="text-xl font-bold">Connected Accounts</h2><p className="text-sm text-muted-foreground">Integrate with other services to save time and enhance your experience.</p></div></section>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.25fr)_minmax(330px,.9fr)]">
      <Card><CardHeader title="Available Connections" subtitle="Connect your accounts to import data, sync activities, and get personalized insight." />
      <div className="space-y-2 px-4 pb-4">{available.map((service) => {
        const isLinked = linked.has(service.provider); const isOAuth = service.provider === 'google' || service.provider === 'github';
        return <div key={service.provider} className="flex items-center gap-3 rounded-xl border p-3"><span className={cn('grid size-10 shrink-0 place-items-center rounded-lg text-lg font-bold', service.tone)}>{service.mark}</span><div className="min-w-0 flex-1"><p className="text-sm font-semibold">{service.name}</p><p className="text-xs text-muted-foreground">{service.description}</p></div>{isLinked ? <Button size="sm" variant="destructive-outline" onClick={() => disconnect(service.provider)}>Disconnect</Button> : <Button size="sm" disabled={isOAuth && !providers?.[service.provider]} onClick={() => isOAuth ? (window.location.href = `/api/auth/oauth/${service.provider}?link=1`) : toast.info(`${service.name} integration is coming soon`)}>Connect</Button>}</div>;
      })}</div></Card>
      <aside className="space-y-4"><Card><CardHeader title="Connected Accounts" subtitle="Manage and disconnect your linked accounts." /> <div className="space-y-2 px-4 pb-4">{connections?.items.length ? connections.items.map((item) => <div key={item.provider} className="flex items-center gap-3 rounded-xl border p-3"><span className="grid size-9 place-items-center rounded-lg bg-primary-soft font-bold text-primary">{item.provider[0].toUpperCase()}</span><div className="min-w-0 flex-1"><p className="text-sm font-semibold capitalize">{item.provider}</p><p className="text-xs text-muted-foreground">Connected account</p></div><Button size="sm" variant="ghost" onClick={() => disconnect(item.provider)}>Disconnect</Button></div>) : <p className="rounded-xl bg-muted p-4 text-center text-sm text-muted-foreground">No accounts connected yet.</p>}</div></Card><Card><CardHeader title="Account Permissions" subtitle="Control what connected apps can access." /><div className="px-4 pb-4">{['Google Permissions','GitHub Permissions','Third-party App Permissions'].map((title) => <button key={title} onClick={() => toast.info('Permission management is coming soon')} className="flex w-full items-center gap-3 border-t py-3 text-left first:border-t-0"><Shield className="size-5 text-primary" /><span className="flex-1"><span className="block text-sm font-semibold">{title}</span><span className="text-xs text-muted-foreground">Review connected app access</span></span><ChevronRight className="size-4 text-muted-foreground" /></button>)}</div></Card></aside>
      </div>
    </div>
  );
}

function DataSection() {
  const confirm = useConfirm();
  const navigate = useNavigate();
  const { user, endSession } = useAuth();
  const [password, setPassword] = useState('');
  const [deleteError, setDeleteError] = useState<string>();
  const [needsReauth, setNeedsReauth] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const hasPassword = user?.hasPassword ?? true;

  const deleteAccount = async () => {
    if (!(await confirm({ title: 'Delete account?', message: 'All of your data will be permanently deleted.', confirmLabel: 'Delete Account' }))) return;
    setDeleting(true);
    setDeleteError(undefined);
    try {
      await api.del('/me', { currentPassword: password || undefined });
      endSession();
      navigate('/login', { replace: true });
    } catch (e) {
      if (isReauthError(e)) setNeedsReauth(true);
      else if (e instanceof ApiError && e.fields?.currentPassword) setDeleteError(e.fields.currentPassword[0]);
      else toast.error((e as Error).message);
    } finally {
      setDeleting(false);
    }
  };

  const actions = [
    ['Download My Data', 'Export core learning, career, health and schedule records (JSON; limits apply).', Download, () => window.open('/api/me/export?format=json', '_blank')],
    ['Download Additional Data', 'Export preferences, communication, documents, tags and activity records (JSON; limits apply).', Download, () => window.open('/api/me/export?format=json&group=additional', '_blank')],
    ['View My Data', 'See what data we store about you.', Database, () => toast.info('Your account data is securely stored in ProgressStack.')],
    ['Request Data Deletion', 'Permanently delete your account and data.', Trash2, () => document.getElementById('delete-account')?.scrollIntoView({ behavior: 'smooth' })],
  ] as const;
  return (
    <div className="space-y-4">
      <section className="flex items-center gap-3 rounded-2xl border bg-card p-4"><span className="grid size-12 place-items-center rounded-xl bg-blue-100 text-primary"><Shield className="size-7" /></span><div><h2 className="text-xl font-bold">Data & Privacy</h2><p className="text-sm text-muted-foreground">Control your data, privacy settings and account security.</p></div></section>
      <div className="grid gap-4 xl:grid-cols-2">
      <Card>
        <CardHeader title="Privacy Settings" subtitle="Your ProgressStack account is private." icon={<Shield className="text-primary" />} />
        <p className="px-5 pb-5 text-sm text-muted-foreground">
          There is no public profile. Your applications, study logs and journal stay visible only to you. Social sharing options are not offered in this release.
        </p>
      </Card>
      <Card><CardHeader title="Personal Data" subtitle="View, export or manage your personal data." icon={<Database className="text-primary" />} /><div className="px-4 pb-4">{actions.map(([title, description, Icon, onClick]) => <button key={title} onClick={onClick} className="flex w-full items-center gap-3 border-t py-3 text-left first:border-t-0"><span className="rounded-lg bg-primary-soft p-2 text-primary"><Icon className="size-5" /></span><span className="flex-1"><span className="block text-sm font-semibold">{title}</span><span className="text-xs text-muted-foreground">{description}</span></span><ChevronRight className="size-4 text-muted-foreground" /></button>)}</div></Card>
      <Card><CardHeader title="Data Usage" subtitle="See how your data is used and protected." icon={<Database className="text-primary" />} /><div className="px-4 pb-4">{['Data We Collect','How We Use Your Data','Data Sharing','Our Privacy Policy'].map((title) => <button key={title} onClick={() => toast.info(`${title} details are coming soon`)} className="flex w-full items-center gap-3 border-t py-3 text-left first:border-t-0"><span className="rounded-lg bg-muted p-2"><Database className="size-5 text-primary" /></span><span className="flex-1"><span className="block text-sm font-semibold">{title}</span><span className="text-xs text-muted-foreground">Learn about your privacy and protection.</span></span><ChevronRight className="size-4 text-muted-foreground" /></button>)}</div></Card>
      <Card><CardHeader title="Activity & Security" subtitle="Manage your account activity and security." icon={<Shield className="text-primary" />} /><div className="px-4 pb-4">{['Recent Login Activity','Active Sessions','Two-Factor Authentication','Account Activity Log'].map((title) => <button key={title} onClick={() => toast.info(`${title} is coming soon`)} className="flex w-full items-center gap-3 border-t py-3 text-left first:border-t-0"><span className="rounded-lg bg-primary-soft p-2 text-primary"><Shield className="size-5" /></span><span className="flex-1"><span className="block text-sm font-semibold">{title}</span><span className="text-xs text-muted-foreground">Review your account security.</span></span><ChevronRight className="size-4 text-muted-foreground" /></button>)}</div></Card>
      </div>
      <Card id="delete-account" className="border-destructive/40 bg-red-50/40 dark:bg-destructive/5">
        <CardHeader title="Danger Zone" icon={<ShieldAlert className="text-destructive" />} subtitle="These actions are permanent and cannot be undone." />
        <div className="space-y-3 border-t px-5 py-4">
          {needsReauth && !hasPassword && <ReauthNotice tab="data" action="delete your account" />}
          <div className="flex flex-wrap items-start gap-3">
            {hasPassword ? (
              <Field label="Enter your current password to confirm" className="min-w-64 flex-1" error={deleteError}>
                <Input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
              </Field>
            ) : (
              <p className="min-w-64 flex-1 text-sm text-muted-foreground">You'll need to have signed in with your connected account in the last 10 minutes.</p>
            )}
            <Button variant="destructive" className={cn(hasPassword && 'mt-6')} loading={deleting} disabled={hasPassword && !password} onClick={deleteAccount}>
              <Trash2 /> Delete My Account
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}

const RING_COLORS = ['#1677ff', '#7c3aed', '#10b981', '#f59e0b'];

function NotSetYet({ text = 'Not set yet' }: { text?: string }) {
  return <p className="mt-1 text-sm italic text-muted-foreground">{text}</p>;
}

function ProfileDashboard({ onTab }: { onTab: (tab: string) => void }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data: summary, isError, refetch, isLoading } = useApiQuery<ProfileSummary>(['profile-summary'], '/me/profile-summary');
  if (!user) return null;

  const career = summary?.career;
  const learning = summary?.learning;
  const focus = summary?.focus ?? [];
  const targets = summary?.activeTargets ?? [];
  const streak = learning?.studyStreak ?? 0;
  const show = (v: number | undefined | null) => (v === undefined || v === null ? '—' : v);

  return (
    <div className="grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_350px]">
      <div className="min-w-0 space-y-4">
        <PageHeader title="Profile" subtitle="Manage your account, preferences, goals and track your journey." actions={<Button variant="gradient" onClick={() => onTab('profileInfo')}><Pencil /> Edit Profile</Button>} />
        {isError && (
          <div className="rounded-xl border border-destructive/40 bg-destructive/5 p-3 text-sm">
            Could not load profile stats.{' '}
            <Button size="sm" variant="outline" onClick={() => refetch()}>Retry</Button>
          </div>
        )}
        <Card className="p-5">
          <div className="flex flex-wrap items-center gap-5">
            <UserAvatar name={user.fullName} avatarKey={user.avatarKey} size={104} />
            <div className="min-w-0 flex-1">
              <h2 className="break-words text-2xl font-bold">{user.fullName}</h2>
              {user.headline ? <p className="mt-1 text-sm font-medium">{user.headline}</p> : null}
              <p className="mt-1 break-all text-sm text-muted-foreground">{user.email}</p>
              <p className="mt-2 max-w-xl text-sm text-muted-foreground">
                {[user.location, user.currentRole, user.experience ? labelOf(user.experience) : null].filter(Boolean).join(' · ') ||
                  `Member since ${fmtDate(user.createdAt)}`}
              </p>
            </div>
            <div className="grid w-full grid-cols-2 gap-4 border-t pt-4 text-center sm:w-auto sm:grid-cols-4 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-5">
              <div><b className="text-xl">{show(career?.totalApplications)}</b><p className="text-xs text-muted-foreground">Applications</p></div>
              <div><b className="text-xl">{show(career?.interviews)}</b><p className="text-xs text-muted-foreground">Interviews</p></div>
              <div><b className="text-xl">{show(learning?.topics)}</b><p className="text-xs text-muted-foreground">Study<br />Topics</p></div>
              <div><b className="text-xl">{learning ? fmtHours(learning.studyMinutesThisMonth) : '—'}</b><p className="text-xs text-muted-foreground">Study Time<br />this month</p></div>
            </div>
          </div>
        </Card>
        <div className="flex gap-1 overflow-x-auto rounded-xl border bg-card p-1">
          {[
            ['Overview', null],
            ['Preferences', 'preferences'],
            ['Notifications', 'notifications'],
            ['Account', 'account'],
            ['Appearance', 'appearance'],
          ].map(([label, tab]) => (
            <button key={label} onClick={() => tab && onTab(tab)} className="shrink-0 rounded-lg px-3 py-2 text-sm hover:bg-muted">
              {label}
            </button>
          ))}
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <Card className="p-4"><div className="flex gap-3"><span className="rounded-xl bg-primary-soft p-3 text-primary"><Target className="size-5" /></span><div><p className="font-semibold">Career Goal</p>{user.careerGoal ? <p className="mt-1 text-sm text-muted-foreground">{user.careerGoal}</p> : <NotSetYet />}</div></div></Card>
          <Card className="p-4"><div className="flex gap-3"><span className="rounded-xl bg-primary-soft p-3 text-primary"><BookOpen className="size-5" /></span><div><p className="font-semibold">Current Focus</p>{focus.length ? <p className="mt-1 text-sm text-muted-foreground">{focus.join(', ')}</p> : <NotSetYet text="No study topics in progress" />}</div></div></Card>
          <Card className="p-4"><div className="flex gap-3"><span className="rounded-xl bg-primary-soft p-3 text-primary"><Briefcase className="size-5" /></span><div><p className="font-semibold">Target Role</p>{user.targetRole ? <p className="mt-1 text-sm text-muted-foreground">{user.targetRole}</p> : <NotSetYet />}</div></div></Card>
        </div>
        <div className="grid gap-4 lg:grid-cols-[1.5fr_0.8fr]">
          <Card><CardHeader title="Goal Progress" action={<Button variant="link" size="sm" onClick={() => navigate('/targets')}>View All</Button>} />
            {targets.length ? (
              <div className="grid grid-cols-2 gap-3 px-5 pb-5 sm:grid-cols-4">{targets.map((t, i) => { const value = `${pct(t.currentValue ?? 0, t.targetValue)}%`; const color = RING_COLORS[i % RING_COLORS.length]; return <div key={t.id} className="text-center"><div className="mx-auto grid size-20 place-items-center rounded-full" style={{ background: `conic-gradient(${color} ${value}, var(--muted) 0)` }}><span className="grid size-14 place-items-center rounded-full bg-card text-sm font-bold">{value}</span></div><p className="mt-2 truncate text-xs font-medium" title={t.title}>{t.title}</p><p className="text-xs text-muted-foreground">{t.currentValue ?? 0} / {t.targetValue}</p></div>; })}</div>
            ) : (
              <EmptyState icon={<Target />} title="No active targets" description="Set a target to track your progress here." action={<Button size="sm" variant="outline" onClick={() => navigate('/targets?new=1')}>Add Target</Button>} />
            )}
          </Card>
          <Card>
            <CardHeader title="Summary" />
            <div className="space-y-2 px-5 pb-5 text-sm">
              <p><b>{learning ? fmtHours(learning.studyMinutesThisMonth) : isLoading ? '…' : '—'}</b> Study time this month</p>
              <p><b>{show(career?.totalApplications)}</b> Applications</p>
              <p><b>{show(career?.interviews)}</b> Interviews</p>
              <p><b>{show(career?.offers)}</b> Offers</p>
              <p><b>{show(summary?.personalDevelopment.communicationEntries)}</b> Communication entries</p>
              <p><b>{show(summary?.development.codeChanges)}</b> Code changes</p>
            </div>
          </Card>
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader title="Development" />
            <div className="space-y-2 px-5 pb-5 text-sm">
              <p><b>{show(summary?.personalDevelopment.journalEntries)}</b> Journal entries</p>
              <p><b>{show(summary?.personalDevelopment.weakPointsResolved)}</b> / {show(summary?.personalDevelopment.weakPoints)} weak points resolved</p>
              <p><b>{show(summary?.development.microservicesTouched)}</b> Microservices touched</p>
              <p><b>{show(summary?.personalDevelopment.communicationStreak)}</b> Communication streak (days)</p>
            </div>
          </Card>
          <Card><CardHeader title="Upcoming Goals" />
            {targets.length ? (
              <div className="space-y-2 px-5 pb-5 text-sm">{targets.map((t) => <div key={t.id} className="flex items-center justify-between gap-3"><span className="truncate">{t.title}</span><span className="shrink-0 text-xs text-muted-foreground">by {fmtDate(t.targetDate)}</span></div>)}</div>
            ) : (
              <EmptyState title="No upcoming goals" description="Targets with a future deadline will show up here." />
            )}
          </Card>
        </div>
      </div>
      <aside className="min-w-0 space-y-4 xl:pt-7">
        <Card className="p-5">
          <div className="flex items-center gap-3">
            <span className="rounded-xl bg-orange-100 p-3 text-orange-600"><Target className="size-6" /></span>
            <div>
              <p className="font-semibold">Study Streak</p>
              <p className="text-2xl font-bold">{summary ? `${streak} ${streak === 1 ? 'Day' : 'Days'}` : '—'}</p>
            </div>
          </div>
        </Card>
        <Card>
          <CardHeader title="Quick Settings" />
          <div className="pb-2">
            {[
              ['Edit Profile', 'profileInfo'],
              ['Preferences', 'preferences'],
              ['Notifications', 'notifications'],
              ['Account', 'account'],
              ['Appearance', 'appearance'],
              ['Export Data', 'data'],
            ].map(([label, tab]) => (
              <button key={label} onClick={() => onTab(tab)} className="flex w-full items-center gap-3 px-5 py-3 text-left text-sm hover:bg-muted">
                <span className="rounded-lg bg-primary-soft p-2 text-primary"><UserIcon className="size-4" /></span>
                <span className="flex-1">{label}</span>
                <ChevronRight className="size-4 text-muted-foreground" />
              </button>
            ))}
          </div>
        </Card>
        <Card className="border-destructive/30">
          <CardHeader title="Danger Zone" icon={<Trash2 />} />
          <button onClick={() => onTab('data')} className="flex w-full items-center gap-3 px-5 pb-5 text-left text-sm text-destructive">
            <Trash2 className="size-5" /> Delete Account
          </button>
        </Card>
      </aside>
    </div>
  );
}

export function SettingsPage() {
  const [params, setParams] = useSearchParams();
  const tab = TABS.find((t) => t.key === params.get('tab'))?.key ?? 'profileInfo';
  const setTab = (key: string) => setParams({ tab: key }, { replace: true });
  const reauthed = params.get('reauth') === '1';

  useEffect(() => {
    if (!reauthed) return;
    toast.success('Identity confirmed. You have 10 minutes to finish this change.');
    setParams({ tab }, { replace: true });
  }, [reauthed, setParams, tab]);

  if (!params.get('tab')) return <ProfileDashboard onTab={setTab} />;

  return (
    <>
      <div className="mb-5"><p className="text-sm text-muted-foreground">Profile <span className="mx-1">›</span> Account Settings <span className="mx-1">›</span> <span className="rounded bg-primary-soft px-2 py-0.5 text-primary">{tab === 'preferences' ? 'Preferences' : tab === 'appearance' ? 'Appearance' : tab === 'notifications' ? 'Notifications' : tab === 'connections' ? 'Connected Accounts' : tab === 'data' ? 'Data & Privacy' : 'Account Settings'}</span></p><PageHeader title="Account Settings" subtitle="Manage your account, security, notifications and preferences." /></div>
      <div className="grid min-w-0 grid-cols-1 gap-5 lg:grid-cols-[310px_minmax(0,1fr)]">
        <nav className="flex gap-1 overflow-x-auto rounded-2xl border bg-card p-2 lg:flex-col lg:p-3">
          <p className="hidden px-2 pb-2 pt-1 text-sm font-bold lg:block">Account Settings</p>
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={cn(
                'flex shrink-0 items-center gap-3 rounded-xl px-3 py-3 text-left text-sm transition',
                tab === t.key ? 'bg-primary-soft font-medium text-primary ring-1 ring-primary/20' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
              )}
            >
              <span className="rounded-lg bg-primary-soft p-2 text-primary"><t.icon className="size-4" /></span><span><span className="block font-semibold">{t.label}</span><span className="hidden text-xs font-normal text-muted-foreground xl:block">{t.key === 'notifications' ? 'Control what you get notified about' : t.key === 'preferences' || t.key === 'appearance' ? 'Customize your experience' : t.key === 'connections' ? 'Google, GitHub and other integrations' : t.key === 'data' ? 'Manage your data and privacy' : t.key === 'account' ? 'Manage your email and password' : 'Update your personal details'}</span></span>
            </button>
          ))}
        </nav>
        <div className="min-w-0 max-w-none">
          {tab === 'profileInfo' && <ProfileSection />}
          {tab === 'account' && <AccountSection />}
          {tab === 'notifications' && <NotificationsSection />}
          {tab === 'preferences' && <PreferencesSection />}
          {tab === 'appearance' && <AppearanceSection />}
          {tab === 'connections' && <ConnectionsSection />}
          {tab === 'data' && <DataSection />}
        </div>
      </div>
    </>
  );
}
