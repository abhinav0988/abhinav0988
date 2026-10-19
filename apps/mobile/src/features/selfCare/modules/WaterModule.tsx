import { useState } from 'react';
import { View } from 'react-native';
import { Stack as RouterStack, useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { CARE, careProgress, careRange, careStreak, type CareModule } from '@progressstack/shared';
import { Screen } from '@/ui/Screen';
import { Button, Row, Segmented, Stack, Text } from '@/ui/primitives';
import { DateField, TextField } from '@/ui/fields';
import { ErrorState, LoadingState } from '@/ui/states';
import { useCareEntries, useCareMutation, useCareReminders, useCareSummary } from '../api';
import { WaterInsights } from '../WaterInsights';
import {
  CareChart,
  CareEmptyState,
  CareFormSection,
  CareHeroBanner,
  CareHistoryList,
  CareProgressRing,
  CareQuickAction,
  CareReminderRow,
  CareSection,
  CareStatCard,
  CareTimeline,
  fmtAmount,
} from '../ui/CarePrimitives';
import { careToday, waterLog } from './careHelpers';

const MODULE: CareModule = 'water';
const COLOR = CARE.water.color;

export function WaterModule() {
  const router = useRouter();
  const { view: initialView } = useLocalSearchParams<{ view?: string }>();
  const [period, setPeriod] = useState('1');
  const [date, setDate] = useState(careToday());
  const [view, setView] = useState<'today' | 'history' | 'insights' | 'reminders'>(
    initialView === 'reminders' ? 'reminders' : initialView === 'history' ? 'history' : initialView === 'insights' ? 'insights' : 'today',
  );
  const [goalValue, setGoalValue] = useState('');
  const [goalError, setGoalError] = useState('');
  const [page, setPage] = useState(1);

  const recentRange = careRange(date, 30);
  const recent = useCareSummary(recentRange.from, recentRange.to);
  const range = careRange(date, view === 'history' && period === '1' ? 30 : Number(period));
  const summary = useCareSummary(range.from, range.to);
  const records = useCareEntries({ module: MODULE, kind: 'log', ...range, page, limit: 25 });
  const reminders = useCareReminders(MODULE);
  const mutation = useCareMutation();

  const add = () => router.push(`/self-care/edit?module=water` as Href);
  const open = (id: string) => router.push(`/self-care/detail?id=${id}` as Href);

  return (
    <Screen
      testID="self-care-water"
      onRefresh={async () => {
        await Promise.all([summary.refetch(), records.refetch(), reminders.refetch(), recent.refetch()]);
      }}
    >
      <RouterStack.Screen options={{ title: 'Water' }} />
      <CareHeroBanner module="water" title={CARE.water.title} subtitle={CARE.water.subtitle} />

      <Segmented
        value={period}
        options={[
          { value: '1', label: 'Today' },
          { value: '7', label: 'Week' },
          { value: '30', label: 'Month' },
        ]}
        onChange={(v) => {
          setPeriod(v);
          setPage(1);
        }}
      />
      <DateField
        label="Through date"
        value={date}
        onChange={(v) => {
          setDate(v);
          setPage(1);
        }}
      />

      {summary.isPending ? (
        <LoadingState />
      ) : summary.isError ? (
        <ErrorState error={summary.error} onRetry={() => summary.refetch()} />
      ) : summary.data ? (
        <>
          <CareProgressRing
            percent={careProgress(summary.data, MODULE).percent}
            color={COLOR}
            size={200}
            label={`${fmtAmount(careProgress(summary.data, MODULE).total)} ml`}
            sublabel={`of ${fmtAmount(careProgress(summary.data, MODULE).target * summary.data.days)} ml`}
          />

          <Row style={{ gap: 8, flexWrap: 'wrap' }}>
            <CareStatCard
              label="Completed"
              value={String(careProgress(summary.data, MODULE).completed)}
              caption="logs this period"
              color={COLOR}
              icon="checkmark-circle-outline"
            />
            <CareStatCard
              label="Planned"
              value={String(careProgress(summary.data, MODULE).planned)}
              caption="still open"
              color="#94A3B8"
              icon="time-outline"
            />
          </Row>

          {recent.data ? (
            <CareSection title="Consistency">
              <Text weight="700">{careStreak(recent.data, MODULE).current} day streak</Text>
              <Text variant="caption" tone="muted">
                {careStreak(recent.data, MODULE).activeDays} active days · longest {careStreak(recent.data, MODULE).longest} in 30 days
              </Text>
            </CareSection>
          ) : null}

          <Segmented
            value={view}
            options={[
              { value: 'today', label: 'Intake' },
              { value: 'history', label: 'History' },
              { value: 'insights', label: 'Insights' },
              { value: 'reminders', label: 'Remind' },
            ]}
            onChange={(v) => {
              setView(v as typeof view);
              setPage(1);
            }}
          />

          {view === 'today' ? (
            <Stack>
              <CareSection title="Quick add">
                <Row style={{ gap: 8, flexWrap: 'wrap' }}>
                  {[100, 250, 500, 750].map((amount) => (
                    <CareQuickAction
                      key={amount}
                      title={`+ ${amount} ml`}
                      icon="water-outline"
                      color={COLOR}
                      disabled={mutation.isPending}
                      onPress={() => mutation.mutate({ action: 'save', data: waterLog(amount) })}
                    />
                  ))}
                </Row>
                <Button title="Custom amount" icon="add" variant="secondary" onPress={add} />
              </CareSection>

              <CareSection title="Today's intake" action={<Button small title="Add" variant="ghost" onPress={add} />}>
                {records.isPending ? (
                  <LoadingState />
                ) : records.isError ? (
                  <ErrorState error={records.error} onRetry={() => records.refetch()} />
                ) : (
                  <CareTimeline
                    color={COLOR}
                    busy={mutation.isPending}
                    onOpen={open}
                    onToggle={(id, done) =>
                      mutation.mutate({ action: 'save', id, data: { status: done ? 'planned' : 'completed' } })
                    }
                    rows={(records.data?.items ?? []).map((e) => ({
                      id: e.id,
                      time: e.time,
                      title: e.title,
                      meta: `${fmtAmount(e.amount)} ml · ${e.status}`,
                      done: e.status === 'completed',
                    }))}
                  />
                )}
              </CareSection>

              <CareChart
                title="Daily intake"
                format={(v) => `${Math.round(v)} ml`}
                data={Array.from({ length: Math.min(summary.data.days, 14) }, (_, i) => {
                  const d = new Date(`${summary.data.from}T12:00:00Z`);
                  d.setUTCDate(d.getUTCDate() + i);
                  const key = d.toISOString().slice(0, 10);
                  return {
                    label: key.slice(5),
                    value: summary.data.daily.find((row) => row.module === MODULE && row.date === key)?.total ?? 0,
                    color: COLOR,
                  };
                })}
              />

              <CareFormSection title="Daily goal">
                <TextField
                  label="Target (ml)"
                  keyboardType="decimal-pad"
                  value={goalValue || String(careProgress(summary.data, MODULE).target)}
                  onChangeText={setGoalValue}
                />
                {goalError ? <Text tone="danger">{goalError}</Text> : null}
                <Button
                  title="Save goal"
                  loading={mutation.isPending}
                  onPress={async () => {
                    const target = Number(goalValue || careProgress(summary.data, MODULE).target);
                    if (!Number.isFinite(target) || target <= 0) {
                      setGoalError('Enter a positive target in ml.');
                      return;
                    }
                    setGoalError('');
                    try {
                      await mutation.mutateAsync({ action: 'goal', module: MODULE, target });
                    } catch {
                      /* mutation error below */
                    }
                  }}
                />
              </CareFormSection>
            </Stack>
          ) : null}

          {view === 'history' ? (
            <Stack>
              {records.isPending ? (
                <LoadingState />
              ) : records.isError ? (
                <ErrorState error={records.error} onRetry={() => records.refetch()} />
              ) : (
                <CareHistoryList
                  onOpen={open}
                  rows={(records.data?.items ?? []).map((e) => ({
                    id: e.id,
                    title: e.title,
                    meta: `${e.date} · ${e.time} · ${fmtAmount(e.amount)} ml`,
                    badge: e.status,
                  }))}
                />
              )}
              {records.data && records.data.total > 25 ? (
                <Row>
                  <Button small title="Previous" disabled={page === 1} onPress={() => setPage(page - 1)} />
                  <Text variant="caption">
                    {page} / {Math.ceil(records.data.total / 25)}
                  </Text>
                  <Button small title="Next" disabled={page * 25 >= records.data.total} onPress={() => setPage(page + 1)} />
                </Row>
              ) : null}
            </Stack>
          ) : null}

          {view === 'insights' ? (
            <Stack>
              <WaterInsights from={range.from} to={range.to} />
              <CareChart
                title="Period trend"
                format={(v) => `${Math.round(v)} ml`}
                data={Array.from({ length: Math.min(summary.data.days, 31) }, (_, i) => {
                  const d = new Date(`${summary.data.from}T12:00:00Z`);
                  d.setUTCDate(d.getUTCDate() + i);
                  const key = d.toISOString().slice(0, 10);
                  return {
                    label: summary.data.days <= 7 ? key.slice(5) : '',
                    value: summary.data.daily.find((row) => row.module === MODULE && row.date === key)?.total ?? 0,
                    color: COLOR,
                  };
                })}
              />
            </Stack>
          ) : null}

          {view === 'reminders' ? (
            <Stack>
              <Button title="Add reminder" icon="notifications-outline" onPress={() => router.push('/self-care/reminder?module=water' as Href)} />
              {reminders.isPending ? (
                <LoadingState />
              ) : reminders.isError ? (
                <ErrorState error={reminders.error} />
              ) : !reminders.data.items.length ? (
                <CareEmptyState title="No water reminders" body="Create a reminder for hydration prompts." actionLabel="Add reminder" onAction={() => router.push('/self-care/reminder?module=water' as Href)} />
              ) : (
                reminders.data.items.map((r) => (
                  <CareReminderRow
                    key={r.id}
                    title={r.title}
                    meta={`${r.repeat} · ${r.time} · ${r.timezone}`}
                    enabled={r.enabled}
                    onToggle={(enabled) => {
                      if (!mutation.isPending) mutation.mutate({ action: 'reminder', id: r.id, data: { enabled } });
                    }}
                    onEdit={() => router.push(`/self-care/reminder?module=water&id=${r.id}` as Href)}
                  />
                ))
              )}
            </Stack>
          ) : null}
        </>
      ) : null}

      {mutation.isError ? <ErrorState compact error={mutation.error} /> : null}
      <View style={{ height: 24 }} />
    </Screen>
  );
}
