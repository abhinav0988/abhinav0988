import { useState } from 'react';
import { View } from 'react-native';
import { Stack as RouterStack, useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { CARE, careProgress, careRange, type CareModule } from '@progressstack/shared';
import { Screen } from '@/ui/Screen';
import { Button, Card, Row, Segmented, Stack, Text } from '@/ui/primitives';
import { DateField, TextField } from '@/ui/fields';
import { ErrorState, LoadingState } from '@/ui/states';
import { useCareEntries, useCareMutation, useCareReminders, useCareSummary } from '../api';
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
import { careToday } from './careHelpers';

const MODULE: CareModule = 'food';
const COLOR = CARE.food.color;

export function FoodModule() {
  const router = useRouter();
  const { view: initialView } = useLocalSearchParams<{ view?: string }>();
  const [period, setPeriod] = useState('1');
  const [date, setDate] = useState(careToday());
  const [view, setView] = useState<'today' | 'history' | 'goals' | 'reminders'>(
    initialView === 'reminders' ? 'reminders' : initialView === 'history' ? 'history' : 'today',
  );
  const [search, setSearch] = useState('');
  const [goalValue, setGoalValue] = useState('');
  const [goalError, setGoalError] = useState('');
  const [page, setPage] = useState(1);

  const range = careRange(date, view === 'history' && period === '1' ? 30 : Number(period));
  const summary = useCareSummary(range.from, range.to);
  const meals = useCareEntries({ module: MODULE, kind: 'log', ...range, q: search, page, limit: 25 });
  const library = useCareEntries({ module: MODULE, kind: 'item', limit: 50 });
  const reminders = useCareReminders(MODULE);
  const mutation = useCareMutation();

  const addMeal = () => router.push('/self-care/edit?module=food' as Href);
  const addFood = () => router.push('/self-care/edit?module=food&kind=item' as Href);
  const open = (id: string) => router.push(`/self-care/detail?id=${id}` as Href);

  return (
    <Screen
      testID="self-care-food"
      onRefresh={async () => {
        await Promise.all([summary.refetch(), meals.refetch(), library.refetch(), reminders.refetch()]);
      }}
    >
      <RouterStack.Screen options={{ title: 'Food' }} />
      <CareHeroBanner module="food" title={CARE.food.title} subtitle={CARE.food.subtitle} />

      <CareSection title="Food search & scanning">
        <Text variant="small" tone="muted">
          Food database search and barcode scanning are unavailable. Enter nutrition from labels or other known sources.
        </Text>
      </CareSection>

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
            size={180}
            label={`${fmtAmount(careProgress(summary.data, MODULE).total)} kcal`}
            sublabel={careProgress(summary.data, MODULE).target ? `of ${fmtAmount(careProgress(summary.data, MODULE).target * summary.data.days)} kcal` : 'No calorie goal set'}
          />

          <Row style={{ gap: 8, flexWrap: 'wrap' }}>
            {Object.entries(summary.data.nutrition).map(([key, value]) => (
              <CareStatCard key={key} label={key} value={`${fmtAmount(value)} g`} color={COLOR} icon="nutrition-outline" />
            ))}
          </Row>

          <Row style={{ gap: 8, flexWrap: 'wrap' }}>
            <CareQuickAction title="Add meal" icon="restaurant-outline" color={COLOR} onPress={addMeal} />
            <CareQuickAction title="Save food" icon="bookmark-outline" color="#0BB884" onPress={addFood} />
            <CareQuickAction title="History" icon="time-outline" color="#8B5CF6" onPress={() => setView('history')} />
          </Row>

          <Segmented
            value={view}
            options={[
              { value: 'today', label: 'Meals' },
              { value: 'history', label: 'History' },
              { value: 'goals', label: 'Goals' },
              { value: 'reminders', label: 'Remind' },
            ]}
            onChange={(v) => {
              setView(v as typeof view);
              setPage(1);
            }}
          />

          {view === 'today' || view === 'history' ? (
            <Stack>
              <TextField
                label="Search meals"
                value={search}
                onChangeText={(s) => {
                  setSearch(s);
                  setPage(1);
                }}
                placeholder="Search meals…"
              />
              <CareSection title={view === 'today' ? "Today's meals" : 'Meal history'} action={<Button small title="Add" variant="ghost" onPress={addMeal} />}>
                {meals.isPending ? (
                  <LoadingState />
                ) : meals.isError ? (
                  <ErrorState error={meals.error} onRetry={() => meals.refetch()} />
                ) : view === 'today' ? (
                  <CareTimeline
                    color={COLOR}
                    busy={mutation.isPending}
                    onOpen={open}
                    onToggle={(id, done) =>
                      mutation.mutate({ action: 'save', id, data: { status: done ? 'planned' : 'completed' } })
                    }
                    rows={(meals.data?.items ?? []).map((e) => ({
                      id: e.id,
                      time: e.time,
                      title: e.title,
                      meta: `${e.details.mealType ? `${e.details.mealType} · ` : ''}${fmtAmount(e.amount)} kcal · ${e.status}`,
                      done: e.status === 'completed',
                    }))}
                  />
                ) : (
                  <CareHistoryList
                    onOpen={open}
                    rows={(meals.data?.items ?? []).map((e) => ({
                      id: e.id,
                      title: e.title,
                      meta: `${e.date} · ${e.time} · ${fmtAmount(e.amount)} kcal${e.details.mealType ? ` · ${e.details.mealType}` : ''}`,
                      badge: e.status,
                    }))}
                  />
                )}
              </CareSection>

              {(meals.data?.items ?? []).slice(0, 6).map((meal) => (
                <Card key={`card-${meal.id}`} onPress={() => open(meal.id)} accessibilityLabel={meal.title}>
                  <Stack>
                    <Row>
                      <View style={{ flex: 1 }}>
                        <Text weight="700">{meal.title}</Text>
                        <Text variant="caption" tone="muted">
                          {meal.date} · {meal.time}
                          {meal.details.mealType ? ` · ${meal.details.mealType}` : ''}
                        </Text>
                      </View>
                      <Text weight="700" style={{ color: COLOR }}>
                        {fmtAmount(meal.amount)} kcal
                      </Text>
                    </Row>
                    {meal.details.protein != null || meal.details.carbs != null || meal.details.fat != null ? (
                      <Text variant="caption" tone="muted">
                        P {fmtAmount(Number(meal.details.protein ?? 0))} · C {fmtAmount(Number(meal.details.carbs ?? 0))} · F{' '}
                        {fmtAmount(Number(meal.details.fat ?? 0))} g
                      </Text>
                    ) : null}
                  </Stack>
                </Card>
              ))}

              {library.data?.items.length ? (
                <CareSection title="Saved foods" action={<Button small title="Add" variant="ghost" onPress={addFood} />}>
                  {library.data.items.slice(0, 5).map((item) => (
                    <Card key={item.id} onPress={() => open(item.id)}>
                      <Row>
                        <View style={{ flex: 1 }}>
                          <Text weight="600">{item.title}</Text>
                          <Text variant="caption" tone="muted">
                            {fmtAmount(item.amount)} kcal
                          </Text>
                        </View>
                        <Button
                          small
                          title="Log"
                          onPress={() => router.push(`/self-care/edit?module=food&parentId=${item.id}` as Href)}
                        />
                      </Row>
                    </Card>
                  ))}
                </CareSection>
              ) : null}

              <CareChart
                title="Calories by day"
                format={(v) => `${Math.round(v)} kcal`}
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
            </Stack>
          ) : null}

          {view === 'goals' ? (
            <CareFormSection title="Daily calorie goal">
              <TextField
                label={`Target (${CARE.food.unit})`}
                keyboardType="decimal-pad"
                value={goalValue || String(careProgress(summary.data, MODULE).target)}
                onChangeText={setGoalValue}
              />
              {goalError ? <Text tone="danger">{goalError}</Text> : null}
              <Text variant="caption" tone="muted">
                Macro totals above reflect values you entered on meals — nothing is inferred.
              </Text>
              <Button
                title="Save goal"
                loading={mutation.isPending}
                onPress={async () => {
                  const target = Number(goalValue || careProgress(summary.data, MODULE).target);
                  if (!Number.isFinite(target) || target <= 0) {
                    setGoalError('Enter a positive calorie target.');
                    return;
                  }
                  setGoalError('');
                  try {
                    await mutation.mutateAsync({ action: 'goal', module: MODULE, target });
                  } catch {
                    /* shown below */
                  }
                }}
              />
            </CareFormSection>
          ) : null}

          {view === 'reminders' ? (
            <Stack>
              <Button title="Add reminder" icon="notifications-outline" onPress={() => router.push('/self-care/reminder?module=food' as Href)} />
              {reminders.isPending ? (
                <LoadingState />
              ) : reminders.isError ? (
                <ErrorState error={reminders.error} />
              ) : !reminders.data.items.length ? (
                <CareEmptyState title="No meal reminders" body="Add a reminder for meal times." actionLabel="Add reminder" onAction={() => router.push('/self-care/reminder?module=food' as Href)} />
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
                    onEdit={() => router.push(`/self-care/reminder?module=food&id=${r.id}` as Href)}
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
