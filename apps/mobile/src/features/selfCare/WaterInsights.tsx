import { Card, Stack, Text, SectionHeader } from '@/ui/primitives';
import { ErrorState, LoadingState } from '@/ui/states';
import { useWaterInsights } from './api';

export function WaterInsights({ from, to }: { from: string; to: string }) {
  const query = useWaterInsights(from, to, true);
  if (query.isPending) return <LoadingState />;
  if (query.isError) return <ErrorState error={query.error} onRetry={() => query.refetch()} />;
  const data = query.data;
  const format = (ml: number) => `${Math.round(ml).toLocaleString()} ml`;
  return <Card><Stack><SectionHeader title="Water insights" />
    <Text>Daily average: {format(data.averageMl)}</Text><Text>Days at target: {data.daysAtGoal} / {data.days}</Text>
    <Text>Highest daily intake: {format(data.bestDayMl)}</Text><Text>Total intake: {format(data.totalMl)}</Text>
    <SectionHeader title="Intake by time of day" />
    {!data.distribution.length ? <Text tone="muted">Log water to see your intake distribution.</Text> : data.distribution.map(row => <Text key={row.period}>{row.period}: {format(row.totalMl)}</Text>)}
    <Text variant="caption" tone="muted">Averages include days with no logged intake. Times use the dates and local times saved with your records.</Text>
  </Stack></Card>;
}
