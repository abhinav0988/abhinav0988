import { createContext, useContext, useEffect, type ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { LoginInput, Preferences, PreferencesInput, SignupInput, User } from '@progressstack/shared';
import { ApiError, api, setUnauthorizedHandler } from '@/lib/api';
import { setAppTimezone, setDefaultDateFormat, setTimeFormat } from '@/lib/format';

type Me = { user: User; preferences: Preferences } | null;

type AuthContextValue = {
  user: User | null;
  preferences: Preferences | null;
  loading: boolean;
  login: (input: LoginInput) => Promise<void>;
  signup: (input: SignupInput) => Promise<void>;
  logout: () => Promise<void>;
  /** Forget the signed-in user locally (after the server session is already gone). */
  endSession: () => void;
  updatePreferences: (input: PreferencesInput) => Promise<void>;
  setUser: (user: User) => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function applyTheme(theme: string | undefined, color: string | undefined) {
  const root = document.documentElement;
  const t = theme ?? 'system';
  const dark = t === 'dark' || (t === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  root.classList.toggle('dark', dark);
  if (color && color !== 'blue') root.dataset.color = color;
  else delete root.dataset.color;
  localStorage.setItem('ps-theme', t);
  localStorage.setItem('ps-color', color ?? 'blue');
}

export function applyDisplay(p: Pick<Preferences, 'density' | 'fontSize' | 'reduceMotion' | 'highContrast'>) {
  const ds = document.documentElement.dataset;
  const set = (key: string, value: string | null) => (value ? (ds[key] = value) : delete ds[key]);
  set('density', p.density !== 'comfortable' ? p.density : null);
  set('fontSize', p.fontSize !== 'medium' ? p.fontSize : null);
  set('motion', p.reduceMotion ? 'reduce' : null);
  set('contrast', p.highContrast ? 'high' : null);
}

/** Preferences that change how dates and periods are computed server-side. */
const DATA_SHAPING_PREFS = ['timezone', 'weekStart', 'dailyStudyGoalMin'] as const;

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['me'],
    queryFn: async (): Promise<Me> => {
      try {
        return await api.get<NonNullable<Me>>('/auth/me');
      } catch (e) {
        if (e instanceof ApiError && e.status === 401) return null;
        throw e;
      }
    },
    staleTime: 5 * 60_000,
    retry: false,
  });

  useEffect(() => {
    setUnauthorizedHandler(() => qc.setQueryData(['me'], null));
  }, [qc]);

  useEffect(() => {
    if (!data?.preferences) return;
    applyTheme(data.preferences.theme, data.preferences.primaryColor);
    applyDisplay(data.preferences);
    document.documentElement.lang = data.preferences.language || 'en';
  }, [data?.preferences]);

  if (data?.preferences) {
    setDefaultDateFormat(data.preferences.dateFormat);
    setTimeFormat(data.preferences.timeFormat);
    setAppTimezone(data.preferences.timezone);
  }

  useEffect(() => {
    const mq = matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => data?.preferences?.theme === 'system' && applyTheme('system', data.preferences.primaryColor);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [data?.preferences]);

  // The ['me'] query must survive: AuthProvider's observer stays attached to it, so clearing
  // the whole cache would strand the observer on a removed query.
  const dropUserData = () => qc.removeQueries({ predicate: (q) => q.queryKey[0] !== 'me' });

  const afterAuth = async () => {
    dropUserData();
    qc.setQueryData<Me>(['me'], await api.get<NonNullable<Me>>('/auth/me'));
  };

  const endSession = () => {
    dropUserData();
    qc.setQueryData<Me>(['me'], null);
  };

  const prefsMutation = useMutation({
    mutationFn: (input: PreferencesInput) => api.patch<Preferences>('/me/preferences', input),
    onMutate: async (input) => {
      await qc.cancelQueries({ queryKey: ['me'] });
      const prev = qc.getQueryData<Me>(['me']);
      if (prev) qc.setQueryData<NonNullable<Me>>(['me'], { ...prev, preferences: { ...prev.preferences, ...input } as Preferences });
      return { prev };
    },
    onError: (e: Error, _input, ctx) => {
      if (ctx?.prev) qc.setQueryData<Me>(['me'], ctx.prev);
      toast.error(e.message || 'Could not save preferences');
    },
    onSuccess: (preferences, input) => {
      const prev = qc.getQueryData<Me>(['me']);
      if (prev) qc.setQueryData<NonNullable<Me>>(['me'], { ...prev, preferences });
      if (DATA_SHAPING_PREFS.some((k) => k in input)) qc.invalidateQueries({ predicate: (q) => q.queryKey[0] !== 'me' });
    },
  });

  const value: AuthContextValue = {
    user: data?.user ?? null,
    preferences: data?.preferences ?? null,
    loading: isLoading,
    login: async (input) => {
      await api.post('/auth/login', input);
      await afterAuth();
    },
    signup: async (input) => {
      await api.post('/auth/signup', input);
      await afterAuth();
    },
    logout: async () => {
      await api.post('/auth/logout');
      endSession();
    },
    endSession,
    // Failures are rolled back and reported by the mutation itself.
    updatePreferences: async (input) => {
      await prefsMutation.mutateAsync(input).catch(() => undefined);
    },
    setUser: (user) => {
      const prev = qc.getQueryData<Me>(['me']);
      if (prev) qc.setQueryData<NonNullable<Me>>(['me'], { ...prev, user });
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
