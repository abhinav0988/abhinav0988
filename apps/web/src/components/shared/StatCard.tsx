import type { ReactNode } from 'react';
import { CategoryArtwork, categoryForTitle } from './CategoryArtwork';
import { cn } from '@/lib/utils';

const ICON_TONES = {
  blue: 'bg-blue-100 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300',
  violet: 'bg-violet-100 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300',
  amber: 'bg-amber-100 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300',
  red: 'bg-red-100 text-red-500 dark:bg-red-500/15 dark:text-red-300',
  green: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300',
  slate: 'bg-slate-100 text-slate-600 dark:bg-slate-500/15 dark:text-slate-300',
  orange: 'bg-orange-100 text-orange-600 dark:bg-orange-500/15 dark:text-orange-300',
  indigo: 'bg-indigo-100 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300',
  teal: 'bg-teal-100 text-teal-600 dark:bg-teal-500/15 dark:text-teal-300',
} as const;

export type IconTone = keyof typeof ICON_TONES;

export function StatCard({
  icon,
  label,
  value,
  sub,
  subTone = 'muted',
  tone = 'blue',
  children,
  className,
}: {
  icon: ReactNode;
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  subTone?: 'up' | 'down' | 'muted' | 'primary';
  tone?: IconTone;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        // Mobile: stacked so 2-col KPI titles stay readable. Desktop: icon + content row.
        'card-surface flex w-full min-w-0 max-w-full flex-col items-start gap-2.5 p-4',
        'md:flex-row md:items-center md:gap-3',
        className,
      )}
    >
      <div className={cn('flex size-11 shrink-0 items-center justify-center rounded-2xl md:size-12 [&_svg]:size-5 md:[&_svg]:size-6', ICON_TONES[tone])}>
        {icon}
      </div>
      <div className="min-w-0 w-full flex-1">
        <p className="text-sm leading-snug font-medium text-muted-foreground md:text-xs md:leading-normal">{label}</p>
        <p className="mt-0.5 text-3xl leading-none font-bold tracking-tight tabular-nums md:text-2xl md:leading-tight">{value}</p>
        {sub && (
          <p
            className={cn(
              'mt-1 text-xs leading-snug md:line-clamp-2',
              subTone === 'up' && 'text-emerald-700 dark:text-emerald-400',
              subTone === 'down' && 'text-red-600 dark:text-red-400',
              subTone === 'primary' && 'text-primary',
              subTone === 'muted' && 'text-muted-foreground',
            )}
          >
            {sub}
          </p>
        )}
        {children}
      </div>
    </div>
  );
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  const { key, Icon } = categoryForTitle(title);
  return (
    <div className="page-hero mb-5" data-category={key}>
      <CategoryArtwork category={key} className="page-hero-art" />
      <div className="relative z-10 flex min-w-0 items-start gap-3 sm:gap-4">
        <span className="page-hero-icon"><Icon aria-hidden="true" className="size-6" /></span>
        <div className="min-w-0">
          <h1 className="text-2xl leading-tight font-bold tracking-tight sm:text-[30px]">{title}</h1>
          {subtitle && <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-muted-foreground">{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="relative z-10 flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
