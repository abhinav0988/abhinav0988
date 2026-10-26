import { View } from 'react-native';
import Svg, { Circle, Polyline, Rect } from 'react-native-svg';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';
import { Dot, Row, Text } from './primitives';
import { EmptyState } from './states';

export interface BarDatum {
  label: string;
  value: number;
  color?: string;
}

/** Vertical bar chart. Values are drawn relative to the largest bar; an accessible summary is provided. */
export function BarChart({ data, height = 140, format = (v: number) => String(v), title }: { data: BarDatum[]; height?: number; format?: (v: number) => string; title: string }) {
  const { colors } = useTheme();
  const max = Math.max(1, ...data.map((d) => d.value));
  const summary = data.map((d) => `${d.label} ${format(d.value)}`).join(', ');
  if (!data.length) return <EmptyState compact icon="bar-chart-outline" title="No chart data yet" body="Recorded activity will appear here." />;
  return (
    <View accessible accessibilityLabel={`${title}: ${summary || 'no data'}`}>
      <Row gap={6} style={{ alignItems: 'flex-end', height }}>
        {data.map((d, i) => (
          <View key={`${d.label}-${i}`} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', height }}>
            <Text variant="caption" tone="faint" numberOfLines={1}>
              {d.value ? format(d.value) : ''}
            </Text>
            <View style={{ width: '70%', maxWidth: 28, height: Math.max(2, ((height - 20) * d.value) / max), borderRadius: 6, backgroundColor: d.color ?? colors.primary }} />
          </View>
        ))}
      </Row>
      <Row gap={6} style={{ marginTop: 4 }}>
        {data.map((d, i) => (
          <Text key={`${d.label}-l-${i}`} variant="caption" tone="muted" numberOfLines={1} center style={{ flex: 1 }}>
            {d.label}
          </Text>
        ))}
      </Row>
    </View>
  );
}

/** Side-by-side bars per label for several series (e.g. scheduled / completed / missed per day). */
export function GroupedBarChart<K extends string>({
  rows,
  series,
  height = 150,
  title,
}: {
  rows: ({ label: string } & Record<K, number>)[];
  series: { key: K; label: string; color: string }[];
  height?: number;
  title: string;
}) {
  const max = Math.max(1, ...rows.flatMap((r) => series.map((s) => r[s.key] ?? 0)));
  const summary = rows.map((r) => `${r.label}: ${series.map((s) => `${s.label} ${r[s.key] ?? 0}`).join(', ')}`).join('; ');
  return (
    <View accessible accessibilityLabel={`${title}. ${summary || 'No data'}`} style={{ gap: space.sm }}>
      <Row gap={4} style={{ alignItems: 'flex-end', height }}>
        {rows.map((r, i) => (
          <View key={`${r.label}-${i}`} style={{ flex: 1, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 1, height }}>
            {series.map((s) => (
              <View key={s.key} style={{ flex: 1, maxWidth: 10, height: Math.max(r[s.key] ? 2 : 0, (height * (r[s.key] ?? 0)) / max), borderRadius: 3, backgroundColor: s.color }} />
            ))}
          </View>
        ))}
      </Row>
      <Row gap={4}>
        {rows.map((r, i) => (
          <Text key={`${r.label}-l-${i}`} variant="caption" tone="muted" numberOfLines={1} center style={{ flex: 1, fontSize: 10 }}>
            {rows.length > 14 && i % 3 ? '' : r.label}
          </Text>
        ))}
      </Row>
      <Row wrap gap={12}>
        {series.map((s) => (
          <Row key={s.key} gap={6}>
            <Dot color={s.color} />
            <Text variant="caption" tone="muted">
              {s.label}
            </Text>
          </Row>
        ))}
      </Row>
    </View>
  );
}

