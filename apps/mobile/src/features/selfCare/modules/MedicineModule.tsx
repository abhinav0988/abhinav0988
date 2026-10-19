import { useState } from 'react';
import { View } from 'react-native';
import { Stack as RouterStack, useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { CARE, careProgress, careRange, type CareModule } from '@progressstack/shared';
import { Screen } from '@/ui/Screen';
import { Badge, Button, Row, Segmented, Stack, Text } from '@/ui/primitives';
import { DateField, TextField } from '@/ui/fields';
import { Card } from '@/ui/primitives';
import { ErrorState, LoadingState } from '@/ui/states';
import { useCareEntries, useCareMutation, useCareReminders, useCareSummary } from '../api';
import {
  CareChart,
  CareEmptyState,
  CareHeroBanner,
  CareHistoryList,
  CareQuickAction,
  CareReminderRow,
  CareSection,
  CareStatCard,
  CareTimeline,
  fmtAmount,
} from '../ui/CarePrimitives';
import { base, careToday } from './careHelpers';

const MODULE: CareModule = 'medicine';
const COLOR = CARE.medicine.color;

export function MedicineModule() {
  const router = useRouter();
  const { view: initialView } = useLocalSearchParams<{ view?: string }>();
  const [period, setPeriod] = useState('1');
  const [date, setDate] = useState(careToday());
  const [view, setView] = useState<'today' | 'schedule' | 'history' | 'inventory' | 'reminders'>(
    initialView === 'reminders'
      ? 'reminders'
      : initialView === 'history'
        ? 'history'
        : initialView === 'library'
          ? 'inventory'
          : 'today',
  );
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const range = careRange(date, view === 'history' && period === '1' ? 30 : Number(period));
  const summary = useCareSummary(range.from, range.to);
  const doses = useCareEntries({
    module: MODULE,
    kind: 'log',
    ...(view === 'schedule' ? { from: date, to: new Date(Date.parse(date) + 14 * 86400000).toISOString().slice(0, 10) } : range),
    q: search,
    page,
    limit: 25,
  });
  const inventory = useCareEntries({ module: MODULE, kind: 'item', q: search, limit: 100 }, view === 'inventory' || view === 'today');
  const reminders = useCareReminders(MODULE);
  const mutation = useCareMutation();

  const addDose = () => router.push('/self-care/edit?module=medicine' as Href);
  const addMed = () => router.push('/self-care/edit?module=medicine&kind=item' as Href);
  const open = (id: string) => router.push(`/self-care/detail?id=${id}` as Href);

  return (
    <Screen
      testID="self-care-medicine"
      onRefresh={async () => {
        await Promise.all([summary.refetch(), doses.refetch(), inventory.refetch(), reminders.refetch()]);
      }}
    >
      <RouterStack.Screen options={{ title: 'Medicine' }} />
      <CareHeroBanner module="medicine" title={CARE.medicine.title} subtitle={CARE.medicine.subtitle} />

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
          <Row style={{ gap: 8, flexWrap: 'wrap' }}>
            <CareStatCard
              label="Doses taken"
              value={String(careProgress(summary.data, MODULE).completed)}
              caption="completed this period"
              color={COLOR}
              icon="medical-outline"
            />
            <CareStatCard
              label="Pending"
              value={String(careProgress(summary.data, MODULE).planned)}
              caption="still planned"
              color="#F59E0B"
              icon="alarm-outline"
            />
            <CareStatCard
              label="Medicines"
              value={String(inventory.data?.total ?? '—')}
              caption="in inventory"
              color="#0BB884"
              icon="flask-outline"
              onPress={() => setView('inventory')}
            />
          </Row>

          <Row style={{ gap: 8, flexWrap: 'wrap' }}>
            <CareQuickAction title="Log dose" icon="add-circle-outline" color={COLOR} onPress={addDose} />
            <CareQuickAction title="Add medicine" icon="flask-outline" color="#0BB884" onPress={addMed} />
            <CareQuickAction title="Reminder" icon="notifications-outline" color="#ED497D" onPress={() => router.push('/self-care/reminder?module=medicine' as Href)} />
          </Row>

          <Segmented
            value={view}
            options={[
              { value: 'today', label: 'Today' },
              { value: 'schedule', label: 'Schedule' },
              { value: 'history', label: 'History' },
              { value: 'inventory', label: 'Stock' },
              { value: 'reminders', label: 'Remind' },
            ]}
            onChange={(v) => {
              setView(v as typeof view);
              setPage(1);
            }}
          />

          {view !== 'reminders' ? (
            <TextField
              label="Search"
              value={search}
              onChangeText={(s) => {
                setSearch(s);
                setPage(1);
              }}
              placeholder="Search doses or medicines…"
            />
          ) : null}

          {view === 'today' || view === 'schedule' ? (
            <CareSection title={view === 'today' ? "Today's dose schedule" : 'Upcoming schedule'} action={<Button small title="Log" variant="ghost" onPress={addDose} />}>
              {doses.isPending ? (
                <LoadingState />
              ) : doses.isError ? (
                <ErrorState error={doses.error} onRetry={() => doses.refetch()} />
              ) : (
                <CareTimeline
                  color={COLOR}
                  busy={mutation.isPending}
                  onOpen={open}
                  onToggle={(id, done) =>
                    mutation.mutate({ action: 'save', id, data: { status: done ? 'planned' : 'completed' } })
                  }
                  rows={(doses.data?.items ?? []).map((e) => ({
                    id: e.id,
                    time: e.time,
                    title: e.title,
                    meta: `${e.details.dosage ? `${e.details.dosage} · ` : ''}${fmtAmount(e.amount)} ${CARE.medicine.unit} · ${e.status}`,
                    done: e.status === 'completed',
                  }))}
                />
              )}
            </CareSection>
          ) : null}

          {view === 'history' ? (
            <Stack>
              {doses.isPending ? (
                <LoadingState />
              ) : doses.isError ? (
                <ErrorState error={doses.error} onRetry={() => doses.refetch()} />
              ) : (
                <CareHistoryList
                  onOpen={open}
                  rows={(doses.data?.items ?? []).map((e) => ({
                    id: e.id,
                    title: e.title,
                    meta: `${e.date} · ${e.time}${e.details.dosage ? ` · ${e.details.dosage}` : ''}`,
                    badge: e.status,
                  }))}
                />
              )}
              <CareChart
                title="Dose completions"
                data={Array.from({ length: Math.min(summary.data.days, 14) }, (_, i) => {
                  const d = new Date(`${summary.data.from}T12:00:00Z`);
                  d.setUTCDate(d.getUTCDate() + i);
                  const key = d.toISOString().slice(0, 10);
                  return {
                    label: key.slice(5),
                    value: summary.data.daily.find((row) => row.module === MODULE && row.date === key)?.completed ?? 0,
                    color: COLOR,
                  };
                })}
              />
            </Stack>
          ) : null}

          {view === 'inventory' ? (
            <Stack>
              <Button title="Add medicine" icon="add" onPress={addMed} />
              {inventory.isPending ? (
                <LoadingState />
              ) : inventory.isError ? (
                <ErrorState error={inventory.error} onRetry={() => inventory.refetch()} />
              ) : !inventory.data?.items.length ? (
                <CareEmptyState title="No medicines yet" body="Add a medicine to track stock and log doses against it." actionLabel="Add medicine" onAction={addMed} />
              ) : (
                inventory.data.items.map((item) => {
                  const low =
                    item.usage?.remaining != null && item.usage.remaining <= Number(item.details.refillAt ?? 5);
                  return (
                    <Card key={item.id} onPress={() => open(item.id)} accessibilityLabel={item.title}>
                      <Stack>
                        <Row>
                          <View style={{ flex: 1 }}>
                            <Text weight="700">{item.title}</Text>
                            <Text variant="caption" tone="muted">
                              {item.details.dosage ? String(item.details.dosage) : 'Dosage not set'}
                              {item.usage?.remaining != null ? ` · ${fmtAmount(item.usage.remaining)} remaining` : ''}
                            </Text>
                          </View>
                          {low ? <Badge label="Low stock" tone="warning" /> : <Badge label={item.status} tone={item.status === 'active' ? 'success' : 'neutral'} />}
                        </Row>
                        <Row>
                          <Button
                            small
                            title="Log dose"
                            style={{ flex: 1 }}
                            onPress={() => router.push(`/self-care/edit?module=medicine&parentId=${item.id}` as Href)}
                          />
                          <Button small title="Details" variant="ghost" style={{ flex: 1 }} onPress={() => open(item.id)} />
                        </Row>
                      </Stack>
                    </Card>
                  );
                })
              )}
            </Stack>
          ) : null}

          {view === 'reminders' ? (
            <Stack>
              <Button title="Add reminder" icon="notifications-outline" onPress={() => router.push('/self-care/reminder?module=medicine' as Href)} />
              {reminders.isPending ? (
                <LoadingState />
              ) : reminders.isError ? (
                <ErrorState error={reminders.error} />
              ) : !reminders.data.items.length ? (
                <CareEmptyState title="No medicine reminders" body="Schedule dose reminders for your in-app inbox." actionLabel="Add reminder" onAction={() => router.push('/self-care/reminder?module=medicine' as Href)} />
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
                    onEdit={() => router.push(`/self-care/reminder?module=medicine&id=${r.id}` as Href)}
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

/** Quick-log helper kept for tests / future deep links */
export function medicineBase() {
  return base('medicine');
}
