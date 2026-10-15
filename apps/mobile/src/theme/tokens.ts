/**
 * Design tokens. Neutral palettes mirror the website (apps/web/src/index.css) so both clients
 * read as one product; accents follow the user's `primaryColor` preference like the web does.
 */

export const ACCENTS = {
  blue: { primary: '#2563EB', soft: '#EFF4FF', darkSoft: '#13235A' },
  violet: { primary: '#7C3AED', soft: '#F3EDFF', darkSoft: '#25174F' },
  pink: { primary: '#DB2777', soft: '#FDF0F6', darkSoft: '#3A1630' },
  orange: { primary: '#EA580C', soft: '#FFF4EC', darkSoft: '#3A2010' },
  green: { primary: '#16A34A', soft: '#EEFBF2', darkSoft: '#0F2E1C' },
  teal: { primary: '#0D9488', soft: '#ECFBF9', darkSoft: '#0C2E2C' },
} as const;
export type AccentName = keyof typeof ACCENTS;
export const DEFAULT_ACCENT: AccentName = 'violet';

const light = {
  background: '#F4F6FB',
  card: '#FFFFFF',
  elevated: '#FFFFFF',
  text: '#0F172A',
  textMuted: '#5A6678',
  textFaint: '#8A94A6',
  border: '#E5E9F2',
  input: '#DFE4EE',
  muted: '#F1F4F9',
  success: '#16A34A',
  successSoft: '#E8F8EE',
  warning: '#B45309',
  warningSoft: '#FEF4E2',
  danger: '#DC2626',
  dangerSoft: '#FDECEC',
  info: '#0369A1',
  infoSoft: '#E6F4FB',
  overlay: 'rgba(15, 23, 42, 0.45)',
  onPrimary: '#FFFFFF',
};

const dark: typeof light = {
  background: '#070B1F',
  card: '#0E1433',
  elevated: '#111842',
  text: '#E2E8F0',
  textMuted: '#94A3B8',
  textFaint: '#6B7891',
  border: '#1E2754',
  input: '#253065',
  muted: '#151C44',
  success: '#4ADE80',
  successSoft: '#0F2E1C',
  warning: '#FBBF24',
  warningSoft: '#33260A',
  danger: '#F87171',
  dangerSoft: '#3A1414',
  info: '#38BDF8',
  infoSoft: '#0B2A3D',
  overlay: 'rgba(0, 0, 0, 0.6)',
  onPrimary: '#FFFFFF',
};

export type Palette = typeof light & { primary: string; primarySoft: string };

/** Stronger secondary text and borders for the `highContrast` preference. */
const contrast = {
  light: { textMuted: '#334155', textFaint: '#475569', border: '#94A3B8', input: '#64748B' },
  dark: { textMuted: '#CBD5E1', textFaint: '#A3B1C6', border: '#475A9C', input: '#6475B5' },
};

export function palette(scheme: 'light' | 'dark', accent: AccentName, highContrast = false): Palette {
  const a = ACCENTS[accent] ?? ACCENTS[DEFAULT_ACCENT];
  const base = scheme === 'dark' ? dark : light;
  return { ...base, ...(highContrast ? contrast[scheme] : null), primary: a.primary, primarySoft: scheme === 'dark' ? a.darkSoft : a.soft };
}

/** Category colours used for schedule kinds, log categories and chart series (same hue in both schemes). */
export const CATEGORY_COLORS: Record<string, string> = {
  office: '#64748B',
  study: '#6366F1',
  dsa: '#8B5CF6',
  system_design: '#0EA5E9',
  interview: '#F59E0B',
  interview_prep: '#F59E0B',
  communication: '#14B8A6',
  application: '#3B82F6',
  job_search: '#3B82F6',
  career: '#3B82F6',
  project: '#EC4899',
  projects: '#EC4899',
  exercise: '#22C55E',
  personal: '#F97316',
  revision: '#A855F7',
  other: '#94A3B8',
};
export const categoryColor = (key: string | null | undefined) => CATEGORY_COLORS[key ?? ''] ?? CATEGORY_COLORS.other;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28 } as const;
export const radius = { sm: 8, md: 12, lg: 16, xl: 22, pill: 999 } as const;

export const FONT_SCALE = { small: 0.92, medium: 1, large: 1.12 } as const;
export const typeScale = {
  caption: 12,
  small: 13,
  body: 15,
  bodyLg: 16,
  title: 18,
  heading: 22,
  display: 28,
} as const;

/** Minimum touch target (Android 48dp / iOS 44pt). */
export const TOUCH = 48;
