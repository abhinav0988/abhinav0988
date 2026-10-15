import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { ACCENTS, DEFAULT_ACCENT, type AccentName } from './tokens';

export type ThemeMode = 'light' | 'dark' | 'system';
export type FontSize = 'small' | 'medium' | 'large';

export interface Appearance {
  theme: ThemeMode;
  accent: AccentName;
  fontSize: FontSize;
  reduceMotion: boolean;
  highContrast: boolean;
}

/** Non-sensitive display settings, cached locally so the first frame already uses the right theme. */
const KEY = 'ps.appearance.v1';
const DEFAULTS: Appearance = { theme: 'system', accent: DEFAULT_ACCENT, fontSize: 'medium', reduceMotion: false, highContrast: false };

interface AppearanceStore extends Appearance {
  hydrated: boolean;
  hydrate: () => Promise<void>;
  set: (patch: Partial<Appearance>) => void;
}

export const isAccent = (v: unknown): v is AccentName => typeof v === 'string' && v in ACCENTS;

export const useAppearance = create<AppearanceStore>((set, get) => ({
  ...DEFAULTS,
  hydrated: false,
  hydrate: async () => {
    try {
      const raw = await AsyncStorage.getItem(KEY);
      if (raw) set({ ...DEFAULTS, ...(JSON.parse(raw) as Partial<Appearance>) });
    } catch {
      // A corrupt cache only costs the cached theme; defaults apply.
    }
    set({ hydrated: true });
  },
  set: (patch) => {
    const clean: Partial<Appearance> = { ...patch };
    if (clean.accent !== undefined && !isAccent(clean.accent)) delete clean.accent;
    set(clean);
    const { theme, accent, fontSize, reduceMotion, highContrast } = { ...get(), ...clean };
    AsyncStorage.setItem(KEY, JSON.stringify({ theme, accent, fontSize, reduceMotion, highContrast })).catch(() => {});
  },
}));
