import type { LoginInput, Preferences, SignupInput, User } from '@progressstack/shared';
import { create } from 'zustand';
import { api, ApiError, setUnauthorizedHandler } from '../api/client';
import { queryClient } from '../api/queryClient';
import { clearFileCache } from '../files';
import { tokenStore } from './tokenStore';

type Status = 'loading' | 'signedOut' | 'signedIn';

interface SessionState {
  status: Status;
  user: User | null;
  preferences: Preferences | null;
  /** Shown on the sign-in screen after an expired or revoked session. */
  notice: string | null;
  bootstrap: () => Promise<void>;
  login: (input: LoginInput) => Promise<void>;
  signup: (input: SignupInput) => Promise<void>;
  logout: () => Promise<void>;
  /** Stores a rotated token (password/email change) returned by the API. */
  adoptToken: (token: string | undefined) => Promise<void>;
  setUser: (user: User) => void;
  setPreferences: (p: Preferences) => void;
  refreshMe: () => Promise<void>;
}

type MeResponse = { user: User; preferences: Preferences | null };
type AuthResponse = { user: User; token?: string };

async function signOutLocally(set: (s: Partial<SessionState>) => void, notice: string | null) {
  await tokenStore.clear();
  queryClient.clear();
  clearFileCache();
  set({ status: 'signedOut', user: null, preferences: null, notice });
}

export const useSession = create<SessionState>((set, get) => {
  setUnauthorizedHandler(() => {
    if (get().status === 'signedIn') void signOutLocally(set, 'Your session ended. Please sign in again.');
  });

  async function establish(res: AuthResponse) {
    if (!res.token) throw new ApiError(500, 'The server did not return a mobile session. Update the API and try again.');
    await tokenStore.set(res.token);
    const me = await api.get<MeResponse>('/auth/me');
    set({ status: 'signedIn', user: me.user, preferences: me.preferences, notice: null });
  }

  return {
    status: 'loading',
    user: null,
    preferences: null,
    notice: null,
    bootstrap: async () => {
      const token = await tokenStore.get();
      if (!token) return set({ status: 'signedOut' });
      try {
        const me = await api.get<MeResponse>('/auth/me');
        set({ status: 'signedIn', user: me.user, preferences: me.preferences });
      } catch (e) {
        if (e instanceof ApiError && e.isUnauthorized) return signOutLocally(set, 'Your session ended. Please sign in again.');
        // Offline or server error: keep the stored session and let screens show their own errors.
        set({ status: 'signedIn' });
      }
    },
    login: async (input) => establish(await api.post<AuthResponse>('/auth/login', input)),
    signup: async (input) => establish(await api.post<AuthResponse>('/auth/signup', input)),
    logout: async () => {
      // Revoke server-side first; sign out locally even if the network call fails.
      await api.post('/auth/logout').catch(() => {});
      await signOutLocally(set, null);
    },
    adoptToken: async (token) => {
      if (token) await tokenStore.set(token);
    },
    setUser: (user) => set({ user }),
    setPreferences: (preferences) => set({ preferences }),
    refreshMe: async () => {
      const me = await api.get<MeResponse>('/auth/me');
      set({ user: me.user, preferences: me.preferences });
    },
  };
});
