/**
 * Dedicated premium shell for modules that share the care data model but need
 * category-colored heroes, rings, timelines, and library panels instead of the
 * generic CareDashboard chrome.
 */
import { CategoryOverview } from './CategoryOverview';
import { useState } from 'react';
import { View } from 'react-native';
import { Stack as RouterStack, useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { CARE, careProgress, careRange, careStreak, type CareModule } from '@progressstack/shared';
import { Screen } from '@/ui/Screen';
import { Button, Card, Row, Segmented, Stack, Text } from '@/ui/primitives';
import { DateField, TextField } from '@/ui/fields';
import { ErrorState, LoadingState } from '@/ui/states';
import { RecordedInsights } from '../RecordedInsights';
import { useCareEntries, useCareMutation, useCareReminders, useCareSummary } from '../api';
import {
  CareChart,
  CareEmptyState,
  CareFormSection,
  CareHeroBanner,
  CareHistoryList,
  CareQuickAction,
  CareReminderRow,
  CareSection,
  CareStatCard,
  CareTimeline,
  fmtAmount,
  moduleIcon,
} from '../ui/CarePrimitives';
import { base, careToday } from './careHelpers';

export function PremiumModule({ module }: { module: CareModule }) {
  const router = useRouter();
  const { view: initialView } = useLocalSearchParams<{ view?: string }>();
  const color = CARE[module].color;
  const [calendarDate, setCalendarDate] = useState<string | null>(null);
  const [period, setPeriod] = useState('1');
  const [date, setDate] = useState(careToday());
  const [view, setView] = useState<'today' | 'history' | 'library' | 'reminders'>(
    initialView === 'reminders' ? 'reminders' : module === 'appointments' ? 'today' : 'today',
  );
  const [routine, setRoutine] = useState<'Morning' | 'Night' | 'all'>('all');
  const [search, setSearch] = useState('');
  const [goalValue, setGoalValue] = useState('');
  const [goalError, setGoalError] = useState('');
  const [page, setPage] = useState(1);

  const recentRange = careRange(date, 30);
  const recent = useCareSummary(recentRange.from, recentRange.to);
  const range = calendarDate ? { from: calendarDate, to: calendarDate } : careRange(date, view === 'history' && period === '1' ? 30 : Number(period));
  const summary = useCareSummary(range.from, range.to);
  const records = useCareEntries({
    module,
    kind: view === 'library' ? 'item' : 'log',
    ...(view === 'library'
      ? {}
      : module === 'appointments' && view === 'today' && !calendarDate
        ? { from: date, to: new Date(Date.parse(date) + 90 * 86400000).toISOString().slice(0, 10), status: 'planned' }
        : range),
    q: search,
    page,
    limit: 25,
  });
  const reminders = useCareReminders(module);
  const mutation = useCareMutation();

  const add = (kind: 'log' | 'item' = 'log') => router.push(`/self-care/edit?module=${module}&kind=${kind}` as Href);
  const open = (id: string) => router.push(`/self-care/detail?id=${id}` as Href);

  const filtered =
    module === 'skincare' && routine !== 'all'
      ? (records.data?.items ?? []).filter((e) => !e.details.routine || e.details.routine === routine)
      : (records.data?.items ?? []);

  return (
    <Screen
      testID={`self-care-${module}`}
      onRefresh={async () => {
        await Promise.all([summary.refetch(), records.refetch(), reminders.refetch(), recent.refetch()]);
      }}
    >
      <RouterStack.Screen options={{ title: CARE[module].label }} />
      <CareHeroBanner module={module} title={CARE[module].title} subtitle={CARE[module].subtitle} />

      <Segmented
        value={period}
        options={[
          { value: '1', label: 'Today' },
          { value: '7', label: 'Week' },
          { value: '30', label: 'Month' },
        ]}
        onChange={(v) => {
          setPeriod(v);
          setCalendarDate(null);
          setPage(1);
        }}
      />
      <DateField
        label="Through date"
        value={date}
        onChange={(v) => {
          setDate(v || careToday());
          setCalendarDate(null);
          setPage(1);
        }}
      />

      {summary.isPending ? (
        <LoadingState />
      ) : summary.isError ? (
        <ErrorState error={summary.error} onRetry={() => summary.refetch()} />
      ) : summary.data ? (
        <>
          <CategoryOverview module={module} summary={summary.data} open={open} add={add} chooseDate={day => { setCalendarDate(day); setDate(day); setView('history'); setPeriod('1'); setPage(1); }} />
          <RecordedInsights module={module} summary={summary.data} />

          <Row style={{ gap: 8, flexWrap: 'wrap' }}>
            <CareStatCard
              label="Completed"
              value={String(careProgress(summary.data, module).completed)}
              color={color}
              icon="checkmark-circle-outline"
            />
            <CareStatCard
              label="Planned"
              value={String(careProgress(summary.data, module).planned)}
              color="#94A3B8"
              icon="time-outline"
            />
          </Row>

          {recent.data ? (
            <CareSection title="Consistency">
              <Text weight="700">{careStreak(recent.data, module).current} day streak</Text>
              <Text variant="caption" tone="muted">
                {careStreak(recent.data, module).activeDays} active · best {careStreak(recent.data, module).longest} (30 days)
              </Text>
            </CareSection>
          ) : null}

          <Row style={{ gap: 8, flexWrap: 'wrap' }}>
            <CareQuickAction
              title={module === 'appointments' ? 'Book' : 'Add'}
              icon="add"
              color={color}
              onPress={() => add()}
            />
            <CareQuickAction title={`Add ${CARE[module].item}`} icon={moduleIcon(module)} color="#0BB884" onPress={() => add('item')} />
            {(module === 'fitness' || module === 'reading') && (
              <CareQuickAction
                title="Timed session"
                icon="timer-outline"
                color="#8B5CF6"
                disabled={mutation.isPending}
                onPress={async () => {
                  try {
                    const saved = await mutation.mutateAsync({
                      action: 'save',
                      data: {
                        ...base(module),
                        title: module === 'reading' ? 'Reading session' : 'Workout session',
                        amount: 0,
                        status: 'planned',
                      },
                    });
                    router.push(`/self-care/detail?id=${encodeURIComponent((saved as { id: string }).id)}` as Href);
                  } catch {
                    /* mutation error */
                  }
                }}
              />
            )}
            <CareQuickAction title="Remind" icon="notifications-outline" color="#ED497D" onPress={() => router.push(`/self-care/reminder?module=${module}` as Href)} />
          </Row>

          <Segmented
            value={view}
            options={[
              { value: 'today', label: module === 'appointments' ? 'Upcoming' : 'Plan' },
              { value: 'history', label: 'History' },
              { value: 'library', label: module === 'reading' ? 'Books' : 'Library' },
              { value: 'reminders', label: 'Remind' },
            ]}
            onChange={(v) => {
              setView(v as typeof view);
              setPage(1);
            }}
          />

          {module === 'skincare' && view === 'today' ? (
            <Segmented
              value={routine}
              options={[
                { value: 'all', label: 'All' },
                { value: 'Morning', label: 'Morning' },
                { value: 'Night', label: 'Night' },
              ]}
              onChange={(v) => setRoutine(v as typeof routine)}
            />
          ) : null}

          {view === 'reminders' ? (
            <Stack>
              <Button title="Add reminder" onPress={() => router.push(`/self-care/reminder?module=${module}` as Href)} />
              {reminders.isPending ? (
                <LoadingState />
              ) : reminders.isError ? (
                <ErrorState error={reminders.error} />
              ) : !reminders.data.items.length ? (
                <CareEmptyState title="No reminders" body="Create a reminder for this tracker." actionLabel="Add" onAction={() => router.push(`/self-care/reminder?module=${module}` as Href)} />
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
                    onEdit={() => router.push(`/self-care/reminder?module=${module}&id=${r.id}` as Href)}
                  />
                ))
              )}
            </Stack>
          ) : (
            <Stack>
              <TextField
                label="Search"
                value={search}
                onChangeText={(s) => {
                  setSearch(s);
                  setPage(1);
                }}
                placeholder="Search…"
              />
              {view === 'library' ? <Button title={`Add ${CARE[module].item}`} variant="secondary" onPress={() => add('item')} /> : null}

              {records.isPending ? (
                <LoadingState />
              ) : records.isError ? (
                <ErrorState error={records.error} onRetry={() => records.refetch()} />
              ) : view === 'history' ? (
                <CareHistoryList
                  onOpen={open}
                  rows={filtered.map((e) => ({
                    id: e.id,
                    title: e.title,
                    meta: `${e.date} · ${e.time} · ${fmtAmount(e.amount)} ${CARE[module].unit}`,
                    badge: e.status,
                  }))}
                />
              ) : view === 'library' ? (
                !filtered.length ? (
                  <CareEmptyState title={`No ${CARE[module].item.toLowerCase()}s yet`} body="Add items to your library." actionLabel="Add" onAction={() => add('item')} />
                ) : (
                  filtered.map((item) => (
                    <Card key={item.id} onPress={() => open(item.id)}>
                      <Stack>
                        <Text weight="700">{item.title}</Text>
                        <Text variant="caption" tone="muted">
                          {String(item.details.author ?? item.details.brand ?? item.details.muscle ?? item.details.recordType ?? item.status)}
                        </Text>
                        <Button
                          small
                          title="Log"
                          onPress={() => router.push(`/self-care/edit?module=${module}&parentId=${item.id}` as Href)}
                        />
                      </Stack>
                    </Card>
                  ))
                )
              ) : (
                <CareTimeline
                  color={color}
                  busy={mutation.isPending}
                  onOpen={open}
                  onToggle={(id, done) => {
                    const entry = filtered.find((e) => e.id === id);
                    if (entry?.details.sessionState || entry?.details.workoutState) return;
                    mutation.mutate({ action: 'save', id, data: { status: done ? 'planned' : 'completed' } });
                  }}
                  rows={filtered.map((e) => ({
                    id: e.id,
                    time: e.time,
                    title: e.title,
                    meta: `${fmtAmount(e.amount)} ${CARE[module].unit} · ${e.status}${e.details.sessionState || e.details.workoutState ? ` · ${String(e.details.sessionState ?? e.details.workoutState)}` : ''}`,
                    done: e.status === 'completed',
                    // timed sessions must use detail actions — toggle omitted via onToggle guard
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
          )}

          <CareChart
            title="Activity trend"
            data={Array.from({ length: Math.min(summary.data.days, 14) }, (_, i) => {
              const d = new Date(`${summary.data.from}T12:00:00Z`);
              d.setUTCDate(d.getUTCDate() + i);
              const key = d.toISOString().slice(0, 10);
              return {
                label: key.slice(5),
                value: summary.data.daily.find((row) => row.module === module && row.date === key)?.total ?? 0,
                color,
              };
            })}
          />

          <CareFormSection title="Daily goal">
            <TextField
              label={`Target (${CARE[module].unit})`}
              keyboardType="decimal-pad"
              value={goalValue || String(careProgress(summary.data, module).target)}
              onChangeText={setGoalValue}
            />
            {goalError ? <Text tone="danger">{goalError}</Text> : null}
            <Button
              title="Save goal"
              loading={mutation.isPending}
              onPress={async () => {
                const target = Number(goalValue || careProgress(summary.data, module).target);
                if (!Number.isFinite(target) || target <= 0) {
                  setGoalError('Enter a positive target.');
                  return;
                }
                setGoalError('');
                try {
                  await mutation.mutateAsync({ action: 'goal', module, target });
                } catch {
                  /* mutation error */
                }
              }}
            />
          </CareFormSection>
        </>
      ) : null}

      {mutation.isError ? <ErrorState compact error={mutation.error} /> : null}
      <View style={{ height: 24 }} />
    </Screen>
  );
}