export function Ring({ percent, size = 120, stroke = 12, color, label, sublabel }: { percent: number; size?: number; stroke?: number; color?: string; label?: string; sublabel?: string }) {
  const { colors } = useTheme();
  const p = Math.max(0, Math.min(100, Number.isFinite(percent) ? percent : 0));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <View accessible accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(p) }} accessibilityLabel={sublabel ?? 'Progress'} style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.muted} strokeWidth={stroke} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color ?? colors.primary}
          strokeWidth={stroke}
          fill="none"
          strokeDasharray={`${(c * p) / 100} ${c}`}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <Text variant="heading" numberOfLines={1} adjustsFontSizeToFit style={{ maxWidth: size - stroke * 3, fontSize: Math.min(22, size * .23), textAlign: 'center' }}>{label ?? `${Math.round(p)}%`}</Text>
      {sublabel ? (
        <Text variant="caption" tone="muted">
          {sublabel}
        </Text>
      ) : null}
    </View>
  );
}

export function LineChart({ values, height = 120, title }: { values: number[]; height?: number; title: string }) {
  const { colors } = useTheme();
  const width = 300;
  const max = Math.max(1, ...values);
  const step = values.length > 1 ? width / (values.length - 1) : width;
  const points = values.map((v, i) => `${i * step},${height - 6 - ((height - 12) * v) / max}`).join(' ');
  if (!values.length) return <EmptyState compact icon="analytics-outline" title="No trend data yet" body="Recorded activity will appear here." />;
  return (
    <View accessible accessibilityLabel={`${title}: ${values.join(', ')}`}>
      <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
        {[0.25, 0.5, 0.75, 1].map((fraction) => <Rect key={fraction} x={0} y={(height - 1) * fraction} width={width} height={1} fill={colors.border} opacity={0.6} />)}
        {values.length > 1 ? <Polyline points={points} fill="none" stroke={colors.primary} strokeWidth={3} strokeLinejoin="round" /> : null}
      </Svg>
    </View>
  );
}

/** Labelled horizontal bars (category breakdowns). */
export function HBarList({ items, max }: { items: { key: string; label: string; value: number; color?: string; right?: string }[]; max?: number }) {
  const { colors } = useTheme();
  const top = max ?? Math.max(1, ...items.map((i) => i.value));
  return (
    <View style={{ gap: space.sm }}>
      {items.map((i) => (
        <View key={i.key} accessible accessibilityLabel={`${i.label}: ${i.right ?? i.value}`} style={{ gap: 4 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text variant="small" numberOfLines={1} style={{ flex: 1 }}>
              {i.label}
            </Text>
            <Text variant="caption" tone="muted">
              {i.right ?? i.value}
            </Text>
          </Row>
          <View style={{ height: 8, borderRadius: 4, backgroundColor: colors.muted, overflow: 'hidden' }}>
            <View style={{ width: `${Math.min(100, (i.value / top) * 100)}%`, height: 8, backgroundColor: i.color ?? colors.primary }} />
          </View>
        </View>
      ))}
    </View>
  );
}

/** Horizontal stacked share bar with a legend, for category splits. */
export function ShareBar({ parts }: { parts: { label: string; value: number; color: string }[] }) {
  const { colors } = useTheme();
  const total = parts.reduce((s, p) => s + p.value, 0);
  return (
    <View style={{ gap: space.sm }}>
      <View style={{ flexDirection: 'row', height: 12, borderRadius: 6, overflow: 'hidden', backgroundColor: colors.muted }}>
        {total > 0 ? parts.map((p) => <View key={p.label} style={{ flex: p.value, backgroundColor: p.color }} />) : null}
      </View>
      <Row wrap gap={12}>
        {parts.map((p) => (
          <Row key={p.label} gap={6}>
            <Dot color={p.color} />
            <Text variant="caption" tone="muted">
              {p.label} {total ? `${Math.round((p.value / total) * 100)}%` : ''}
            </Text>
          </Row>
        ))}
      </Row>
    </View>
  );
}
