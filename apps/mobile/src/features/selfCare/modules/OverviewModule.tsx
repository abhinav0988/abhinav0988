import { useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import { Stack as RouterStack, useRouter, type Href } from 'expo-router';
import { CARE, CARE_DESIGN, CARE_OVERVIEW_MODULES, CARE_QUICK_LOG_MODULES, careOverviewStatuses, careOverviewValue, careOverviewWeek, careRange, careStreak, type CareModule } from '@progressstack/shared';
import { useSession } from '@/core/auth/session';
import { todayIn } from '@/core/format';
import { useTheme } from '@/theme/ThemeProvider';
import { Screen } from '@/ui/Screen';
import { Badge, Button, Card, Icon, Row, Segmented, Stack, Text } from '@/ui/primitives';
import { BarChart, Ring } from '@/ui/charts';
import { DateField } from '@/ui/fields';
import { ErrorState, LoadingState } from '@/ui/states';
import { useCareEntries, useCareInsights, useCareMutation, useCareSummary } from '../api';
import { CareHeroBanner, CareSection, moduleIcon } from '../ui/CarePrimitives';

const fmt = (v: number) => Number(v.toFixed(1)).toLocaleString();
const logLabels: Record<string, string> = { food: 'Meal', fitness: 'Workout' };
export function OverviewModule() {
  const router = useRouter();
  const { colors, fontScale: preferenceFontScale } = useTheme();
  const largeText = useWindowDimensions().fontScale * preferenceFontScale > 1.25;
  const [date, setDate] = useState(() => todayIn(useSession.getState().preferences?.timezone));
  const [period, setPeriod] = useState('1');
  const [filter, setFilter] = useState('all');
  const range = careRange(date, 30);
  const selected = careRange(date, Number(period));
  const summary = useCareSummary(selected.from, date), recent = useCareSummary(range.from, range.to);
  const insights = useCareInsights(selected.from, date);
  const entries = useCareEntries({ kind: 'log', from: selected.from, to: date, limit: 500 });
  const mutation = useCareMutation();
  const open = (module: CareModule) => router.push(`/self-care/${module}` as Href);
  const log = (module: CareModule = 'water') => router.push(module === 'study' ? { pathname: '/r/[resource]/edit', params: { resource: 'daily-logs' } } : { pathname: '/self-care/edit', params: { module, kind: 'log' } } as Href);
  const progress = (module: CareModule) => {
    const p = careOverviewValue(summary.data!, module);
    return <Stack gap={6}><Text weight="700">{fmt(p.value)} / {p.goal ? fmt(p.goal) : '—'} {p.unit}</Text><Row><View style={{ flex: 1, height: CARE_DESIGN.progressHeight, borderRadius: 8, backgroundColor: colors.border, overflow: 'hidden' }}><View style={{ width: `${p.percent}%`, height: '100%', backgroundColor: CARE[module].color, borderRadius: 8 }} /></View><Text variant="caption" tone="muted">{p.target ? `${p.percent}%` : 'No goal'}</Text></Row></Stack>;
  };
  const rows = (entries.data?.items ?? []).slice().sort((a, b) => a.time.localeCompare(b.time));
  const statuses = summary.data && insights.data ? careOverviewStatuses(summary.data, insights.data) : null;
  return <Screen testID="self-care-screen" onRefresh={async () => { await Promise.all([summary.refetch(), recent.refetch(), insights.refetch(), entries.refetch()]); }}>
    <RouterStack.Screen options={{ title: 'Self-Care' }} />
    <CareHeroBanner module="overview" title="Take Care of Yourself!" subtitle="Small steps every day. Build healthier habits and brighter days." />
    <Segmented value={period} onChange={setPeriod} options={[{ value: '1', label: 'Today' }, { value: '7', label: 'Week' }, { value: '30', label: 'Month' }, { value: '365', label: 'Year' }]} />
    <DateField label="Through date" value={date} onChange={v => setDate(v || todayIn(useSession.getState().preferences?.timezone))} />
    {summary.isPending ? <LoadingState /> : summary.isError ? <ErrorState error={summary.error} onRetry={() => summary.refetch()} /> : summary.data ? <>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{CARE_OVERVIEW_MODULES.map(m => <Card key={m} onPress={() => open(m)} accessibilityLabel={`Open ${CARE[m].label}`} style={{ width: '48%', flexGrow: 1, padding: 12, gap: 10, borderRadius: CARE_DESIGN.radius }}><Row><View style={{ padding: 8, borderRadius: 10, backgroundColor: `${CARE[m].color}18` }}><Icon name={moduleIcon(m)} color={CARE[m].color} size={20} /></View><Text variant="caption" style={{ flex: 1 }}>{CARE[m].label}</Text></Row>{progress(m)}</Card>)}</View>
      <CareSection title="Quick Log"><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{CARE_QUICK_LOG_MODULES.map(m => <Pressable key={m} accessibilityRole="button" accessibilityLabel={`Log ${logLabels[m] ?? CARE[m].label}`} onPress={() => log(m)} style={{ width: '48%', flexGrow: 1, minHeight: 84, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: `${CARE[m].color}33`, backgroundColor: `${CARE[m].color}12`, alignItems: 'center', justifyContent: 'center', gap: 8 }}><Icon name={moduleIcon(m)} color={CARE[m].color} size={24} /><Text variant="small" weight="600">Log {logLabels[m] ?? CARE[m].label}</Text></Pressable>)}</View></CareSection>
      <CareSection title="Today's Plan" action={<Button small title="Add Activity" onPress={() => log()} />}>
        <Segmented value={filter} onChange={setFilter} options={[{ value: 'all', label: 'All' }, { value: 'planned', label: 'Pending' }, { value: 'completed', label: 'Done' }, { value: 'skipped', label: 'Skipped' }]} />
        {entries.isPending ? <LoadingState /> : entries.isError ? <ErrorState error={entries.error} onRetry={() => entries.refetch()} /> : <Stack gap={0}>{rows.filter(r => filter === 'all' || r.status === filter).map(row => <View key={row.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: largeText ? 'wrap' : 'nowrap', minHeight: 64, borderBottomWidth: 1, borderBottomColor: colors.border }}><Text variant="caption" tone="muted" numberOfLines={1} adjustsFontSizeToFit style={{ width: largeText ? 64 : 44 }}>{row.time}</Text><View style={{ alignSelf: 'stretch', justifyContent: 'center', width: 12 }}><View style={{ position: 'absolute', top: 0, bottom: 0, left: 5, width: 2, backgroundColor: colors.border }} /><View style={{ width: 12, height: 12, borderRadius: 6, borderWidth: 2, borderColor: CARE[row.module].color, backgroundColor: row.status === 'completed' ? CARE[row.module].color : colors.card }} /></View><Pressable accessibilityRole="button" accessibilityLabel={`Open ${row.title}`} onPress={() => router.push({ pathname: '/self-care/detail', params: { id: row.id } } as Href)} style={{ flex: 1, paddingVertical: 10, gap: 4 }}><Text variant="small" weight="600">{row.title}</Text>{largeText ? <View style={{ alignSelf: 'flex-start', padding: 6, borderRadius: 8, backgroundColor: `${CARE[row.module].color}18` }}><Text variant="caption" style={{ color: CARE[row.module].color }}>{CARE[row.module].label}</Text></View> : <Badge label={CARE[row.module].label} />}</Pressable><View style={{ flexDirection: 'row', gap: 8, ...(largeText ? { width: '100%' as const, justifyContent: 'flex-end' as const, paddingBottom: 8 } : {}) }}><Button small variant="ghost" title={row.details.sessionState || row.details.workoutState ? 'Open' : row.status === 'completed' ? 'Undo' : 'Done'} disabled={mutation.isPending} onPress={() => row.details.sessionState || row.details.workoutState ? router.push({ pathname: '/self-care/detail', params: { id: row.id } } as Href) : mutation.mutate({ action: 'save', id: row.id, data: { status: row.status === 'completed' ? 'planned' : 'completed' } })} /><Button small variant="ghost" title="Edit" accessibilityLabel={`Edit ${row.title}`} onPress={() => router.push({ pathname: '/self-care/edit', params: { id: row.id, module: row.module } } as Href)} /></View></View>)}{!rows.filter(r => filter === 'all' || r.status === filter).length && <Text tone="muted">No activities in this view. Add your next small step.</Text>}{entries.data && entries.data.total > rows.length && <Text tone="muted">Showing {rows.length} of {entries.data.total} activities. Open a tracker for its full history.</Text>}</Stack>}
      </CareSection>
      <CareSection title="Today's Summary">{insights.isPending ? <LoadingState /> : insights.isError ? <ErrorState error={insights.error} onRetry={() => insights.refetch()} /> : statuses && <><Row wrap><Ring percent={statuses.percent} size={116} stroke={10} color={CARE_DESIGN.success} label={`${statuses.percent}%`} sublabel={`${statuses.completed} of ${statuses.total}`} /><Stack style={{ flex: 1 }}>{(['completed', 'pending', 'skipped', 'missed'] as const).map(s => <Row key={s}><View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: s === 'completed' ? CARE_DESIGN.success : CARE_DESIGN[s] }} /><Text variant="small" style={{ flex: 1, textTransform: 'capitalize' }}>{s}</Text><Text weight="700">{statuses[s]}</Text></Row>)}</Stack></Row><Text variant="caption" tone="muted">Missed means overdue planned activities. Cancelled ({statuses.cancelled}) excluded.</Text></>}</CareSection>
      <CareSection title="Activity Streaks">{recent.isPending ? <LoadingState /> : recent.isError ? <ErrorState error={recent.error} onRetry={() => recent.refetch()} /> : recent.data && CARE_OVERVIEW_MODULES.map(m => <Row key={m} wrap={largeText}><Icon name={moduleIcon(m)} size={18} color={CARE[m].color} /><Text variant="caption" style={{ flex: 1 }}>{CARE[m].label}</Text><Text variant="caption">{careStreak(recent.data!, m).current} days</Text><Row gap={5} style={largeText ? { width: '100%', justifyContent: 'space-between', paddingBottom: 8 } : undefined}>{careOverviewWeek(recent.data!).map(day => { const done = recent.data!.daily.some(r => r.module === m && r.date === day.date && r.completed > 0); return <View key={day.date} accessible accessibilityLabel={`${day.date}: ${done ? 'completed' : 'no completion'}`} style={{ alignItems: 'center', gap: 5 }}><Text variant="caption" tone="muted" style={{ fontSize: 9 }}>{day.label}</Text><View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: done ? CARE_DESIGN.success : colors.border }} /></View>; })}</Row></Row>)}<Text variant="caption" tone="muted">Last seven days; dots show recorded completions.</Text></CareSection>
      {(['water', 'food', 'fitness', 'study'] as const).map(m => <CareSection key={m} title={m === 'water' ? 'Water Intake' : m === 'study' ? 'Study & Reading' : CARE[m].title} action={<Button small title="View All" variant="ghost" onPress={() => open(m)} />}>
        {progress(m)}
        {m === 'water' && recent.data && <BarChart title="Water intake, last seven days (L)" height={95} data={careOverviewWeek(recent.data).map(day => ({ label: day.date.slice(5), value: (recent.data!.daily.find(r => r.module === 'water' && r.date === day.date)?.total ?? 0) / 1000, color: CARE.water.color }))} />}
        {m === 'food' && <Text variant="small" tone="muted">{rows.filter(r => r.module === 'food' && r.status === 'completed').length} meal logs · {fmt(summary.data.nutrition.protein)} g protein</Text>}
        {m === 'fitness' && <Text variant="small" tone="muted">{rows.filter(r => r.module === 'fitness' && r.status === 'completed').length} workout logs</Text>}
        {m === 'study' && <><Text variant="caption" tone="muted">Reading Time</Text>{progress('reading')}</>}
        <Button title={`Log ${logLabels[m] ?? CARE[m].label}`} variant="secondary" onPress={() => log(m)} />{m === 'study' && <Button title="Log Reading" variant="ghost" onPress={() => log('reading')} />}
      </CareSection>)}
      <Button title="Reports & Analytics" icon="stats-chart-outline" variant="secondary" onPress={() => router.push('/self-care/reports' as Href)} />
    </> : null}
    {mutation.isError && <ErrorState compact error={mutation.error} />}
  </Screen>;
}
