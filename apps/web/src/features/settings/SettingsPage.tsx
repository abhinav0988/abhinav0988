import { useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { z } from 'zod';
import { Bell, Camera, Check, Database, Download, KeyRound, Link2, Monitor, Moon, Palette, ShieldAlert, Sun, Trash2, User as UserIcon } from 'lucide-react';
import { JOB_TYPES, WORK_MODES, passwordSchema, type PreferencesInput, type User } from '@progressstack/shared';
import { ApiError, api } from '@/lib/api';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Field, Input, Select, toOptions } from '@/components/ui/form';
import { Card, CardHeader, Switch } from '@/components/ui/misc';
import { UserAvatar } from '@/components/shared/badges';
import { useConfirm } from '@/components/shared/confirm';
import { PageHeader } from '@/components/shared/StatCard';
import { useAuth } from '@/features/auth/AuthProvider';
import { DASHBOARD_WIDGETS } from '@/features/dashboard/widgets';

const TABS = [
  { key: 'profile', label: 'Profile', icon: UserIcon },
  { key: 'account', label: 'Email & Password', icon: KeyRound },
  { key: 'notifications', label: 'Notifications', icon: Bell },
  { key: 'preferences', label: 'Preferences', icon: Palette },
  { key: 'connections', label: 'Connected Accounts', icon: Link2 },
  { key: 'data', label: 'Data & Privacy', icon: Database },
] as const;

const COLORS: { value: NonNullable<PreferencesInput['primaryColor']>; hex: string }[] = [
  { value: 'blue', hex: '#2563eb' },
  { value: 'violet', hex: '#7c3aed' },
  { value: 'pink', hex: '#db2777' },
  { value: 'orange', hex: '#ea580c' },
  { value: 'green', hex: '#16a34a' },
  { value: 'teal', hex: '#0d9488' },
];

const NOTIFICATION_OPTIONS = [
  { key: 'interviewReminders', label: 'Interview reminders', description: 'A reminder when an interview is less than 24 hours away.' },
  { key: 'followUpReminders', label: 'Follow-up reminders', description: 'When an application follow-up date is today or tomorrow.' },
  { key: 'taskReminders', label: 'Task reminders', description: 'Tasks that are due today.' },
  { key: 'targetAlerts', label: 'Target alerts', description: 'When a manually tracked target passes its deadline.' },
];

