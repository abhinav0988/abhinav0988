import { compensationMath, fmtInr, fmtLpa, fromLpa, LAKH, salaryLabel, type Freshness, type Scenario } from '@progressstack/shared';
import { useEffect, useState, type ReactNode } from 'react';
import { Linking, View } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { TextField } from '@/ui/fields';
import { Badge, Card, Chip, Icon, Row, Stack, Text, type BadgeTone } from '@/ui/primitives';
import type { Benchmark, SalaryProfile } from './api';

/** Annual rupees → LPA string for form inputs. */
export const lpaField = (rupees: number | null | undefined) => (rupees == null ? '' : String(Math.round((rupees / LAKH) * 100) / 100));

/** LPA strings back to whole rupees, numeric strings to numbers; blanks become null (same as the website). */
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

export const pctText = (p: number | null | undefined) => (p == null ? '—' : `${p > 0 ? '+' : ''}${p}%`);
export const rangeText = (lo: number | null | undefined, hi: number | null | undefined) => {
  if (lo != null && hi != null) return `${fmtLpa(lo).replace(' LPA', '')} – ${fmtLpa(hi)}`;
  return fmtLpa(lo ?? hi ?? null);
};
export const signedLpa = (n: number) => `${n >= 0 ? '+' : '−'}${fmtLpa(Math.abs(n))}`;

export const OFFER_TONE: Record<string, BadgeTone> = {
  verbal: 'primary',
  received: 'info',
  negotiating: 'warning',
  accepted: 'success',
  declined: 'neutral',
  expired: 'danger',
  withdrawn: 'neutral',
  open: 'warning',
  no_response: 'neutral',
};

const FRESH: Record<Freshness, { label: string; tone: BadgeTone }> = {
  fresh: { label: 'Fresh (≤6 months)', tone: 'success' },
  aging: { label: '6–12 months old', tone: 'warning' },
  stale: { label: 'Stale (>12 months)', tone: 'danger' },
  future: { label: 'Future date', tone: 'neutral' },
};
export function FreshnessBadge({ value }: { value: Freshness }) {
  return <Badge label={FRESH[value].label} tone={FRESH[value].tone} />;
}

export function SourceLink({ b }: { b: Pick<Benchmark, 'source' | 'sourceUrl'> }) {
  if (!b.sourceUrl) return <Text variant="caption">{salaryLabel(b.source)}</Text>;
  return (
    <Text variant="caption" tone="primary" accessibilityRole="link" onPress={() => Linking.openURL(b.sourceUrl!)}>
      {salaryLabel(b.source)} ↗
    </Text>
  );
}

export function Notice({ tone = 'info', title, children }: { tone?: 'info' | 'warn'; title?: string; children: ReactNode }) {
  const { colors } = useTheme();
  const [bg, fg] = tone === 'warn' ? [colors.warningSoft, colors.warning] : [colors.infoSoft, colors.info];
  return (
    <View accessibilityRole="summary" style={{ flexDirection: 'row', gap: space.sm, backgroundColor: bg, borderRadius: radius.md, padding: space.md }}>
      <Icon name={tone === 'warn' ? 'warning-outline' : 'information-circle-outline'} size={18} color={fg} />
      <View style={{ flex: 1, gap: 2 }}>
        {title ? (
          <Text variant="small" weight="700" style={{ color: fg }}>
            {title}
          </Text>
        ) : null}
        {typeof children === 'string' ? (
          <Text variant="small" style={{ color: fg }}>
            {children}
          </Text>
        ) : (
          children
        )}
      </View>
    </View>
  );
}

export function Bullets({ items, tone = 'muted' }: { items: string[]; tone?: 'muted' | 'warning' | 'default' }) {
  return (
    <Stack gap={2}>
      {items.map((x) => (
        <Text key={x} variant="caption" tone={tone}>
          • {x}
        </Text>
      ))}
    </Stack>
  );
}

type RangeRow = { key: string; label: string; sub?: string; min: number | null; mid: number | null; max: number | null; highlight?: boolean };

