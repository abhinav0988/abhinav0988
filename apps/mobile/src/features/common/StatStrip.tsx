import { View } from 'react-native';
import type { Query } from '@/core/api/client';
import { useGet } from '@/core/api/useGet';
import { space } from '@/theme/tokens';
import { StatCard, Text, type IconName } from '@/ui/primitives';
import { Skeleton } from '@/ui/states';

export interface StatItem {
  label: string;
  value: string | number;
  icon?: IconName;
  hint?: string;
}

/** Row of summary cards fed by one of the API's `/stats` endpoints. */
export function StatStrip<T>({ path, query, cards, testID }: { path: string; query?: Query; cards: (data: T) => StatItem[]; testID?: string }) {
  const q = useGet<T>(path, query);
  if (q.isLoading) return <Skeleton height={72} />;
  if (q.isError || !q.data) {
    return (
      <Text variant="caption" tone="muted" onPress={() => q.refetch()} accessibilityRole="button">
        Summary unavailable. Tap to retry.
      </Text>
    );
  }
  return (
    <View testID={testID} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
      {cards(q.data).map((c) => (
        <StatCard key={c.label} label={c.label} value={c.value} icon={c.icon} hint={c.hint} />
      ))}
    </View>
  );
}
