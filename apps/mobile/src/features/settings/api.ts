import type { Preferences, PreferencesInput, User } from '@progressstack/shared';
import { useMutation } from '@tanstack/react-query';
import { api, describeError } from '@/core/api/client';
import { useSession } from '@/core/auth/session';
import { notify } from '@/ui/confirm';

/** Saves account preferences (shared with the website) and applies the server's copy locally. */
export function useSavePreferences() {
  const setPreferences = useSession((s) => s.setPreferences);
  return useMutation({
    mutationFn: (input: PreferencesInput) => api.patch<Preferences>('/me/preferences', input),
    onSuccess: (prefs) => setPreferences(prefs),
    onError: (e) => notify('Could not save', describeError(e)),
  });
}

export async function patchProfile(data: Record<string, unknown>): Promise<User> {
  const res = await api.patch<{ user: User }>('/me/profile', data);
  useSession.getState().setUser(res.user);
  return res.user;
}

export type ProfileSummary = {
  career: { totalApplications: number; interviews: number; offers: number; rejected: number };
  learning: { studyMinutes: number; studyMinutesThisMonth: number; topics: number; completedTopics: number; studyStreak: number };
  productivity: { completedTasks: number; activeTargets: number; completedTargets: number };
  personalDevelopment: {
    journalEntries: number;
    weakPoints: number;
    weakPointsResolved: number;
    weakPointAvgProgress: number | null;
    communicationEntries: number;
    communicationStreak: number;
  };
  development: { codeChanges: number; microservicesTouched: number };
  focus: string[];
  activeTargets: { id: string; title: string; currentValue: number | null; targetValue: number; targetDate: string }[];
};

export type Connection = { provider: string; createdAt: number | null };

/** OAuth-only accounts confirm sensitive changes by re-signing in with a provider, which is web-only (cookie flow). */
export const REAUTH_ON_WEB =
  'This account signs in with Google or GitHub and has no password. Sign in again on the ProgressStack website, then make this change there within 10 minutes, or set a password first.';
