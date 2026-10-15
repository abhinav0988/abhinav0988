import type { ReactNode } from 'react';
import {
  Bar,
  BarChart as RBarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { labelOf } from '@progressstack/shared';
import { cn } from '@/lib/utils';
import { colorFor } from './badges';
import { BarChart3 } from 'lucide-react';

export type Slice = { key: string; label?: string; value: number; color?: string };

const tooltipStyle = {
  background: 'var(--popover)',
  border: '1px solid var(--border)',
  borderRadius: 14,
  boxShadow: '0 8px 28px -10px rgb(16 24 40 / .22)',
  fontSize: 12,
  color: 'var(--foreground)',
};

export function DonutChart({
  data,
  centerValue,
  centerLabel,
  size = 170,
  legend = true,
  formatValue = (v: number) => String(v),
  showPercent = true,
  className,
}: {
  data: Slice[];
  centerValue: ReactNode;
  centerLabel?: string;
  size?: number;
  legend?: boolean;
  formatValue?: (v: number) => string;
  showPercent?: boolean;
  className?: string;
}) {
  const total = data.reduce((s, d) => s + d.value, 0);
  const slices = total > 0 ? data.filter((d) => d.value > 0) : [{ key: 'empty', value: 1, color: 'var(--muted)' }];
  return (
    <div className={cn('flex w-full min-w-0 max-w-full flex-wrap items-center gap-4 sm:gap-5', className)}>
      <div className="relative mx-auto shrink-0 sm:mx-0" style={{ width: size, height: size }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={slices}
              dataKey="value"
              nameKey="key"
              innerRadius={size * 0.34}
              outerRadius={size * 0.48}
              paddingAngle={total > 0 && slices.length > 1 ? 2 : 0}
              stroke="none"
              isAnimationActive={false}
            >
              {slices.map((d, i) => (
                <Cell key={d.key} fill={d.color ?? colorFor(d.key, i)} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-2xl font-bold">{centerValue}</span>
          {centerLabel && <span className="text-xs text-muted-foreground">{centerLabel}</span>}
        </div>
      </div>
      {legend && (
        <ul className="min-w-0 flex-1 basis-full space-y-2 text-sm sm:basis-40">
          {data.map((d, i) => (
            <li key={d.key} className="flex min-w-0 items-center justify-between gap-2 sm:gap-3">
              <span className="flex min-w-0 items-center gap-2">
                <span className="size-2.5 shrink-0 rounded-full" style={{ background: d.color ?? colorFor(d.key, i) }} />
                <span className="line-clamp-2 break-words">{d.label ?? labelOf(d.key)}</span>
              </span>
              <span className="shrink-0 text-muted-foreground tabular-nums">
                {formatValue(d.value)}
                {showPercent && total > 0 && ` (${Math.round((d.value / total) * 100)}%)`}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function BarChart({
  data,
  xKey,
  series,
  height = 220,
  stacked = false,
  legend = false,
  formatY,
  formatX,
  radius = 6,
}: {
  data: Record<string, unknown>[];
  xKey: string;
  series: { key: string; label?: string; color?: string }[];
  height?: number;
  stacked?: boolean;
  legend?: boolean;
  formatY?: (v: number) => string;
  formatX?: (v: string) => string;
  radius?: number;
}) {
  if (!data.length) return (
    <div style={{ minHeight: height }} className="flex flex-col items-center justify-center gap-2 rounded-xl bg-muted/30 p-5 text-center">
      <BarChart3 aria-hidden="true" className="mb-1 size-8 text-primary" />
      <p className="text-sm font-semibold">No chart data yet</p>
      <p className="text-sm text-muted-foreground">Recorded activity will appear here.</p>
    </div>
  );
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer>
        <RBarChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <CartesianGrid strokeDasharray="2 5" vertical={false} stroke="var(--border)" />
          <XAxis dataKey={xKey} tickLine={false} axisLine={false} fontSize={12} tickFormatter={formatX} stroke="var(--muted-foreground)" />
          <YAxis tickLine={false} axisLine={false} fontSize={12} allowDecimals={false} tickFormatter={formatY} stroke="var(--muted-foreground)" />
          <Tooltip
            cursor={{ fill: 'var(--muted)', opacity: 0.5 }}
            contentStyle={tooltipStyle}
            labelFormatter={(l) => (formatX ? formatX(String(l)) : String(l))}
            formatter={(v, name) => [formatY ? formatY(Number(v)) : String(v), labelOf(String(name))]}
          />
          {legend && <Legend iconType="circle" iconSize={8} formatter={(v) => <span className="text-xs text-muted-foreground">{labelOf(String(v))}</span>} />}
          {series.map((s, i) => (
            <Bar
              key={s.key}
              dataKey={s.key}
              name={s.key}
              stackId={stacked ? 'a' : undefined}
              fill={s.color ?? colorFor(s.key, i)}
              radius={stacked ? (i === series.length - 1 ? [radius, radius, 0, 0] : 0) : [radius, radius, 0, 0]}
              maxBarSize={36}
            />
          ))}
        </RBarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function HBarList({
  items,
  formatValue = (v) => String(v),
  max,
}: {
  items: { key: string; label: ReactNode; value: number; color?: string; right?: ReactNode }[];
  formatValue?: (v: number) => string;
  max?: number;
}) {
  const top = max ?? Math.max(1, ...items.map((i) => i.value));
  return (
    <ul className="w-full min-w-0 space-y-3">
      {items.map((it, i) => (
        <li key={it.key} className="grid min-w-0 grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)_auto] items-center gap-2 text-sm sm:gap-3">
          <span className="min-w-0 truncate">{it.label}</span>
          <div className="h-2 min-w-0 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full" style={{ width: `${(it.value / top) * 100}%`, background: it.color ?? colorFor(it.key, i) }} />
          </div>
          <span className="shrink-0 text-right text-muted-foreground tabular-nums">{it.right ?? formatValue(it.value)}</span>
        </li>
      ))}
    </ul>
  );
}

export function Funnel({ stages }: { stages: { key: string; label: string; count: number }[] }) {
  const top = Math.max(1, stages[0]?.count ?? 1);
  const colors = ['#3b82f6', '#8b5cf6', '#f59e0b', '#10b981', '#ec4899', '#06b6d4'];
  return (
    <div className="space-y-1.5">
      {stages.map((s, i) => {
        const width = 100 - (i * 60) / Math.max(1, stages.length - 1);
        return (
          <div key={s.key} className="flex items-center gap-3">
            <div className="flex flex-1 justify-center">
              <div className="h-8 rounded-md transition-all" style={{ width: `${width}%`, background: colors[i % colors.length], opacity: 0.9 }} />
            </div>
            <div className="w-32 text-xs">
              <p className="text-muted-foreground">{s.label}</p>
              <p className="font-semibold">
                {s.count} <span className="font-normal text-muted-foreground">({Math.round((s.count / top) * 100)}%)</span>
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function RingProgress({ value, size = 44, stroke = 4, color = 'var(--primary)', children }: { value: number; size?: number; stroke?: number; color?: string; children?: ReactNode }) {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(100, value));
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--muted)" strokeWidth={stroke} fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeDasharray={circ} strokeDashoffset={circ * (1 - v / 100)} strokeLinecap="round" />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center text-[10px] font-semibold">{children ?? `${Math.round(v)}%`}</div>
    </div>
  );
}
