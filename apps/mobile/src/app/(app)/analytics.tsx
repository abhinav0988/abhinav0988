import { IllustratedHeader } from '@/ui/IllustratedHeader';
import { Stack as RouterStack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { api, describeError } from '@/core/api/client';
import { addDays, fmtDate, labelOf } from '@/core/format';
import { shareTextFile } from '@/core/files';
import { AnalyticsSection, SECTIONS, type Section } from '@/features/analytics/sections';
import { useScheduleClock } from '@/features/schedule/api';
import { space } from '@/theme/tokens';
import { notify } from '@/ui/confirm';
import { DateField } from '@/ui/fields';
import { Button, Chip, Row, Text } from '@/ui/primitives';
import { Screen } from '@/ui/Screen';

const RANGES = [
  { value: '7', label: '7 days' },
  { value: '30', label: '30 days' },
  { value: '90', label: '90 days' },
  { value: '365', label: '12 months' },
  { value: 'custom', label: 'Custom' },
];

export default function Analytics() {
  const params = useLocalSearchParams<{ section?: string }>();
  const { today } = useScheduleClock();
  const [section, setSection] = useState<Section>(() => SECTIONS.find((s) => s === params.section) ?? 'overview');
  const [days, setDays] = useState('30');
  const [customFrom, setCustomFrom] = useState(() => addDays(today, -29));
  const [customTo, setCustomTo] = useState(today);
  const [exporting, setExporting] = useState(false);
  const range = useMemo(() => {
    if (days === 'custom') return customFrom <= customTo ? { from: customFrom, to: customTo } : { from: customTo, to: customFrom };
    return { from: addDays(today, -(Number(days) - 1)), to: today };
  }, [days, customFrom, customTo, today]);

  const exportCsv = async () => {
    setExporting(true);
    try {
      const csv = await api.get<string>('/analytics/export.csv', range);
      await shareTextFile(`analytics-${range.from}_${range.to}.csv`, String(csv ?? ''), 'text/csv');
    } catch (e) {
      notify('Export failed', describeError(e));
    } finally {
      setExporting(false);
    }
  };

  return (
    <Screen testID="analytics-screen">
      <IllustratedHeader title="Analytics" category="analytics" />
      <RouterStack.Screen
        options={{ title: 'Analytics', headerRight: () => <Button small variant="ghost" icon="download-outline" title="CSV" loading={exporting} onPress={exportCsv} testID="analytics-export" /> }}
      />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
        {SECTIONS.map((s) => (
          <Chip key={s} label={labelOf(s)} selected={section === s} onPress={() => setSection(s)} testID={`analytics-tab-${s}`} />
        ))}
      </ScrollView>
      <Row wrap>
        {RANGES.map((r) => (
          <Chip key={r.value} label={r.label} selected={days === r.value} onPress={() => setDays(r.value)} />
        ))}
      </Row>
      {days === 'custom' ? (
        <Row style={{ alignItems: 'flex-start' }}>
          <View style={{ flex: 1 }}>
            <DateField label="From" required value={customFrom} onChange={(v) => v && setCustomFrom(v)} />
          </View>
          <View style={{ flex: 1 }}>
            <DateField label="To" required value={customTo} onChange={(v) => v && setCustomTo(v)} />
          </View>
        </Row>
      ) : null}
      <Text variant="caption" tone="muted">
        {fmtDate(range.from)} – {fmtDate(range.to)}
      </Text>
      <AnalyticsSection section={section} range={range} />
    </Screen>
  );
}
