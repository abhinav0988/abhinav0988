import { useState, type ReactNode } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import {
  ArrowRight,
  BarChart3,
  Briefcase,
  Building2,
  Check,
  Database,
  Eye,
  EyeOff,
  GraduationCap,
  Lock,
  Mail,
  Shield,
  ShieldCheck,
  Target,
  User,
} from 'lucide-react';
import { forgotPasswordSchema, loginSchema, resetPasswordSchema, signupSchema } from '@progressstack/shared';
import { ApiError, api } from '@/lib/api';
import { toast } from 'sonner';
import '@fontsource/caveat/latin-600.css';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/form';
import heroImage from '@/assets/auth-hero.jpg';
import { useAuth } from './AuthProvider';

export function BrandMark({ className, light, compact }: { className?: string; light?: boolean; compact?: boolean }) {
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-violet-600 shadow-lg shadow-indigo-500/30">
        <Briefcase className="size-5 text-white" />
      </div>
      {!compact && <span className={cn('text-xl font-bold tracking-tight', light && 'text-white')}>ProgressStack</span>}
    </div>
  );
}

function Hero() {
  const features = [
    { icon: <Building2 />, label: ['Track', 'Companies'], tone: 'from-blue-500 to-blue-700' },
    { icon: <GraduationCap />, label: ['Plan', 'Your Study'], tone: 'from-violet-500 to-purple-700' },
    { icon: <BarChart3 />, label: ['Analyze', 'Progress'], tone: 'from-teal-400 to-emerald-700' },
    { icon: <Target />, label: ['Achieve', 'Your Goals'], tone: 'from-amber-400 to-orange-600' },
  ];
  const pillars = [
    ['Plan', 'bg-sky-400'],
    ['Track', 'bg-violet-500'],
    ['Improve', 'bg-emerald-400'],
    ['Grow', 'bg-amber-400'],
  ];
  return (
    <div className="relative hidden overflow-hidden bg-[#0b1437] text-white md:block">
      <img src={heroImage} alt="" className="absolute inset-0 size-full object-cover object-bottom" />
      <div className="absolute inset-0 bg-gradient-to-b from-[#0b1437] via-[#0b1437]/70 via-45% to-transparent to-70%" />
      <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#0b1437]/90 to-transparent" />

      <div className="relative flex h-full flex-col p-8 xl:p-12">
        <div className="flex items-start justify-between gap-4">
          <BrandMark light />
          <p className="-rotate-6 pt-2 font-['Caveat',cursive] text-2xl font-semibold leading-6 text-white/90">
            Small Steps
            <br />
            <span className="pl-4">Big Opportunities</span>
          </p>
        </div>

        <h1 className="mt-10 text-4xl leading-[1.1] font-extrabold tracking-tight lg:text-[2.75rem] xl:text-[3.25rem]">
          Track Your
          <br />
          <span className="bg-gradient-to-r from-sky-300 via-violet-300 to-fuchsia-300 bg-clip-text text-transparent">Dream Career</span>
          <br />
          One Step at a Time
        </h1>
        <p className="mt-4 max-w-sm text-base text-white/80 lg:max-w-md lg:text-lg">
          Stay organized, track applications, prepare smarter, and land your dream job.
        </p>

        <div className="mt-7 flex gap-5 lg:gap-8">
          {features.map((f) => (
            <div key={f.label[0]} className="flex flex-col items-center gap-1 text-center text-xs leading-tight text-white/90 lg:text-sm">
              <div className={cn('mb-1.5 flex size-12 items-center justify-center rounded-xl bg-gradient-to-br shadow-lg ring-1 ring-white/15 lg:size-14 [&_svg]:size-6 lg:[&_svg]:size-7', f.tone)}>
                {f.icon}
              </div>
              <span>{f.label[0]}</span>
              <span>{f.label[1]}</span>
            </div>
          ))}
        </div>

        <div className="mt-auto flex items-start gap-4 text-base font-semibold">
          {pillars.map(([word, color], i) => (
            <div key={word} className="flex items-start gap-4">
              {i > 0 && <span className="text-white/40">|</span>}
              <div className="flex flex-col items-center gap-2">
                {word}
                <span className={cn('h-1 w-12 rounded-full', color)} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function AuthLayout({
  children,
  footer,
}: {
  children: ReactNode;
  footer: { prompt: string; to: string; action: string };
}) {
  const { user, loading } = useAuth();
  if (!loading && user) return <Navigate to="/" replace />;
  return (
    <div className="grid min-h-full md:grid-cols-[1.25fr_1fr]">
      <Hero />
      <div className="relative flex flex-col overflow-hidden bg-gradient-to-br from-slate-50 via-indigo-50/60 to-violet-50 dark:from-background dark:via-background dark:to-background">
        <div className="pointer-events-none absolute -top-24 -right-24 size-80 rounded-full bg-violet-200/40 blur-3xl dark:bg-violet-500/10" />
        <div className="pointer-events-none absolute -bottom-32 -left-16 size-96 rounded-full bg-sky-200/40 blur-3xl dark:bg-sky-500/10" />
        <div className="relative flex flex-1 items-center justify-center px-4 py-10 sm:px-8">
          <div className="w-full max-w-md rounded-3xl border bg-card p-7 shadow-xl shadow-indigo-500/5 sm:p-9">
            {children}
            <div className="mt-6">
              <div className="mb-4 flex items-center gap-3 text-xs text-muted-foreground">
                <span className="h-px flex-1 bg-border" /> {footer.prompt} <span className="h-px flex-1 bg-border" />
              </div>
              <Link
                to={footer.to}
                className="mx-auto flex h-10 w-fit items-center gap-2 rounded-full border border-primary/30 bg-primary-soft/50 px-7 text-sm font-medium text-primary transition-colors hover:bg-primary-soft"
              >
                {footer.action} <ArrowRight className="size-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function DataSafeNote() {
  const points = [
    { icon: <Lock />, title: 'Secure Sign-In', sub: '256-bit encryption' },
    { icon: <Shield />, title: 'Your Privacy', sub: 'Never shared' },
    { icon: <Database />, title: 'Encrypted Data', sub: 'Always protected' },
  ];
  return (
    <div className="mt-6 rounded-2xl border border-primary/10 bg-gradient-to-br from-primary-soft/70 to-violet-50/60 p-4 dark:to-violet-500/5">
      <div className="flex items-center gap-4">
        <div className="flex size-14 shrink-0 items-center justify-center rounded-full bg-card shadow-md shadow-indigo-500/10">
          <ShieldCheck className="size-8 fill-primary text-white dark:text-card" />
        </div>
        <div>
          <p className="text-sm font-semibold">Your Data is Safe</p>
          <p className="text-xs text-muted-foreground">We keep your information secure and private with industry-standard encryption.</p>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-3 divide-x divide-primary/10 border-t border-primary/10 pt-3">
        {points.map((p) => (
          <div key={p.title} className="flex flex-col items-center gap-0.5 px-1 text-center">
            <span className="mb-1 text-primary [&_svg]:size-4.5">{p.icon}</span>
            <span className="text-xs font-medium">{p.title}</span>
            <span className="text-[11px] text-muted-foreground">{p.sub}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function AuthInput({
  icon,
  label,
  error,
  type = 'text',
  ...props
}: { icon: ReactNode; label: string; error?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  const [show, setShow] = useState(false);
  const isPassword = type === 'password';
  return (
    <div>
      <label className="flex items-center gap-3 rounded-xl border border-input bg-card px-4 py-2 focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/20">
        <span className="text-muted-foreground [&_svg]:size-4.5">{icon}</span>
        <span className="flex flex-1 flex-col">
          <span className="text-xs font-medium">{label}</span>
          <input type={isPassword && show ? 'text' : type} className="bg-transparent text-sm outline-none placeholder:text-muted-foreground/70" {...props} />
        </span>
        {isPassword && (
          <button type="button" onClick={() => setShow(!show)} className="text-muted-foreground" aria-label={show ? 'Hide password' : 'Show password'}>
            {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        )}
      </label>
      {error && <p className="mt-1 text-xs text-destructive">{error}</p>}
    </div>
  );
}

type AuthCapabilities = { google: boolean; github: boolean; passwordReset: boolean };

function useAuthCapabilities() {
  return useQuery({
    queryKey: ['auth-capabilities'],
    queryFn: () => api.get<AuthCapabilities>('/auth/capabilities'),
    staleTime: Infinity,
  });
}

function OAuthButtons() {
  const { data } = useAuthCapabilities();
  if (!data?.google && !data?.github) {
    return (
      <p className="mt-5 text-center text-xs text-muted-foreground">
        Google / GitHub sign-in is not configured on this server yet.
      </p>
    );
  }
  return (
    <div className="mt-5 space-y-2">
      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" /> or continue with <span className="h-px flex-1 bg-border" />
      </div>
      <div className="grid grid-cols-2 gap-2">
        {data.google && (
          <a href="/api/auth/oauth/google" className="flex h-10 items-center justify-center rounded-xl border text-sm font-medium hover:bg-muted">
            Google
          </a>
        )}
        {data.github && (
          <a href="/api/auth/oauth/github" className="flex h-10 items-center justify-center rounded-xl border text-sm font-medium hover:bg-muted">
            GitHub
          </a>
        )}
      </div>
    </div>
  );
}

function CardTitle({ title, subtitle }: { title?: string; subtitle: string }) {
  return (
    <div className="mb-7 flex flex-col items-center gap-2 text-center">
      <div className="mb-1 flex size-16 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-violet-600 shadow-lg shadow-indigo-500/30">
        <Briefcase className="size-8 text-white" />
      </div>
      <h2 className="text-3xl font-bold tracking-tight">ProgressStack</h2>
      <p className="text-sm text-muted-foreground">
        {title && (
          <>
            <span className="text-foreground/80">{title}</span>
            <br />
          </>
        )}
        {subtitle}
      </p>
    </div>
  );
}

const signupFormSchema = signupSchema
  .extend({ confirmPassword: z.string() })
  .refine((v) => v.password === v.confirmPassword, { message: 'Passwords do not match', path: ['confirmPassword'] });

export function SignupPage() {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);
  const { register, handleSubmit, watch, formState } = useForm<z.infer<typeof signupFormSchema>>({
    resolver: zodResolver(signupFormSchema),
    defaultValues: { fullName: '', email: '', password: '', confirmPassword: '' },
  });
  const password = watch('password') ?? '';
  const rules = [
    { ok: password.length >= 6, label: 'At least 6 characters' },
    { ok: /\d/.test(password), label: 'Include a number' },
    { ok: /[^A-Za-z0-9]/.test(password), label: 'Include a special character (e.g. @, #, $)' },
  ];

  const onSubmit = handleSubmit(async ({ fullName, email, password: pw }) => {
    setServerError(null);
    try {
      await signup({ fullName, email, password: pw });
      navigate('/');
    } catch (e) {
      setServerError(e instanceof ApiError ? e.message : 'Something went wrong');
    }
  });

  return (
    <AuthLayout footer={{ prompt: 'Already have an account?', to: '/login', action: 'Login' }}>
      <CardTitle subtitle="Create your account and start tracking your career journey" />
      <form onSubmit={onSubmit} className="space-y-3">
        <AuthInput icon={<User />} label="Full Name" placeholder="Enter your full name" error={formState.errors.fullName?.message} {...register('fullName')} />
        <AuthInput icon={<Mail />} label="Email Address" type="email" placeholder="Enter your email address" error={formState.errors.email?.message} {...register('email')} />
        <AuthInput icon={<Lock />} label="Password" type="password" placeholder="Create a password" {...register('password')} />
        <ul className="space-y-0.5 pl-1 text-xs">
          {rules.map((r) => (
            <li key={r.label} className={cn('flex items-center gap-1.5', r.ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground')}>
              <Check className="size-3.5" /> {r.label}
            </li>
          ))}
        </ul>
        <AuthInput
          icon={<Lock />}
          label="Confirm Password"
          type="password"
          placeholder="Confirm your password"
          error={formState.errors.confirmPassword?.message}
          {...register('confirmPassword')}
        />
        {serverError && <p className="text-sm text-destructive">{serverError}</p>}
        <Button type="submit" variant="gradient" size="lg" className="w-full" loading={formState.isSubmitting}>
          Create Account <ArrowRight />
        </Button>
      </form>
      <OAuthButtons />
      <p className="mt-4 text-center text-xs text-muted-foreground">By creating an account, you agree to our Terms of Service and Privacy Policy.</p>
      <DataSafeNote />
    </AuthLayout>
  );
}

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);
  const { register, handleSubmit, formState } = useForm<z.input<typeof loginSchema>, unknown, z.output<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '', remember: true },
  });

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    try {
      await login(values);
      navigate('/');
    } catch (e) {
      setServerError(e instanceof ApiError ? e.message : 'Something went wrong');
    }
  });

  return (
    <AuthLayout footer={{ prompt: 'New here?', to: '/signup', action: 'Create an account' }}>
      <CardTitle title="Welcome back!" subtitle="Login to your account and continue your journey" />
      <form onSubmit={onSubmit} className="space-y-4">
        <AuthInput icon={<Mail />} label="Email Address" type="email" placeholder="Enter your email address" error={formState.errors.email?.message} {...register('email')} />
        <AuthInput icon={<Lock />} label="Password" type="password" placeholder="Enter your password" error={formState.errors.password?.message} {...register('password')} />
        <div className="flex items-center justify-between text-sm">
          <label className="flex cursor-pointer items-center gap-2.5">
            <Checkbox className="size-5" {...register('remember')} />
            Remember me
          </label>
          <Link to="/forgot-password" className="font-medium text-primary hover:underline">
            Forgot password?
          </Link>
        </div>
        {serverError && <p className="text-sm text-destructive">{serverError}</p>}
        <Button type="submit" variant="gradient" size="lg" className="h-12 w-full text-base" loading={formState.isSubmitting}>
          Login <ArrowRight />
        </Button>
      </form>
      <OAuthButtons />
      <DataSafeNote />
    </AuthLayout>
  );
}

export function ForgotPasswordPage() {
  const { data: caps } = useAuthCapabilities();
  const [serverError, setServerError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [devUrl, setDevUrl] = useState<string | null>(null);
  const { register, handleSubmit, formState } = useForm<z.infer<typeof forgotPasswordSchema>>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    try {
      const res = await api.post<{ ok: boolean; message: string; resetUrl?: string }>('/auth/forgot-password', values);
      setDone(true);
      setDevUrl(res.resetUrl ?? null);
      toast.success(res.message);
    } catch (e) {
      setServerError(e instanceof ApiError ? e.message : 'Something went wrong');
    }
  });

  return (
    <AuthLayout footer={{ prompt: 'Remembered it?', to: '/login', action: 'Back to login' }}>
      <CardTitle title="Forgot password" subtitle="We'll send a reset link if password reset is enabled for this account" />
      {caps && !caps.passwordReset ? (
        <div className="space-y-3 text-sm text-muted-foreground">
          <p>Password reset by email is not configured on this server.</p>
          <p>Sign in with Google or GitHub if linked, or ask the admin to set <code className="text-xs">RESEND_API_KEY</code>.</p>
          <Link to="/login" className="inline-flex h-10 w-full items-center justify-center rounded-xl border text-sm font-medium hover:bg-muted">
            Back to login
          </Link>
        </div>
      ) : done ? (
        <div className="space-y-3 text-sm">
          <p className="text-muted-foreground">If an account with that email can reset its password, instructions were sent.</p>
          {devUrl && (
            <p className="rounded-xl border bg-muted/40 p-3 text-xs break-all">
              Dev reset link:{' '}
              <Link className="text-primary underline" to={devUrl.replace(/^https?:\/\/[^/]+/, '')}>
                {devUrl}
              </Link>
            </p>
          )}
          <Link to="/login" className="inline-flex h-10 w-full items-center justify-center rounded-xl bg-primary text-sm font-medium text-primary-foreground hover:opacity-90">
            Back to login
          </Link>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="space-y-4">
          <AuthInput icon={<Mail />} label="Email Address" type="email" placeholder="Enter your email address" error={formState.errors.email?.message} {...register('email')} />
          {serverError && <p className="text-sm text-destructive">{serverError}</p>}
          <Button type="submit" variant="gradient" size="lg" className="w-full" loading={formState.isSubmitting}>
            Send reset link <ArrowRight />
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}

const resetFormSchema = resetPasswordSchema
  .omit({ token: true })
  .extend({ confirm: z.string() })
  .refine((v) => v.newPassword === v.confirm, { message: 'Passwords do not match', path: ['confirm'] });

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [serverError, setServerError] = useState<string | null>(null);
  const { register, handleSubmit, formState } = useForm<z.infer<typeof resetFormSchema>>({
    resolver: zodResolver(resetFormSchema),
    defaultValues: { newPassword: '', confirm: '' },
  });

  if (!token) {
    return (
      <AuthLayout footer={{ prompt: 'Need a new link?', to: '/forgot-password', action: 'Request reset' }}>
        <CardTitle title="Invalid link" subtitle="This password reset link is missing a token" />
        <Link to="/forgot-password" className="inline-flex h-10 w-full items-center justify-center rounded-xl border text-sm font-medium hover:bg-muted">
          Request a new link
        </Link>
      </AuthLayout>
    );
  }

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    try {
      await api.post('/auth/reset-password', { token, newPassword: values.newPassword });
      await qc.invalidateQueries({ queryKey: ['me'] });
      toast.success('Password updated. You are signed in.');
      navigate('/');
    } catch (e) {
      setServerError(e instanceof ApiError ? e.message : 'Something went wrong');
    }
  });

  return (
    <AuthLayout footer={{ prompt: 'Remembered it?', to: '/login', action: 'Back to login' }}>
      <CardTitle title="Choose a new password" subtitle="This link expires one hour after it was created" />
      <form onSubmit={onSubmit} className="space-y-4">
        <AuthInput icon={<Lock />} label="New Password" type="password" placeholder="Create a new password" error={formState.errors.newPassword?.message} {...register('newPassword')} />
        <AuthInput icon={<Lock />} label="Confirm Password" type="password" placeholder="Confirm your new password" error={formState.errors.confirm?.message} {...register('confirm')} />
        {serverError && <p className="text-sm text-destructive">{serverError}</p>}
        <Button type="submit" variant="gradient" size="lg" className="w-full" loading={formState.isSubmitting}>
          Update password <ArrowRight />
        </Button>
      </form>
    </AuthLayout>
  );
}