const EXPORT_ENTITIES = [
  'companies',
  'applications',
  'interviews',
  'study_topics',
  'daily_logs',
  'targets',
  'tasks',
  'notes',
  'resources',
  'calendar_events',
  'code_changes',
  'journal_entries',
  'weak_points',
];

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
  const [name, setName] = useState(user?.fullName ?? '');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  if (!user) return null;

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
        <Field label="Full Name" required>
          <Input value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <div className="flex justify-end">
          <Button
            variant="gradient"
            loading={saving}
            disabled={!name.trim() || name === user.fullName}
            onClick={async () => {
              setSaving(true);
              try {
                await patch({ fullName: name.trim() });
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
  .object({ currentPassword: z.string().min(1, 'Required'), newPassword: passwordSchema, confirm: z.string() })
  .refine((v) => v.newPassword === v.confirm, { message: 'Passwords do not match', path: ['confirm'] });

function AccountSection() {
  const { user, setUser } = useAuth();
  const [email, setEmail] = useState(user?.email ?? '');
  const [savingEmail, setSavingEmail] = useState(false);
  const form = useForm<z.infer<typeof passwordForm>>({ resolver: zodResolver(passwordForm), defaultValues: { currentPassword: '', newPassword: '', confirm: '' } });
  if (!user) return null;

  const changePassword = form.handleSubmit(async ({ currentPassword, newPassword }) => {
    try {
      await api.patch('/me/password', { currentPassword, newPassword });
      toast.success('Password changed');
      form.reset();
    } catch (e) {
      if (e instanceof ApiError && e.status === 400) form.setError('currentPassword', { message: e.message });
      else toast.error((e as Error).message);
    }
  });

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader title="Email Address" />
        <div className="flex flex-wrap items-end gap-3 px-5 pb-5">
          <Field label="Email" className="min-w-64 flex-1">
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <Button
            variant="outline"
            loading={savingEmail}
            disabled={!email || email === user.email}
            onClick={async () => {
              setSavingEmail(true);
              try {
                const res = await api.patch<{ user: User }>('/me/profile', { email });
                setUser(res.user);
                toast.success('Email updated');
              } catch (e) {
                toast.error((e as Error).message);
              } finally {
                setSavingEmail(false);
              }
            }}
          >
            Update Email
          </Button>
        </div>
      </Card>
      <Card>
        <CardHeader title="Change Password" subtitle="At least 6 characters with a number and a special character." />
        <form onSubmit={changePassword} className="grid gap-4 px-5 pb-5 sm:grid-cols-2">
          <Field label="Current Password" required error={form.formState.errors.currentPassword?.message} className="sm:col-span-2">
            <Input type="password" autoComplete="current-password" {...form.register('currentPassword')} />
          </Field>
          <Field label="New Password" required error={form.formState.errors.newPassword?.message}>
            <Input type="password" autoComplete="new-password" {...form.register('newPassword')} />
          </Field>
          <Field label="Confirm New Password" required error={form.formState.errors.confirm?.message}>
            <Input type="password" autoComplete="new-password" {...form.register('confirm')} />
          </Field>
          <div className="flex justify-end sm:col-span-2">
            <Button type="submit" variant="gradient" loading={form.formState.isSubmitting}>
              Change Password
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}

function NotificationsSection() {
  const { preferences, updatePreferences } = useAuth();
  const settings = preferences?.notificationSettings ?? {};
  return (
    <Card>
      <CardHeader title="In-app Notifications" subtitle="Reminders are generated hourly and appear in the bell menu." />
      <div className="px-5 pb-2">
        {NOTIFICATION_OPTIONS.map((o) => (
          <Row key={o.key} title={o.label} description={o.description}>
            <Switch
              checked={settings[o.key] !== false}
              onCheckedChange={(v) => updatePreferences({ notificationSettings: { ...settings, [o.key]: v } })}
            />
          </Row>
        ))}
      </div>
    </Card>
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
      <Card>
        <CardHeader title="Appearance" />
        <div className="space-y-5 px-5 pb-5">
          <div>
            <p className="mb-2 text-sm font-medium">Theme</p>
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
                  className={cn('flex flex-col items-center gap-2 rounded-xl border p-4 text-sm transition hover:bg-muted', preferences.theme === t.value && 'border-primary ring-2 ring-primary/30')}
                >
                  <t.icon className="size-5" />
                  {t.label}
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
                  aria-label={c.value}
                >
                  {preferences.primaryColor === c.value && <Check className="size-4 text-white" />}
                </button>
              ))}
            </div>
          </div>
        </div>
      </Card>

      <Card>
        <CardHeader title="Regional" />
        <div className="grid gap-4 px-5 pb-5 sm:grid-cols-3">
          <Field label="Timezone">
            <Select options={timezones().map((z) => ({ value: z, label: z }))} value={preferences.timezone} onChange={(e) => save({ timezone: e.target.value })} />
          </Field>
          <Field label="Date Format">
            <Select
              options={['dd MMM yyyy', 'dd/MM/yyyy', 'MM/dd/yyyy', 'yyyy-MM-dd'].map((f) => ({ value: f, label: f }))}
              value={preferences.dateFormat ?? 'dd MMM yyyy'}
              onChange={(e) => save({ dateFormat: e.target.value })}
            />
          </Field>
          <Field label="Week Starts On">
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
        <CardHeader title="Study Goal" />
        <div className="px-5 pb-5">
          <Row title="Daily study goal" description="Used by the dashboard's study goal ring.">
            <Select
              options={[60, 120, 180, 240, 300, 360, 480].map((m) => ({ value: String(m), label: `${m / 60} hours` }))}
              value={String(preferences.dailyStudyGoalMin)}
              onChange={(e) => save({ dailyStudyGoalMin: Number(e.target.value) })}
            />
          </Row>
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
          <div className="flex justify-end sm:col-span-2">
            <Button variant="outline" onClick={() => save({ applicationDefaults: defaults }).then(() => toast.success('Defaults saved'))}>
              Save Defaults
            </Button>
          </div>
        </div>
      </Card>

      <Card>
        <CardHeader title="Dashboard Widgets" subtitle="Choose what shows on your dashboard." />
        <div className="grid gap-x-6 px-5 pb-3 sm:grid-cols-2">
          {DASHBOARD_WIDGETS.map((w) => (
            <Row key={w.key} title={w.label}>
              <Switch checked={widgets[w.key] !== false} onCheckedChange={(v) => save({ dashboardWidgets: { ...widgets, [w.key]: v } })} />
            </Row>
          ))}
        </div>
      </Card>
    </div>
  );
}