/** Min–max bars per benchmark with a median tick and markers for current and target pay (website RangeChart). */
export function RangeChart({ rows, current, target }: { rows: RangeRow[]; current: number | null; target?: number | null }) {
  const { colors } = useTheme();
  const values = rows.flatMap((r) => [r.min, r.mid, r.max]).concat(current, target ?? null).filter((n): n is number => typeof n === 'number');
  if (!values.length) return null;
  const hi = Math.max(...values) * 1.08;
  const lo = Math.max(0, Math.min(...values) * 0.85);
  const pos = (v: number) => ((v - lo) / (hi - lo || 1)) * 100;
  const range = colors.success;
  const market = colors.primary;
  return (
    <Stack gap={space.sm}>
      {rows.map((r) => {
        const a = r.min ?? r.mid ?? r.max!;
        const b = r.max ?? r.mid ?? r.min!;
        return (
          <View key={r.key} accessible accessibilityLabel={`${r.label}: ${rangeText(r.min, r.max)}${r.mid ? `, median ${fmtLpa(r.mid)}` : ''}`} style={{ gap: 4 }}>
            <Row>
              <Text variant="caption" weight="600" numberOfLines={1} style={{ flex: 1 }}>
                {r.label}
              </Text>
              <Text variant="caption" tone="muted">
                {rangeText(r.min, r.max)}
              </Text>
            </Row>
            {r.sub ? (
              <Text variant="caption" tone="faint" numberOfLines={1}>
                {r.sub}
              </Text>
            ) : null}
            <View style={{ height: 18, borderRadius: 6, backgroundColor: colors.muted }}>
              <View
                style={{
                  position: 'absolute',
                  top: 4,
                  bottom: 4,
                  left: `${pos(a)}%`,
                  width: `${Math.max(2, pos(b) - pos(a))}%`,
                  borderRadius: 4,
                  backgroundColor: `${r.highlight ? market : range}AA`,
                }}
              />
              {r.mid != null ? <View style={{ position: 'absolute', top: 2, bottom: 2, width: 4, borderRadius: 2, left: `${pos(r.mid)}%`, backgroundColor: r.highlight ? market : range }} /> : null}
              {current != null ? <View style={{ position: 'absolute', top: 0, bottom: 0, width: 2, left: `${pos(current)}%`, backgroundColor: colors.info }} /> : null}
              {target != null ? <View style={{ position: 'absolute', top: 0, bottom: 0, width: 2, left: `${pos(target)}%`, backgroundColor: colors.warning }} /> : null}
            </View>
          </View>
        );
      })}
      <Row wrap gap={space.md}>
        {current != null ? <Legend color={colors.info} label={`Your current (${fmtLpa(current)})`} /> : null}
        {target != null ? <Legend color={colors.warning} label={`Your target (${fmtLpa(target)})`} /> : null}
        <Legend color={range} label="Reported range" />
      </Row>
    </Stack>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <Row gap={4}>
      <View style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: color }} />
      <Text variant="caption" tone="muted">
        {label}
      </Text>
    </Row>
  );
}

export function ScenarioCard({ s }: { s: Scenario }) {
  const { colors } = useTheme();
  return (
    <Card style={{ flex: 1, minWidth: 220, borderColor: s.key === 'target' ? colors.primary : colors.border }} testID={`scenario-${s.key}`}>
      <Text variant="caption" tone="muted">
        {s.label}
      </Text>
      <Text variant="heading">{fmtLpa(s.annual)}</Text>
      <Text variant="small" weight="600" tone={s.belowCurrent ? 'danger' : 'success'}>
        {pctText(s.pct)} {s.annualDiff != null ? `(${signedLpa(s.annualDiff)})` : ''}
      </Text>
      <View style={{ marginTop: space.xs }}>
        <Bullets items={s.evidence} />
        <Bullets items={s.assumptions} tone="warning" />
      </View>
    </Card>
  );
}

const num = (v: string) => (v.trim() === '' ? null : Number(v));

