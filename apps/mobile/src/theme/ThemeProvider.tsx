import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { useAppearance } from './appearance';
import { FONT_SCALE, palette, type Palette } from './tokens';

export interface Theme {
  scheme: 'light' | 'dark';
  colors: Palette;
  /** Multiplier from the user's font-size preference, applied on top of system font scaling. */
  fontScale: number;
  reduceMotion: boolean;
}

const ThemeContext = createContext<Theme | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const { theme, accent, fontSize, reduceMotion, highContrast } = useAppearance();
  const scheme: 'light' | 'dark' = theme === 'system' ? (system === 'dark' ? 'dark' : 'light') : theme;
  const value = useMemo<Theme>(
    () => ({ scheme, colors: palette(scheme, accent, highContrast), fontScale: FONT_SCALE[fontSize] ?? 1, reduceMotion }),
    [scheme, accent, fontSize, reduceMotion, highContrast],
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  const t = useContext(ThemeContext);
  if (!t) throw new Error('useTheme must be used inside ThemeProvider');
  return t;
}
