import { View } from 'react-native';
import { Card, Stack, Text, SectionHeader } from '@/ui/primitives';
import { ErrorState, LoadingState } from '@/ui/states';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';
import { useWaterInsights } from './api';

export function WaterInsights({ from, to }: { from: string; to: string }) {
  const { colors } = useTheme();
  const query = useWaterInsights(from, to, true);
  if (query.isPending) return <LoadingState />;
  if (query.isError) return <ErrorState error={query.error} onRetry={() => query.refetch()} />;
  const data = query.data;
  const format = (ml: number) => `${Math.round(ml).toLocaleString()} ml`;
  const max = Math.max(1, ...data.distribution.map((row) => row.totalMl));
  return (
    <Card>
      <Stack>
        <SectionHeader title="Water insights" />
        <Text>Daily average: {format(data.averageMl)}</Text>
        <Text>
          Days at target: {data.daysAtGoal} / {data.days}
        </Text>
        <Text>Highest daily intake: {format(data.bestDayMl)}</Text>
        <Text>Total intake: {format(data.totalMl)}</Text>
        <SectionHeader title="Intake by time of day" />
        {!data.distribution.length ? (
          <Text tone="muted">Log water to see your intake distribution.</Text>
        ) : (
          data.distribution.map((row) => (
            <View key={row.period} style={{ gap: space.xs, marginBottom: space.sm }}>
              <Text weight="600">{row.period}</Text>
              <Text variant="caption" tone="muted">
                {format(row.totalMl)}
              </Text>
              <View style={{ height: 8, borderRadius: 4, backgroundColor: colors.muted, overflow: 'hidden' }}>
                <View style={{ width: `${Math.round((row.totalMl / max) * 100)}%`, height: '100%', backgroundColor: '#38BDF8' }} />
              </View>
            </View>
          ))
        )}
        <Text variant="caption" tone="muted">
          Averages include days with no logged intake. Times use the dates and local times saved with your records.
        </Text>
      </Stack>
    </Card>
  );
}
