import type { ReactNode } from 'react';
import { AlertTriangle, ExternalLink, Info } from 'lucide-react';
import { fmtLpa, LAKH, salaryLabel, type Freshness } from '@progressstack/shared';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/shared/badges';
import type { Benchmark } from './api';

/** Annual rupees → LPA string for form inputs. */
export const lpaField = (rupees: number | null | undefined) => (rupees == null ? '' : String(Math.round((rupees / LAKH) * 100) / 100));

/** Converts LPA form strings back to whole rupees and numeric strings to numbers. Blank becomes null. */
export function toPayload(values: Record<string, unknown>, moneyKeys: string[], numberKeys: string[] = []): Record<string, unknown> {
  const out: Record<string, unknown> = { ...values };
  for (const k of moneyKeys) {
    const v = values[k];
    if (v === '' || v === null || v === undefined) out[k] = null;
    else out[k] = Number.isFinite(Number(v)) ? Math.round(Number(v) * LAKH) : v;
  }
  for (const k of numberKeys) {
    const v = values[k];
    if (v === '' || v === null || v === undefined) out[k] = null;
    else out[k] = Number.isFinite(Number(v)) ? Number(v) : v;
  }
  return out;
}

export const lpaFieldsOf = <T extends object>(row: T | null | undefined, keys: string[]) =>
  Object.fromEntries(keys.map((k) => [k, lpaField((row as Record<string, number | null> | null | undefined)?.[k])]));

const FRESH_TONE: Record<Freshness, 'green' | 'amber' | 'red' | 'slate'> = { fresh: 'green', aging: 'amber', stale: 'red', future: 'slate' };
const FRESH_LABEL: Record<Freshness, string> = { fresh: 'Fresh (≤6 months)', aging: '6–12 months old', stale: 'Stale (>12 months)', future: 'Future date' };
export function FreshnessBadge({ value }: { value: Freshness }) {
  return <Badge tone={FRESH_TONE[value]}>{FRESH_LABEL[value]}</Badge>;
}

export function SourceLink({ b }: { b: Pick<Benchmark, 'source' | 'sourceUrl'> }) {
  if (!b.sourceUrl) return <span>{salaryLabel(b.source)}</span>;
  return (
    <a href={b.sourceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">
      {salaryLabel(b.source)} <ExternalLink className="size-3" />
    </a>
  );
}

export function Notice({ tone = 'info', title, children, className }: { tone?: 'info' | 'warn'; title?: string; children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        'flex gap-2.5 rounded-xl border px-3 py-2.5 text-sm',
        tone === 'warn' ? 'border-amber-300/60 bg-amber-50 text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-100' : 'border-blue-200 bg-blue-50/60 text-blue-900 dark:border-blue-500/30 dark:bg-blue-500/10 dark:text-blue-100',
        className,
      )}
    >
      {tone === 'warn' ? <AlertTriangle className="mt-0.5 size-4 shrink-0" /> : <Info className="mt-0.5 size-4 shrink-0" />}
      <div className="min-w-0">
        {title && <p className="font-medium">{title}</p>}
        <div className={cn(title && 'mt-0.5', 'text-[13px] leading-relaxed opacity-90')}>{children}</div>
      </div>
    </div>
  );
}

export const pctText = (p: number | null | undefined) => (p == null ? '—' : `${p > 0 ? '+' : ''}${p}%`);
export const range = (lo: number | null | undefined, hi: number | null | undefined) => {
  if (lo != null && hi != null) return `${fmtLpa(lo).replace(' LPA', '')} – ${fmtLpa(hi)}`;
  return fmtLpa(lo ?? hi ?? null);
};

/** Horizontal min–max bars per benchmark with median ticks and markers for current and target pay. */
export function RangeChart({
  rows,
  current,
  target,
}: {
  rows: { key: string; label: ReactNode; sub?: ReactNode; min: number | null; mid: number | null; max: number | null; tone?: string }[];
  current: number | null;
  target?: number | null;
}) {
  const values = rows.flatMap((r) => [r.min, r.mid, r.max]).concat(current, target ?? null).filter((n): n is number => typeof n === 'number');
  if (!values.length) return null;
  const hi = Math.max(...values) * 1.08;
  const lo = Math.max(0, Math.min(...values) * 0.85);
  const pos = (v: number) => `${((v - lo) / (hi - lo)) * 100}%`;
  const ticks = Array.from({ length: 5 }, (_, i) => lo + ((hi - lo) * i) / 4);
  return (
    <div className="space-y-3">
      <div className="relative ml-[38%] h-4 text-[10px] text-muted-foreground sm:ml-[30%]">
        {ticks.map((t) => (
          <span key={t} className="absolute -translate-x-1/2 tabular-nums" style={{ left: pos(t) }}>
            {fmtLpa(t).replace(' LPA', 'L')}
          </span>
        ))}
      </div>
      {rows.map((r) => {
        const a = r.min ?? r.mid ?? r.max!;
        const b = r.max ?? r.mid ?? r.min!;
        return (
          <div key={r.key} className="grid grid-cols-[38%_1fr] items-center gap-2 sm:grid-cols-[30%_1fr]">
            <div className="min-w-0 text-xs">
              <p className="truncate font-medium">{r.label}</p>
              {r.sub && <p className="truncate text-muted-foreground">{r.sub}</p>}
            </div>
            <div className="relative h-6 rounded-md bg-muted/60">
              {current != null && <span className="absolute inset-y-0 w-0.5 bg-blue-600" style={{ left: pos(current) }} />}
              {target != null && <span className="absolute inset-y-0 w-0.5 border-l-2 border-dashed border-violet-500" style={{ left: pos(target) }} />}
              <span
                className={cn('absolute inset-y-1 rounded', r.tone ?? 'bg-emerald-400/70 dark:bg-emerald-500/50')}
                style={{ left: pos(a), width: `max(6px, calc(${pos(b)} - ${pos(a)}))` }}
                title={`${range(r.min, r.max)}${r.mid ? ` · median ${fmtLpa(r.mid)}` : ''}`}
              />
              {r.mid != null && <span className="absolute inset-y-0.5 w-1 rounded bg-emerald-800 dark:bg-emerald-200" style={{ left: pos(r.mid) }} />}
            </div>
          </div>
        );
      })}
      <div className="flex flex-wrap gap-4 pt-1 text-[11px] text-muted-foreground">
        {current != null && (
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-0.5 bg-blue-600" /> Your current ({fmtLpa(current)})
          </span>
        )}
        {target != null && (
          <span className="flex items-center gap-1.5">
            <span className="h-3 border-l-2 border-dashed border-violet-500" /> Your target ({fmtLpa(target)})
          </span>
        )}
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-4 rounded bg-emerald-400/70" /> Reported range
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-1 rounded bg-emerald-800 dark:bg-emerald-200" /> Median
        </span>
      </div>
    </div>
  );
}

export const OFFER_TONE: Record<string, 'blue' | 'amber' | 'green' | 'red' | 'slate' | 'violet'> = {
  verbal: 'violet',
  received: 'blue',
  negotiating: 'amber',
  accepted: 'green',
  declined: 'slate',
  expired: 'red',
  withdrawn: 'slate',
  open: 'amber',
  no_response: 'slate',
};