/** Expected CTC calculator: the user's own inputs only, nothing is saved (website Calculator). */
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
  }, [profile?.updatedAt]);

  const cur = num(current);
  const exp = num(expected);
  const invalid = (cur !== null && (!Number.isFinite(cur) || cur < 0)) || (exp !== null && !Number.isFinite(exp));
  const m =
    exp && exp > 0 && !invalid ? compensationMath({ current: cur ? fromLpa(cur) : null, expected: fromLpa(exp), variablePct: num(variablePct) ?? 0, monthlyDeductions: num(deductions) }) : null;

  return (
    <Card testID="salary-calculator">
      <Stack gap={space.sm}>
        <Text variant="title">Expected CTC calculator</Text>
        <Text variant="caption" tone="muted">
          Your inputs only. Nothing here is saved.
        </Text>
        <Row gap={space.sm}>
          <View style={{ flex: 1 }}>
            <TextField label="Current CTC (LPA)" value={current} onChangeText={setCurrent} keyboardType="decimal-pad" />
          </View>
          <View style={{ flex: 1 }}>
            <TextField label="Expected CTC (LPA)" value={expected} onChangeText={setExpected} keyboardType="decimal-pad" testID="calc-expected" />
          </View>
        </Row>
        {scenarios.length ? (
          <Row wrap gap={6}>
            {scenarios.map((s) => (
              <Chip key={s.key} label={`${s.label}: ${fmtLpa(s.annual)}`} onPress={() => setExpected(lpaField(s.annual))} />
            ))}
          </Row>
        ) : null}
        <Row gap={space.sm}>
          <View style={{ flex: 1 }}>
            <TextField label="Variable share (%)" hint="Assumption" value={variablePct} onChangeText={setVariablePct} keyboardType="number-pad" />
          </View>
          <View style={{ flex: 1 }}>
            <TextField label="Monthly deductions (₹)" hint="For take-home" value={deductions} onChangeText={setDeductions} keyboardType="number-pad" placeholder="PF + PT + TDS" />
          </View>
        </Row>
        {invalid ? (
          <Text tone="danger">Enter valid, non-negative amounts.</Text>
        ) : !m ? (
          <Text tone="muted">Enter an expected CTC to see the breakdown.</Text>
        ) : m.error && !m.fixed ? (
          <Text tone="danger">{m.error}</Text>
        ) : (
          <Stack gap={space.sm}>
            <Row wrap gap={space.sm}>
              <Metric label="Change vs current" value={pctText(m.pct)} tone={(m.pct ?? 0) < 0 ? 'danger' : 'success'} testID="calc-pct" />
              <Metric label="Annual difference" value={m.annualDiff == null ? '—' : fmtLpa(m.annualDiff)} />
              <Metric label="Monthly gross (fixed ÷ 12)" value={fmtInr(m.monthlyGross)} />
            </Row>
            <KeyValue label="Fixed component" value={fmtLpa(m.fixed)} />
            <KeyValue label="Variable component" value={fmtLpa(m.variable)} />
            <KeyValue label="Estimated take-home / month" value={m.takeHome != null ? fmtInr(m.takeHome) : m.error ?? 'Add your deductions'} />
            <Text variant="caption" tone="faint">
              The variable share{profile?.variableAnnual != null ? ' defaults to your current split' : ''} and deductions are assumptions you control. Take-home is fixed monthly pay minus the
              deductions you enter; tax is not estimated for you.
            </Text>
          </Stack>
        )}
      </Stack>
    </Card>
  );
}

function Metric({ label, value, tone, testID }: { label: string; value: string; tone?: 'danger' | 'success'; testID?: string }) {
  const { colors } = useTheme();
  return (
    <View style={{ flex: 1, minWidth: 96, backgroundColor: colors.muted, borderRadius: radius.md, padding: space.sm }}>
      <Text variant="title" tone={tone} testID={testID}>
        {value}
      </Text>
      <Text variant="caption" tone="muted">
        {label}
      </Text>
    </View>
  );
}

export function KeyValue({ label, value }: { label: string; value: ReactNode }) {
  return (
    <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
      <Text variant="small" tone="muted" style={{ flex: 1 }}>
        {label}
      </Text>
      {typeof value === 'string' || typeof value === 'number' ? (
        <Text variant="small" weight="600" style={{ flexShrink: 1, textAlign: 'right' }}>
          {value}
        </Text>
      ) : (
        value
      )}
    </Row>
  );
}
