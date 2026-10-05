import { labelOf } from '@progressstack/shared';
import { cn } from '@/lib/utils';
import { fileUrl } from '@/lib/api';

type Tone = 'blue' | 'green' | 'red' | 'violet' | 'amber' | 'orange' | 'slate' | 'teal' | 'pink' | 'indigo';

const TONES: Record<Tone, string> = {
  blue: 'bg-blue-50 text-blue-700 ring-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:ring-blue-500/30',
  green: 'bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30',
  red: 'bg-red-50 text-red-600 ring-red-200 dark:bg-red-500/15 dark:text-red-300 dark:ring-red-500/30',
  violet: 'bg-violet-50 text-violet-700 ring-violet-200 dark:bg-violet-500/15 dark:text-violet-300 dark:ring-violet-500/30',
  amber: 'bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30',
  orange: 'bg-orange-50 text-orange-700 ring-orange-200 dark:bg-orange-500/15 dark:text-orange-300 dark:ring-orange-500/30',
  slate: 'bg-slate-100 text-slate-600 ring-slate-200 dark:bg-slate-500/15 dark:text-slate-300 dark:ring-slate-500/30',
  teal: 'bg-teal-50 text-teal-700 ring-teal-200 dark:bg-teal-500/15 dark:text-teal-300 dark:ring-teal-500/30',
  pink: 'bg-pink-50 text-pink-700 ring-pink-200 dark:bg-pink-500/15 dark:text-pink-300 dark:ring-pink-500/30',
  indigo: 'bg-indigo-50 text-indigo-700 ring-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:ring-indigo-500/30',
};

/** Semantic colors shared by badges and charts. */
export const STATUS_TONE: Record<string, Tone> = {
  wishlist: 'slate',
  applied: 'blue',
  oa: 'violet',
  technical: 'indigo',
  hr: 'violet',
  offer: 'amber',
  selected: 'green',
  rejected: 'red',
  withdrawn: 'slate',
  upcoming: 'violet',
  completed: 'green',
  complete: 'green',
  pending: 'amber',
  cancel: 'slate',
  cancelled: 'slate',
  not_started: 'slate',
  in_progress: 'blue',
  behind: 'orange',
  overdue: 'red',
  improving: 'teal',
  resolved: 'green',
  in_review: 'amber',
  deployed: 'green',
  high: 'red',
  medium: 'amber',
  low: 'green',
  online: 'blue',
  onsite: 'orange',
  prod: 'green',
  uat: 'amber',
  dev: 'blue',
  study: 'green',
  job_search: 'blue',
  interview: 'violet',
  interview_prep: 'violet',
  projects: 'teal',
  personal: 'pink',
  ideas: 'amber',
  company: 'orange',
  other: 'slate',
  others: 'slate',
  work: 'blue',
  learning: 'violet',
  goals: 'green',
  weak_points: 'red',
  technology: 'indigo',
  video: 'red',
  article: 'blue',
  pdf: 'violet',
  link: 'orange',
  feature: 'blue',
  bug: 'red',
  chore: 'slate',
  refactor: 'teal',
};

export const CHART_COLORS: Record<string, string> = {
  wishlist: '#94a3b8',
  applied: '#3b82f6',
  oa: '#8b5cf6',
  technical: '#6366f1',
  hr: '#a855f7',
  offer: '#f59e0b',
  selected: '#10b981',
  rejected: '#ef4444',
  withdrawn: '#64748b',
  upcoming: '#8b5cf6',
  completed: '#10b981',
  complete: '#10b981',
  pending: '#f59e0b',
  cancel: '#94a3b8',
  cancelled: '#94a3b8',
  in_progress: '#3b82f6',
  not_started: '#94a3b8',
  overdue: '#ef4444',
  behind: '#f97316',
  study: '#3b82f6',
  job_search: '#8b5cf6',
  interview_prep: '#f59e0b',
  interview: '#f59e0b',
  other: '#94a3b8',
  projects: '#10b981',
  personal: '#ec4899',
  prod: '#10b981',
  uat: '#f59e0b',
  dev: '#3b82f6',
};

export const PALETTE = ['#3b82f6', '#8b5cf6', '#f59e0b', '#10b981', '#ef4444', '#06b6d4', '#ec4899', '#6366f1', '#84cc16', '#94a3b8'];
export const colorFor = (key: string, i = 0) => CHART_COLORS[key] ?? PALETTE[i % PALETTE.length];

export function Badge({ tone = 'slate', className, children }: { tone?: Tone; className?: string; children: React.ReactNode }) {
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset', TONES[tone], className)}>
      {children}
    </span>
  );
}

export function StatusBadge({ value, className, label }: { value: string | null | undefined; className?: string; label?: string }) {
  if (!value) return <span className="text-muted-foreground">-</span>;
  return (
    <Badge tone={STATUS_TONE[value] ?? 'slate'} className={className}>
      <span className="size-1.5 rounded-full bg-current opacity-70" />
      {label ?? labelOf(value)}
    </Badge>
  );
}

export function TagList({ tags, max = 3 }: { tags: string[]; max?: number }) {
  if (!tags?.length) return null;
  const shown = tags.slice(0, max);
  return (
    <div className="flex flex-wrap gap-1">
      {shown.map((t) => (
        <Badge key={t} tone="indigo" className="ring-0">
          {t}
        </Badge>
      ))}
      {tags.length > max && <Badge className="ring-0">+{tags.length - max}</Badge>}
    </div>
  );
}

const AVATAR_COLORS = ['bg-blue-500', 'bg-violet-500', 'bg-emerald-500', 'bg-amber-500', 'bg-rose-500', 'bg-cyan-500', 'bg-indigo-500', 'bg-orange-500'];

export function CompanyLogo({ name, logoKey, size = 32, className }: { name: string; logoKey?: string | null; size?: number; className?: string }) {
  const url = fileUrl(logoKey);
  const hash = [...(name || '?')].reduce((h, ch) => h + ch.charCodeAt(0), 0);
  if (url) {
    return (
      <img src={url} alt={name} style={{ width: size, height: size }} className={cn('shrink-0 rounded-lg border bg-white object-contain p-0.5', className)} />
    );
  }
  return (
    <div
      style={{ width: size, height: size, fontSize: size * 0.42 }}
      className={cn('flex shrink-0 items-center justify-center rounded-lg font-semibold text-white', AVATAR_COLORS[hash % AVATAR_COLORS.length], className)}
    >
      {(name || '?').charAt(0).toUpperCase()}
    </div>
  );
}

export function UserAvatar({ name, avatarKey, size = 36 }: { name: string; avatarKey?: string | null; size?: number }) {
  const url = fileUrl(avatarKey);
  if (url) return <img src={url} alt={name} style={{ width: size, height: size }} className="rounded-full object-cover" />;
  return (
    <div
      style={{ width: size, height: size, fontSize: size * 0.42 }}
      className="flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-violet-600 font-semibold text-white"
    >
      {(name || '?').charAt(0).toUpperCase()}
    </div>
  );
}
