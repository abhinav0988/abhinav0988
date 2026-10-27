import { useState, type ReactNode } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import { useForm } from '@/lib/useSubmitOnce';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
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
import { forgotPasswordSchema, loginSchema, signupSchema } from '@progressstack/shared';
import { ApiError, api } from '@/lib/api';
import { toast } from 'sonner';
import '@fontsource/caveat/latin-600.css';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/form';
import heroImage from '@/assets/auth-hero.jpg';
import { useAuth } from './AuthProvider';
import { BrandMark } from './BrandMark';

export { BrandMark };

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
    { icon: <Lock />, title: 'Secure Sign-In', sub: 'Password protected' },
    { icon: <Shield />, title: 'Your Privacy', sub: 'Account-scoped data' },
    { icon: <Database />, title: 'Safe Connection', sub: 'HTTPS in production' },
  ];
  return (
    <div className="mt-6 rounded-2xl border border-primary/10 bg-gradient-to-br from-primary-soft/70 to-violet-50/60 p-4 dark:to-violet-500/5">
      <div className="flex items-center gap-4">
        <div className="flex size-14 shrink-0 items-center justify-center rounded-full bg-card shadow-md shadow-indigo-500/10">
          <ShieldCheck className="size-8 fill-primary text-white dark:text-card" />
        </div>
        <div>
          <p className="text-sm font-semibold">Your account stays private</p>
          <p className="text-xs text-muted-foreground">
            Sign-in is password protected, and your progress stays scoped to your account. Production traffic uses HTTPS.
          </p>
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
  id,
  ...props
}: { icon: ReactNode; label: string; error?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  const [show, setShow] = useState(false);
  const isPassword = type === 'password';
  const autoId = `auth-${label.toLowerCase().replace(/\s+/g, '-')}`;
  const inputId = id ?? autoId;
  const errorId = `${inputId}-error`;
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={inputId} className="text-sm font-medium text-foreground/90">
        {label}
      </label>
      <div
        className={cn(
          'ps-focus-within auth-input-wrapper flex min-h-12 items-center gap-3 rounded-xl border border-input bg-card px-4 transition duration-200',
          'hover:border-muted-foreground/40',
          'focus-within:border-ring focus-within:ring-4 focus-within:ring-ring/10',
          error && 'border-destructive/60 focus-within:border-destructive focus-within:ring-destructive/10',
        )}
      >
        <span className="shrink-0 text-muted-foreground [&_svg]:size-4.5" aria-hidden>
          {icon}
        </span>
        <input
          id={inputId}
          type={isPassword && show ? 'text' : type}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className="h-12 min-w-0 flex-1 border-0 bg-transparent py-3 text-sm leading-normal shadow-none outline-none ring-0 placeholder:text-muted-foreground/65 focus:border-0 focus:outline-none focus:ring-0 focus-visible:outline-none focus-visible:ring-0"
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShow(!show)}
            className="shrink-0 rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
            aria-label={show ? 'Hide password' : 'Show password'}
          >
            {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        )}
      </div>
      {error && (
        <p id={errorId} role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

type AuthCapabilities = { google: boolean; github: boolean };

function useAuthCapabilities() {
  return useQuery({
    queryKey: ['auth-capabilities'],
    queryFn: () => api.get<AuthCapabilities>('/auth/capabilities'),
    staleTime: Infinity,
  });
}

function OAuthButtons() {
  const { data } = useAuthCapabilities();
  if (!data?.google && !data?.github) return null;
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
            <li key={r.label} className={cn('flex items-center gap-1.5', r.ok ? 'text-emerald-700 dark:text-emerald-400' : 'text-muted-foreground')}>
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

const forgotFormSchema = forgotPasswordSchema
  .extend({ confirm: z.string() })
  .refine((v) => v.newPassword === v.confirm, { message: 'Passwords do not match', path: ['confirm'] });

export function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);
  const { register, handleSubmit, watch, formState } = useForm<z.infer<typeof forgotFormSchema>>({
    resolver: zodResolver(forgotFormSchema),
    defaultValues: { email: '', newPassword: '', confirm: '' },
  });
  const password = watch('newPassword') ?? '';
  const rules = [
    { ok: password.length >= 6, label: 'At least 6 characters' },
    { ok: /\d/.test(password), label: 'Include a number' },
    { ok: /[^A-Za-z0-9]/.test(password), label: 'Include a special character (e.g. @, #, $)' },
  ];

  const onSubmit = handleSubmit(async ({ email, newPassword }) => {
    setServerError(null);
    try {
      const res = await api.post<{ ok: boolean; message: string }>('/auth/forgot-password', { email, newPassword });
      toast.success(res.message);
      navigate('/login');
    } catch (e) {
      setServerError(e instanceof ApiError ? (e.status === 404 ? 'No account found with this email.' : e.message) : 'Something went wrong');
    }
  });

  return (
    <AuthLayout footer={{ prompt: 'Remembered it?', to: '/login', action: 'Back to login' }}>
      <CardTitle title="Reset password" subtitle="Enter your account email and choose a new password" />
      <form onSubmit={onSubmit} className="space-y-3">
        <AuthInput icon={<Mail />} label="Email Address" type="email" placeholder="Enter your email address" error={formState.errors.email?.message} {...register('email')} />
        <AuthInput icon={<Lock />} label="New Password" type="password" placeholder="Create a new password" {...register('newPassword')} />
        <ul className="space-y-0.5 pl-1 text-xs">
          {rules.map((r) => (
            <li key={r.label} className={cn('flex items-center gap-1.5', r.ok ? 'text-emerald-700 dark:text-emerald-400' : 'text-muted-foreground')}>
              <Check className="size-3.5" /> {r.label}
            </li>
          ))}
        </ul>
        <AuthInput icon={<Lock />} label="Confirm Password" type="password" placeholder="Confirm your new password" error={formState.errors.confirm?.message} {...register('confirm')} />
        {serverError && <p className="text-sm text-destructive">{serverError}</p>}
        <Button type="submit" variant="gradient" size="lg" className="w-full" loading={formState.isSubmitting}>
          Update password <ArrowRight />
        </Button>
      </form>
    </AuthLayout>
  );
}
