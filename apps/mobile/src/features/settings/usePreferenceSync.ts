import { useEffect } from 'react';
import { useSession } from '@/core/auth/session';
import { isAccent, useAppearance } from '@/theme/appearance';

/** Applies the account's display preferences (shared with the website) to the local theme. */
export function usePreferenceSync() {
  const prefs = useSession((s) => s.preferences);
  useEffect(() => {
    if (!prefs) return;
    useAppearance.getState().set({
      theme: prefs.theme,
      accent: isAccent(prefs.primaryColor) ? prefs.primaryColor : undefined,
      fontSize: prefs.fontSize,
      reduceMotion: prefs.reduceMotion,
      highContrast: prefs.highContrast,
    });
  }, [prefs]);
}