function ConnectionsSection() {
  const confirm = useConfirm();
  const qc = useQueryClient();
  const { data: providers } = useQuery({ queryKey: ['oauth-providers'], queryFn: () => api.get<Record<string, boolean>>('/auth/oauth/providers') });
  const { data: connections } = useQuery({ queryKey: ['connections'], queryFn: () => api.get<{ items: { provider: string; createdAt: number | null }[] }>('/me/connections') });
  const linked = new Set(connections?.items.map((c) => c.provider));

  return (
    <Card>
      <CardHeader title="Connected Accounts" subtitle="Sign in faster with Google or GitHub." />
      <div className="px-5 pb-2">
        {(['google', 'github'] as const).map((p) => {
          const available = providers?.[p];
          const isLinked = linked.has(p);
          return (
            <Row key={p} title={p === 'google' ? 'Google' : 'GitHub'} description={isLinked ? 'Connected' : available ? 'Not connected' : 'Not configured on this server'}>
              {isLinked ? (
                <Button
                  variant="destructive-outline"
                  size="sm"
                  onClick={async () => {
                    if (!(await confirm({ message: `Disconnect ${p}? Make sure you can still sign in with your password.`, confirmLabel: 'Disconnect' }))) return;
                    await api.del(`/me/connections/${p}`);
                    qc.invalidateQueries({ queryKey: ['connections'] });
                    toast.success('Disconnected');
                  }}
                >
                  Disconnect
                </Button>
              ) : (
                <Button variant="outline" size="sm" disabled={!available} onClick={() => (window.location.href = `/api/auth/oauth/${p}?link=1`)}>
                  Connect
                </Button>
              )}
            </Row>
          );
        })}
      </div>
    </Card>
  );
}

function DataSection() {
  const confirm = useConfirm();
  const navigate = useNavigate();
  const { user, endSession } = useAuth();
  const [entity, setEntity] = useState('applications');
  const [typed, setTyped] = useState('');

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader title="Export Data" subtitle="Download your data at any time." />
        <div className="px-5 pb-2">
          <Row title="Export as CSV" description="One file per data type.">
            <div className="flex gap-2">
              <div className="w-44">
                <Select options={toOptions(EXPORT_ENTITIES)} value={entity} onChange={(e) => setEntity(e.target.value)} />
              </div>
              <Button variant="outline" onClick={() => window.open(`/api/me/export?entity=${entity}`, '_blank')}>
                <Download /> CSV
              </Button>
            </div>
          </Row>
          <Row title="Export everything" description="All your data in a single JSON file.">
            <Button variant="outline" onClick={() => window.open('/api/me/export?format=json', '_blank')}>
              <Download /> JSON
            </Button>
          </Row>
        </div>
      </Card>
      <Card className="border-destructive/40">
        <CardHeader title="Delete Account" icon={<ShieldAlert />} subtitle="Permanently delete your account, data and uploaded files. This cannot be undone." />
        <div className="flex flex-wrap items-end gap-3 px-5 pb-5">
          <Field label={`Type your email (${user?.email}) to confirm`} className="min-w-64 flex-1">
            <Input value={typed} onChange={(e) => setTyped(e.target.value)} />
          </Field>
          <Button
            variant="destructive"
            disabled={typed.trim().toLowerCase() !== user?.email}
            onClick={async () => {
              if (!(await confirm({ title: 'Delete account?', message: 'All of your data will be permanently deleted.', confirmLabel: 'Delete Account' }))) return;
              await api.del('/me');
              endSession();
              navigate('/login', { replace: true });
            }}
          >
            <Trash2 /> Delete Account
          </Button>
        </div>
      </Card>
    </div>
  );
}

export function SettingsPage() {
  const [params, setParams] = useSearchParams();
  const tab = TABS.find((t) => t.key === params.get('tab'))?.key ?? 'profile';
  const setTab = (key: string) => setParams({ tab: key }, { replace: true });

  return (
    <>
      <PageHeader title="Settings" subtitle="Manage your profile, preferences and data." />
      <div className="grid gap-5 lg:grid-cols-[220px_minmax(0,1fr)]">
        <nav className="flex gap-1 overflow-x-auto lg:flex-col">
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={cn(
                'flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm transition',
                tab === t.key ? 'bg-primary-soft font-medium text-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
              )}
            >
              <t.icon className="size-4" />
              {t.label}
            </button>
          ))}
        </nav>
        <div className="max-w-3xl">
          {tab === 'profile' && <ProfileSection />}
          {tab === 'account' && <AccountSection />}
          {tab === 'notifications' && <NotificationsSection />}
          {tab === 'preferences' && <PreferencesSection />}
          {tab === 'connections' && <ConnectionsSection />}
          {tab === 'data' && <DataSection />}
        </div>
      </div>
    </>
  );
}
