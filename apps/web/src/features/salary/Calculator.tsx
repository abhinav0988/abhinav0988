import { useEffect, useState } from 'react';
import { Calculator as CalcIcon } from 'lucide-react';
import { compensationMath, fmtInr, fmtLpa, fromLpa, type Scenario } from '@progressstack/shared';
import { cn } from '@/lib/utils';
import { Field, Input } from '@/components/ui/form';
import { Card, CardHeader } from '@/components/ui/misc';
import type { SalaryProfile } from './api';
import { lpaField, pctText } from './shared';

const num = (v: string) => (v.trim() === '' ? null : Number(v));

export function Calculator({ profile, scenarios }: { profile: SalaryProfile | null; scenarios: Scenario[] }) {
  const defaultVariable = profile?.currentCtc && profile.variableAnnual != null ? Math.round((profile.variableAnnual / profile.currentCtc) * 100) : 0;
  const [current, setCurrent] = useState(lpaField(profile?.currentCtc));
  const [expected, setExpected] = useState(lpaField(profile?.targetCtc ?? scenarios.find((s) => s.key === 'target')?.annual ?? null));
  const [variablePct, setVariablePct] = useState(String(defaultVariable));
  const [deductions, setDeductions] = useState(profile?.monthlyDeductions != null ? String(profile.monthlyDeductions) : '');

  useEffect(() => {
    setCurrent(lpaField(profile?.currentCtc));
    if (profile?.targetCtc) setExpected(lpaField(profile.targetCtc));
    if (profile?.monthlyDeductions != null) setDeductions(String(profile.monthlyDeductions));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.updatedAt]);

  const cur = num(current);
  const exp = num(expected);
  const invalid = (cur !== null && (!Number.isFinite(cur) || cur < 0)) || (exp !== null && !Number.isFinite(exp));
  const m = exp && exp > 0 && !invalid ? compensationMath({ current: cur ? fromLpa(cur) : null, expected: fromLpa(exp), variablePct: num(variablePct) ?? 0, monthlyDeductions: num(deductions) }) : null;
  const sliderMax = Math.max(30, Math.ceil(((scenarios.at(-1)?.annual ?? 0) / 100_000) * 1.3), Math.ceil((exp ?? 0) * 1.2));

  return (
    <Card>
      <CardHeader title="Expected CTC calculator" subtitle="Your inputs only. Nothing here is saved." icon={<CalcIcon className="size-5 text-primary" />} />
      <div className="space-y-4 px-3 pb-5 sm:px-5">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Current CTC (LPA)">
            <Input type="number" step="0.1" min="0" value={current} onChange={(e) => setCurrent(e.target.value)} aria-label="Current CTC in LPA" />
          </Field>
          <Field label="Expected CTC (LPA)">
            <Input type="number" step="0.1" min="0" value={expected} onChange={(e) => setExpected(e.target.value)} aria-label="Expected CTC in LPA" />
          </Field>
        </div>
        <input
          type="range"
          min={1}
          max={sliderMax}
          step={0.5}
          value={exp ?? 0}
          onChange={(e) => setExpected(e.target.value)}
          className="w-full accent-[var(--primary)]"
          aria-label="Expected CTC slider"
        />
        {scenarios.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {scenarios.map((s) => (
              <button key={s.key} type="button" onClick={() => setExpected(lpaField(s.annual))} className="rounded-lg border px-2 py-1 text-xs hover:bg-muted">
                {s.label}: {fmtLpa(s.annual)}
              </button>
            ))}
          </div>
        )}
        <div className="grid grid-cols-2 gap-3">
          <Field label="Variable share (%)" hint="assumption">
            <Input type="number" min="0" max="100" step="1" value={variablePct} onChange={(e) => setVariablePct(e.target.value)} aria-label="Variable share percent" />
          </Field>
          <Field label="Monthly deductions (₹)" hint="for take-home">
            <Input type="number" min="0" step="100" value={deductions} onChange={(e) => setDeductions(e.target.value)} placeholder="PF + PT + TDS" aria-label="Monthly deductions in rupees" />
          </Field>
        </div>

        {invalid ? (
          <p className="text-sm text-destructive">Enter valid, non-negative amounts.</p>
        ) : !m ? (
          <p className="text-sm text-muted-foreground">Enter an expected CTC to see the breakdown.</p>
        ) : m.error && !m.fixed ? (
          <p className="text-sm text-destructive">{m.error}</p>
        ) : (
          <>
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-xl bg-emerald-50 px-3 py-2 dark:bg-emerald-500/10">
                <p className={cn('text-lg font-bold tabular-nums', (m.pct ?? 0) < 0 ? 'text-red-600' : 'text-emerald-700 dark:text-emerald-300')} data-testid="calc-pct">
                  {pctText(m.pct)}
                </p>
                <p className="text-[11px] text-muted-foreground">Change vs current</p>
              </div>
              <div className="rounded-xl bg-violet-50 px-3 py-2 dark:bg-violet-500/10">
                <p className="text-lg font-bold tabular-nums">{m.annualDiff == null ? '—' : fmtLpa(m.annualDiff)}</p>
                <p className="text-[11px] text-muted-foreground">Annual difference</p>
              </div>
              <div className="rounded-xl bg-blue-50 px-3 py-2 dark:bg-blue-500/10">
                <p className="text-lg font-bold tabular-nums">{fmtInr(m.monthlyGross)}</p>
                <p className="text-[11px] text-muted-foreground">Monthly gross (fixed ÷ 12)</p>
              </div>
            </div>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
              <dt className="text-muted-foreground">Fixed component</dt>
              <dd className="text-right tabular-nums">{fmtLpa(m.fixed)}</dd>
              <dt className="text-muted-foreground">Variable component</dt>
              <dd className="text-right tabular-nums">{fmtLpa(m.variable)}</dd>
              <dt className="text-muted-foreground">Estimated take-home / month</dt>
              <dd className="text-right tabular-nums">{m.takeHome != null ? fmtInr(m.takeHome) : m.error ?? 'Add your deductions'}</dd>
            </dl>
            <p className="text-[11px] text-muted-foreground">
              The variable share{profile?.variableAnnual != null ? ' defaults to your current split' : ''} and deductions are assumptions you control. Take-home is fixed monthly pay minus the deductions you enter; tax is not estimated for you.
            </p>
          </>
        )}
      </div>
    </Card>
  );
}
