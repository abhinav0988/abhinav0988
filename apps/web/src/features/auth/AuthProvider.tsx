import { createContext, useContext, useEffect, type ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { LoginInput, Preferences, PreferencesInput, SignupInput, User } from '@progressstack/shared';
import { ApiError, api, setUnauthorizedHandler } from '@/lib/api';
import { setDefaultDateFormat } from '@/lib/format';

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
    if (data?.preferences) applyTheme(data.preferences.theme, data.preferences.primaryColor);
  }, [data?.preferences]);

  if (data?.preferences) setDefaultDateFormat(data.preferences.dateFormat);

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
    onMutate: (input) => {
      const prev = qc.getQueryData<Me>(['me']);
      if (prev) qc.setQueryData<NonNullable<Me>>(['me'], { ...prev, preferences: { ...prev.preferences, ...input } as Preferences });
    },
    onSuccess: (preferences) => {
      const prev = qc.getQueryData<Me>(['me']);
      if (prev) qc.setQueryData<NonNullable<Me>>(['me'], { ...prev, preferences });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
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
    updatePreferences: async (input) => {
      await prefsMutation.mutateAsync(input);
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
