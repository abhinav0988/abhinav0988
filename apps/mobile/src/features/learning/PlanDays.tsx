import { labelOf } from '@progressstack/shared';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { api } from '@/core/api/client';
import { fmtDay, fmtTime } from '@/core/format';
import { toneOf } from '../resources/tones';
import { useTheme } from '@/theme/ThemeProvider';
import { categoryColor } from '@/theme/tokens';
import { Badge, Card, Dot, Row, SectionHeader, Stack, Text } from '@/ui/primitives';

interface PlanDay {
  date: string;
  total: number;
  completed: number;
  missed: number;
  open: number;
  status: string;
  tasks: { id: string; title: string; state: string; kind: string; dueTime: string | null; liveMin: number }[];
}

/** Day-by-day plan of the scheduled tasks linked to a goal or study topic. */
export function PlanDays({ type, id }: { type: 'target' | 'topic'; id: string }) {
  const router = useRouter();
  const { colors } = useTheme();
  const [all, setAll] = useState(false);
  const q = useQuery({ queryKey: ['schedule', 'plan-days', type, id], queryFn: () => api.get<{ today: string; days: PlanDay[] }>(`/schedule/plans/${type}/${id}/days`) });
  const days = q.data?.days ?? [];
  const today = q.data?.today ?? '';
  const upcomingFirst = all ? days : days.filter((d) => d.date >= today).slice(0, 7);
  return (
    <Stack gap={8}>
      <SectionHeader title="Day-by-day plan" action={days.length > 7 ? (all ? 'Show upcoming' : 'Show all') : undefined} onAction={() => setAll((s) => !s)} />
      {q.isError ? <Text tone="danger">Could not load plan.</Text> : null}
      {!q.isLoading && !days.length ? <Text tone="muted">No scheduled tasks are linked yet. Link tasks from My Schedule or add tasks with this {type === 'target' ? 'goal' : 'topic'}.</Text> : null}
      {upcomingFirst.map((d) => (
        <Card key={d.date} style={{ gap: 6, borderColor: d.date === today ? colors.primary : colors.border }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text weight="600">{fmtDay(d.date)}</Text>
            <Badge label={`${d.completed}/${d.total} · ${labelOf(d.status)}`} tone={toneOf(d.status === 'done' ? 'completed' : d.status)} />
          </Row>
          {d.tasks.map((t) => (
            <Row key={t.id}>
              <Dot color={categoryColor(t.kind)} />
              <Text variant="small" style={{ flex: 1 }} numberOfLines={1} onPress={() => router.push(`/schedule/task/${t.id}`)}>
                {t.dueTime ? `${fmtTime(t.dueTime)} · ` : ''}
                {t.title}
              </Text>
              <Badge label={labelOf(t.state)} tone={toneOf(t.state)} />
            </Row>
          ))}
        </Card>
      ))}
    </Stack>
  );
}
