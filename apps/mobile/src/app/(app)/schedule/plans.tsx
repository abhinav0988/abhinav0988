import { labelOf } from '@progressstack/shared';
import { Stack as RouterStack, useRouter } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { fmtDate, fmtDay, fmtMinutes } from '@/core/format';
import { PlanDays } from '@/features/learning/PlanDays';
import { toneOf } from '@/features/resources/tones';
import { useLinkTopicRange, usePlans } from '@/features/schedule/api';
import type { PlanSummary } from '@/features/schedule/types';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { confirm } from '@/ui/confirm';
import { Badge, Button, Card, ProgressBar, Row, Segmented, Stack, Text } from '@/ui/primitives';
import { Screen } from '@/ui/Screen';
import { EmptyState, ErrorState, LoadingState } from '@/ui/states';

function Mini({ label, value, tone }: { label: string; value: number; tone?: 'success' | 'danger' | 'warning' | 'primary' }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexGrow: 1, minWidth: '30%', backgroundColor: colors.muted, borderRadius: radius.sm, padding: space.sm, alignItems: 'center' }}>
      <Text variant="title" tone={tone}>
        {value}
      </Text>
      <Text variant="caption" tone="muted">
        {label}
      </Text>
    </View>
  );
}

function PlanCard({ type, plan, title, onOpen, extra, linkTopicId }: { type: 'target' | 'topic'; plan: PlanSummary; title: string; onOpen: () => void; extra?: ReactNode; linkTopicId?: string }) {
  const [open, setOpen] = useState(false);
  const link = useLinkTopicRange();
  return (
    <Card testID={`plan-${plan.id}`}>
      <Stack gap={space.sm}>
        <Row style={{ alignItems: 'flex-start' }}>
          <View style={{ flex: 1 }}>
            <Text weight="700" tone="primary" onPress={onOpen}>
              {title}
            </Text>
            <Text variant="caption" tone="muted">
              {plan.startDate && plan.targetDate ? `${fmtDate(plan.startDate)} → ${fmtDate(plan.targetDate)}` : 'No date range set'}
              {plan.daysRemaining != null ? ` · ${plan.daysRemaining} days left` : ''}
            </Text>
          </View>
          <Badge label={labelOf(plan.status)} tone={toneOf(plan.status)} />
        </Row>
        {plan.totalTasks === 0 ? (
          <>
            <Text variant="small" tone="muted">
              No tasks are linked to this {type === 'target' ? 'goal' : 'topic'} yet, so progress cannot be measured.
            </Text>
            {linkTopicId ? (
              <Button
                small
                variant="secondary"
                icon="link-outline"
                title="Link tasks in this date range"
                loading={link.isPending}
                onPress={async () => {
                  const ok = await confirm(
                    'Link tasks by date range',
                    `Link unlinked study tasks dated inside this topic's start and target dates to "${title}"? Tasks already linked to another topic are not changed.`,
                    'Link tasks',
                    false,
                  );
                  if (ok) link.mutate(linkTopicId);
                }}
              />
            ) : null}
          </>
        ) : (
          <>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text variant="small">
                {plan.dayIndex != null && plan.dayIndex > 0 ? `Day ${plan.dayIndex} of ${plan.totalDays} · ${plan.completedDays} ${plan.completedDays === 1 ? 'day' : 'days'} fully completed` : `Starts ${plan.startDate ? fmtDay(plan.startDate) : 'later'}`}
              </Text>
              <Text variant="heading">{plan.completionPct}%</Text>
            </Row>
            <ProgressBar value={plan.completionPct} label={`${title} completion`} />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs }}>
              <Mini label="Tasks" value={plan.totalTasks} />
              <Mini label="Done" value={plan.completed} tone="success" />
              <Mini label="Active" value={plan.inProgress} tone="primary" />
              <Mini label="Pending" value={plan.pending} tone="warning" />
              <Mini label="Missed" value={plan.missed} tone="danger" />
              <Mini label="Revision" value={plan.revisionSessions} />
            </View>
            <Text variant="caption" tone="muted">
              Planned {fmtMinutes(plan.plannedMin)} · Tracked {fmtMinutes(plan.actualMin)} · Days: {plan.partialDays} partial, {plan.missedDays} missed, {plan.upcomingDays} ahead
            </Text>
            <Text variant="small">
              <Text variant="small" tone="muted">
                Today:{' '}
              </Text>
              {plan.current ? plan.current.title : 'Nothing scheduled'}
            </Text>
            <Text variant="small">
              <Text variant="small" tone="muted">
                Next:{' '}
              </Text>
              {plan.next ? `${plan.next.title} (${fmtDate(plan.next.date)})` : 'Nothing scheduled'}
            </Text>
            {extra}
            <Button small variant="ghost" icon={open ? 'chevron-up' : 'chevron-down'} title="Day-by-day breakdown" onPress={() => setOpen((o) => !o)} />
            {open ? <PlanDays type={type} id={plan.id} /> : null}
          </>
        )}
      </Stack>
    </Card>
  );
}

export default function Plans() {
  const router = useRouter();
  const q = usePlans();
  const [mode, setMode] = useState<'goals' | 'topics'>('goals');
  const data = q.data;
  const goals = data ? data.goals.filter((g) => g.totalTasks > 0 || g.status !== 'completed') : [];
  return (
    <Screen testID="plans-screen" onRefresh={() => q.refetch()}>
      <RouterStack.Screen options={{ title: 'Study plans' }} />
      {q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : !data ? (
        <LoadingState />
      ) : (
        <>
          <Segmented
            value={mode}
            onChange={setMode}
            options={[
              { value: 'goals', label: `Goals (${goals.length})` },
              { value: 'topics', label: `Study topics (${data.topics.length})` },
            ]}
          />
          {mode === 'goals' ? (
            goals.length ? (
              goals.map((g) => (
                <PlanCard
                  key={g.id}
                  type="target"
                  plan={g}
                  title={g.title}
                  onOpen={() => router.push(`/r/targets/${g.id}`)}
                  extra={
                    <Text variant="caption" tone="muted">
                      Goal value {g.currentValue} / {g.targetValue} {g.type === 'hours' ? 'hours' : ''}
                      {g.autoTrack ? ' · tracked automatically' : ''}
                    </Text>
                  }
                />
              ))
            ) : (
              <EmptyState icon="flag-outline" title="No goals yet" body="Create a goal and link tasks to it to track plan progress here." />
            )
          ) : data.topics.length ? (
            data.topics.map((t) => (
              <PlanCard
                key={t.id}
                type="topic"
                plan={t}
                title={t.name}
                onOpen={() => router.push(`/r/study-topics/${t.id}`)}
                linkTopicId={t.startDate && t.targetDate ? t.id : undefined}
                extra={
                  <Text variant="caption" tone="muted">
                    Milestones {t.milestonesDone}/{t.milestonesTotal} · Daily log {fmtMinutes(t.loggedMin)}
                    {t.estimatedHours ? ` of ${t.estimatedHours}h estimated` : ''}
                  </Text>
                }
              />
            ))
          ) : (
            <EmptyState icon="library-outline" title="No study topics" body="Add topics in the Study Plan to see topic-level progress." />
          )}
        </>
      )}
    </Screen>
  );
}
