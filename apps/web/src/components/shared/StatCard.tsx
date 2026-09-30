import type { ReactNode } from 'react';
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
    <div className={cn('card-surface flex items-center gap-3 p-4', className)}>
      <div className={cn('flex size-12 shrink-0 items-center justify-center rounded-2xl [&_svg]:size-6', ICON_TONES[tone])}>{icon}</div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-medium text-muted-foreground">{label}</p>
        <p className="text-2xl leading-tight font-bold tracking-tight">{value}</p>
        {sub && (
          <p
            className={cn(
              'truncate text-xs',
              subTone === 'up' && 'text-emerald-600 dark:text-emerald-400',
              subTone === 'down' && 'text-red-500',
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
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-[28px] leading-tight font-bold tracking-tight">{title}</h1>
        {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
