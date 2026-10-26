import {ReportsHome} from './reports/ReportScreens';
import {HabitsHome} from './habits/HabitScreens';
import { AppointmentsHome } from './appointments/AppointmentScreens';
import { HealthDashboard, HealthVitals, HealthRecord } from './health/HealthScreens';
import { ReadingDashboard, ReadingBook, ReadingSession, ReadingEditor } from './reading/ReadingScreens';
import { SleepDashboard, SleepDetail } from './sleep/SleepScreens';
import { SkincareDashboard } from './skincare/SkincareScreens';
import { GymDashboard } from './fitness/GymScreens';
import { MedicineForm } from './medicine/MedicineForm';
import { MedicineDetail } from './medicine/MedicineScreens';
import { OverviewModule } from './modules/OverviewModule';
import { WorkflowDetail } from './WorkflowDetail';
import { requestCareNotificationPermission } from './notifications';
import { WorkflowFields } from './WorkflowFields';
import { WaterModule } from './modules/WaterModule';
import { MedicineModule } from './modules/MedicineModule';
import { FoodModule } from './modules/FoodModule';
import { PremiumModule } from './modules/PremiumModule';
import { CareHeroBanner } from './ui/CarePrimitives';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Redirect, Stack as RouterStack, useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { CARE, CARE_MODULES, CARE_STARTERS, careCsv, careEntrySchema, careFields, careProgress, careRange, careReminderSchema, validateCareDetails, type CareEntry, type CareInput, type CareModule, type CareReminder, type CareSummary } from '@progressstack/shared';
import { api } from '@/core/api/client';
import { useSession } from '@/core/auth/session';
import { pickFile, fileForm, openStoredFile, shareTextFile, MAX_UPLOAD_BYTES } from '@/core/files';
import { todayIn } from '@/core/format';
import { Screen } from '@/ui/Screen';
import { Badge, Button, Card, Icon, Row, Segmented, Stack, Text, type IconName } from '@/ui/primitives';
import { DateField, SelectField, SwitchField, TextField, TimeField } from '@/ui/fields';
import { BarChart, Ring } from '@/ui/charts';
import { EmptyState, ErrorState, LoadingState } from '@/ui/states';
import { confirm } from '@/ui/confirm';
import { useCareMutation, useCareSummary } from './api';

const ICONS: Record<CareModule, IconName> = { medicine: 'medical-outline', water: 'water-outline', food: 'restaurant-outline', fitness: 'barbell-outline', skincare: 'sparkles-outline', sleep: 'moon-outline', reading: 'book-outline', study: 'school-outline', health: 'heart-outline', appointments: 'calendar-outline', habits: 'leaf-outline' };
const careToday = () => todayIn(useSession.getState().preferences?.timezone);
const careTimezone = () => useSession.getState().preferences?.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
const careNow = () => new Intl.DateTimeFormat('en-GB', { timeZone: careTimezone(), hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date());
const fmt = (v: number) => Number(v.toFixed(1)).toLocaleString();
const options = (values: string[]) => values.map(value => ({ value, label: value[0].toUpperCase() + value.slice(1) }));
function base(module: CareModule, kind: 'log' | 'item' = 'log'): CareInput { return { module, kind, repeat: 'none', title: '', date: careToday(), time: careNow(), amount: module === 'water' ? 250 : 1, status: kind === 'item' ? 'active' : module === 'appointments' ? 'planned' : 'completed', parentId: null, notes: '', details: {}, fileKey: null, fileName: null }; }
function CareIcon({ module }: { module: CareModule }) { return <View style={{ backgroundColor: `${CARE[module].color}18`, padding: 10, borderRadius: 12 }}><Icon name={ICONS[module]} color={CARE[module].color} /></View>; }
function Trend({ summary, module }: { summary: CareSummary; module: CareModule }) {
  const data = Array.from({ length: summary.days }, (_, i) => { const date = new Date(`${summary.from}T12:00:00Z`); date.setUTCDate(date.getUTCDate() + i); const key = date.toISOString().slice(0, 10); return { label: summary.days <= 7 ? key.slice(5) : '', value: summary.daily.find(d => d.module === module && d.date === key)?.total ?? 0, color: CARE[module].color }; });
  return <BarChart title={`${CARE[module].label} trend`} data={data} />;
}
export function CareDashboard() {
  const { module: rawModule } = useLocalSearchParams<{ module?: string; view?: string }>();
  const router = useRouter();
  const module = CARE_MODULES.includes(rawModule as CareModule) ? (rawModule as CareModule) : undefined;
  const reports = rawModule === 'reports';
  if (module === 'study') return <Redirect href="/(app)/(tabs)/study" />;
  if (rawModule && !module && !reports) {
    return (
      <Screen>
        <EmptyState title="Tracker not found" actionLabel="Self-Care" onAction={() => router.replace('/self-care' as Href)} />
      </Screen>
    );
  }
  if (module === 'water') return <WaterModule />;
  if (module === 'medicine') return <MedicineModule />;
  if (module === 'food') return <FoodModule />;
  if (module === 'fitness') return <GymDashboard />;
  if (module === 'skincare') return <SkincareDashboard />;
  if (module === 'reading') return <ReadingDashboard />;
  if (module === 'sleep') return <SleepDashboard />;
  if (module === 'appointments') return <AppointmentsHome />;
  if (module === 'habits') return <HabitsHome />;
  if (module === 'health') return <HealthDashboard />;
  if (module) return <PremiumModule module={module} />;
  return reports ? <ReportsHome /> : <OverviewModule />;
}

export function CareOverview({ reports }: { reports: boolean }) {
  const router = useRouter();
  const [reportCategory, setReportCategory] = useState<CareModule | 'all'>('all');
  const [customFrom, setCustomFrom] = useState('');
  const [exportError, setExportError] = useState('');
  const [period, setPeriod] = useState(reports ? '30' : '1');
  const [date, setDate] = useState(careToday());
  const range = customFrom ? { from: customFrom, to: date } : careRange(date, Number(period));
  const summary = useCareSummary(range.from, range.to);
  const mutation = useCareMutation();
  return (
    <Screen onRefresh={async () => { await summary.refetch(); }} testID="self-care-screen">
      <RouterStack.Screen options={{ title: reports ? 'Self-Care Reports' : 'Self-Care' }} />
      <CareHeroBanner
        module={reports ? 'reports' : 'overview'}
        title={reports ? 'Reports & Analytics' : 'Take care of yourself'}
        subtitle={reports ? 'Category trends from your recorded activity.' : 'Small steps every day. Track your health, habits and learning.'}
      />
      <Segmented
        value={period}
        options={[
          { value: '1', label: 'Today' },
          { value: '7', label: 'Week' },
          { value: '30', label: 'Month' },
          { value: '365', label: 'Year' },
        ]}
        onChange={(v) => {
          setPeriod(v);
          setCustomFrom('');
        }}
      />
      <DateField
        label="Through date"
        value={date}
        onChange={(v) => {
          setDate(v);
          setCustomFrom('');
        }}
      />
      {reports ? (
        <DateField label="From date (custom range, up to 366 days)" value={customFrom || range.from} onChange={(v) => { setCustomFrom(v); }} />
      ) : null}
      {summary.isPending ? (
        <LoadingState />
      ) : summary.isError ? (
        <ErrorState error={summary.error} onRetry={() => summary.refetch()} />
      ) : summary.data ? (
        <>
          {reports ? (
            <Button
              title="Export Report"
              icon="share-outline"
              onPress={async () => {
                try {
                  await shareTextFile(`self-care-${summary.data.from}-${summary.data.to}.csv`, careCsv(summary.data), 'text/csv');
                } catch (e) {
                  setExportError((e as Error).message);
                }
              }}
            />
          ) : null}
          {exportError ? <Text tone="danger">{exportError}</Text> : null}
          <ScrollView horizontal showsHorizontalScrollIndicator={false}><Row><Button small title="Overview" variant={reportCategory === 'all' ? 'primary' : 'ghost'} onPress={() => setReportCategory('all')} />{CARE_MODULES.map(m => <Button small key={m} title={CARE[m].label} variant={reportCategory === m ? 'primary' : 'ghost'} onPress={() => setReportCategory(m)} />)}</Row></ScrollView>
          <Stack>
            {CARE_MODULES.filter(m => reportCategory === 'all' || reportCategory === m).map((m) => {
              const p = careProgress(summary.data, m);
              return (
                <Card key={m} onPress={() => router.push(`/self-care/${m}` as Href)} accessibilityLabel={`Open ${CARE[m].label}`}>
                  <Row>
                    <CareIcon module={m} />
                    <View style={{ flex: 1 }}>
                      <Text weight="700">{CARE[m].label}</Text>
                      <Text variant="caption" tone="muted">
                        {fmt(p.total)} / {fmt(p.target * summary.data.days)} {CARE[m].unit}
                      </Text>
                    </View>
                    <Ring percent={p.percent} size={54} stroke={5} label={`${p.percent}%`} />
                  </Row>
                  {reports ? <Trend summary={summary.data} module={m} /> : null}
                </Card>
              );
            })}
            {!reports ? (
              <Button title="Reports & Analytics" icon="stats-chart-outline" variant="secondary" onPress={() => router.push('/self-care/reports' as Href)} />
            ) : null}
          </Stack>
        </>
      ) : null}
      {mutation.isError ? <ErrorState compact error={mutation.error} /> : null}
    </Screen>
  );
}

function EditForm({ initial, id }: { initial: CareInput; id?: string }) {
  const [form, setForm] = useState(initial); const [uploading, setUploading] = useState(false); const [error, setError] = useState(''); const mutation = useCareMutation(); const router = useRouter(); const def = CARE[form.module];
  const set = <K extends keyof CareInput>(key: K, value: CareInput[K]) => setForm(v => ({ ...v, [key]: value }));
  return <Screen><RouterStack.Screen options={{ title: `${id ? 'Edit' : 'Add'} ${form.kind === 'item' ? def.item : def.label}` }} /><Card><Stack>
    {CARE_STARTERS[form.module] && <SelectField label={form.module === 'food' ? 'Starter foods (per 100 g; estimated)' : 'Exercise library'} value="" options={options(CARE_STARTERS[form.module]!.map(s => s.title))} onChange={title => { const starter = CARE_STARTERS[form.module]?.find(s => s.title === title); if (starter) setForm({ ...form, title: starter.title, amount: starter.amount, notes: starter.notes, details: starter.details }); }} />}
    {form.module === 'food' && <Text variant="caption" tone="muted">Enter nutrition from your food label or other known source for the whole meal. Food database search and scanning are unavailable.</Text>}
    <TextField label="Name" required value={form.title} onChangeText={v => set('title', v)} maxLength={160} />
    <DateField label="Date" required value={form.date} onChange={v => set('date', v)} /><TimeField label="Time" value={form.time} onChange={v => set('time', v)} />
    <TextField testID="care-amount" label={def.amount} keyboardType="decimal-pad" value={String(form.amount)} onChangeText={v => set('amount', Number(v))} />
    <SelectField label="Status" clearable={false} value={form.status} options={options(form.kind === 'item' ? ['active', 'paused', 'completed'] : ['planned', 'completed', 'skipped', 'cancelled'])} onChange={v => set('status', v as CareInput['status'])} />
    {form.kind === 'item' && <SelectField label="Repeat as a planned activity" clearable={false} value={form.repeat} options={options(['none', 'daily', 'weekly'])} onChange={v => set('repeat', v as CareInput['repeat'])} />}
    {careFields(form.module, form.kind).map(f => { const value = String(form.details[f.key] ?? ''); const change = (v: string) => { const details = { ...form.details }; if (v === '') delete details[f.key]; else details[f.key] = f.type === 'number' ? Number(v) : v; set('details', details); }; return f.type === 'select' ? <SelectField key={f.key} label={f.label} value={value} options={options(f.options ?? [])} onChange={change} /> : f.type === 'time' ? <TimeField key={f.key} label={f.label} value={value} onChange={change} /> : <TextField key={f.key} label={f.label} value={value} keyboardType={f.type === 'number' ? 'decimal-pad' : 'default'} onChangeText={change} />; })}
    <WorkflowFields form={form} onChange={details => set('details', details)} />
    <TextField label="Notes" multiline value={form.notes} onChangeText={v => set('notes', v)} maxLength={10000} />
    <Button title={uploading ? 'Uploading…' : 'Attach photo or PDF'} variant="secondary" disabled={uploading} onPress={async () => { setError(''); try { const file = await pickFile(['application/pdf', 'image/png', 'image/jpeg', 'image/webp']); if (!file) return; if (file.size != null && file.size > MAX_UPLOAD_BYTES) throw new Error('Choose a file smaller than 10 MB.'); setUploading(true); const result = await api.upload<{ key: string; fileName: string }>('/uploads', fileForm(file, { purpose: 'docs' })); setForm(f => ({ ...f, fileKey: result.key, fileName: result.fileName })); } catch (e) { setError((e as Error).message); } finally { setUploading(false); } }} />
    {form.fileKey && <><Text variant="caption">{form.fileName}</Text><Button title="Remove attachment" variant="ghost" onPress={() => setForm({ ...form, fileKey: null, fileName: null })} /></>}
    {error && <Text tone="danger" accessibilityRole="alert">{error}</Text>}{mutation.isError && <ErrorState compact error={mutation.error} />}
    <Button testID="care-save" title="Save" loading={mutation.isPending} disabled={uploading} onPress={async () => { const result = careEntrySchema.safeParse(form); if (!result.success) { setError(result.error.issues[0].message); return; } const invalid = validateCareDetails(result.data); if (invalid) { setError(invalid); return; } setError(''); try { await mutation.mutateAsync({ action: 'save', id, data: result.data }); if(router.canGoBack())router.back();else router.replace(`/self-care/${form.module}` as Href); } catch { /* Display mutation error. */ } }} />
  </Stack></Card></Screen>;
}
export function CareEdit() {
  const { module, id, kind, parentId, amount, followUpOf, recordType } = useLocalSearchParams<{ module?: string; id?: string; kind?: string; parentId?: string; amount?: string; followUpOf?: string; recordType?: string }>();
  const existing = useQuery({ queryKey: ['self-care', 'entry', id ?? parentId], queryFn: () => api.get<CareEntry>(`/self-care/entries/${id ?? parentId}`), enabled: Boolean(id || parentId) });
  if ((id || parentId) && existing.isPending) return <LoadingState />;
  if (existing.isError) return <ErrorState error={existing.error} onRetry={() => existing.refetch()} />;
  const m = existing.data?.module ?? (CARE_MODULES.includes(module as CareModule) ? module as CareModule : undefined);
  if (m === 'study') return <Redirect href={kind === 'item' ? '/(app)/(tabs)/study' : '/r/daily-logs'} />;
  if (!m) return <EmptyState title="Choose a valid tracker" />;
  let initial = base(m, kind === 'item' ? 'item' : 'log');
  if (id && existing.data) initial = careEntrySchema.parse(Object.fromEntries(Object.keys(careEntrySchema.shape).map(key => [key, existing.data![key as keyof CareEntry]])));
  else if (existing.data && parentId) initial = { ...initial, title: existing.data.title, amount: existing.data.amount, parentId, details: Object.fromEntries(Object.entries(existing.data.details).filter(([key]) => careFields(m, 'log').some(f => f.key === key))) };
  else if (amount && Number.isFinite(Number(amount))) initial.amount = Number(amount);
  if (followUpOf && initial.module === 'appointments' && !id) initial.details = { ...initial.details, followUpOf };
  if (m === 'health' && initial.kind === 'log') return <HealthVitals/>;
  if (m === 'health' && recordType && !id) initial.details = { ...initial.details, recordType };
  if (m === 'medicine' && initial.kind === 'item') return <MedicineForm key={id ?? m} initial={initial} id={id} version={id ? existing.data?.updatedAt : undefined}/>;
  if (m === 'medicine') return <Redirect href={{pathname:'/self-care/medicine-log',params:id?{id}:parentId?{parentId}:{}}}/>;
  if (m === 'fitness') return <Redirect href={{pathname:'/self-care/gym-edit',params:{...(id?{id}:{}),mode:initial.kind==='log'?'workout':String(initial.details.fitnessKind)==='Goal'?'goal':String(initial.details.fitnessKind)==='Measurement'?'measurement':'custom',...(parentId&&existing.data?{exercise:existing.data.title,parentId}:{})}}}/>;
  return <EditForm key={id ?? parentId ?? m} initial={initial} id={id} />;
}
export function CareDetail() {
  const [fileError, setFileError] = useState('');
  const { id } = useLocalSearchParams<{ id: string }>(); const router = useRouter(); const mutation = useCareMutation();
  const query = useQuery({ queryKey: ['self-care', 'entry', id], queryFn: () => api.get<CareEntry>(`/self-care/entries/${id}`), enabled: Boolean(id) });
  if (query.isPending) return <LoadingState />; if (query.isError) return <ErrorState error={query.error} onRetry={() => query.refetch()} />;
  const entry = query.data;
  if (entry.module === 'health') return <HealthRecord/>;
  if (entry.module === 'sleep' && entry.kind === 'log' && entry.details.sleepKind !== 'Plan') return <SleepDetail/>;
  if (entry.module === 'medicine' && entry.kind === 'item') return <MedicineDetail entry={entry}/>;
  if (entry.module === 'fitness') return <Redirect href={entry.kind==='log'?`/self-care/gym-workout?id=${encodeURIComponent(entry.id)}` as Href:entry.details.fitnessKind==='Goal'||entry.details.fitnessKind==='Measurement'?`/self-care/gym-edit?id=${encodeURIComponent(entry.id)}&mode=${entry.details.fitnessKind==='Goal'?'goal':'measurement'}` as Href:`/self-care/gym-exercise?exercise=${encodeURIComponent(entry.id)}` as Href}/>;
  if(entry.module==='reading'&&entry.details.readingKind!=='Goals')return entry.kind==='item'?<ReadingBook/>:entry.details.readingKind==='Annotation'?<ReadingEditor/>:<ReadingSession/>;
  return <Screen><RouterStack.Screen options={{ title: entry.title }} /><Card><Stack><Row><CareIcon module={entry.module} /><Text variant="heading" style={{ flex: 1 }}>{entry.title}</Text><Badge label={entry.status} /></Row><Text tone="muted">{entry.date} · {entry.time}</Text><Text variant="display">{fmt(entry.amount)} {CARE[entry.module].unit}</Text>{careFields(entry.module, entry.kind).filter(f => entry.details[f.key] !== undefined).map(f => <View key={f.key}><Text variant="caption" tone="muted">{f.label}</Text><Text>{entry.details[f.key]}</Text></View>)}{entry.usage && <Text>{entry.usage.logs} logged sessions · {fmt(entry.usage.amount)} {CARE[entry.module].unit}</Text>}{entry.usage?.remaining != null && <Text>Remaining stock: {entry.usage.remaining}{entry.usage.remaining <= Number(entry.details.refillAt ?? 5) ? ' · Low stock' : ''}</Text>}{entry.module === 'reading' && entry.usage && <Text>Pages in logged sessions: {entry.usage.pages}</Text>}{entry.fileKey && <Button title={`Open ${entry.fileName ?? 'attachment'}`} variant="secondary" onPress={async () => { try { await openStoredFile(entry.fileKey!); } catch (e) { setFileError((e as Error).message); } }} />}{fileError && <Text tone="danger">{fileError}</Text>}<WorkflowDetail entry={entry} /><Text>{entry.notes || 'No notes added.'}</Text>{entry.module === 'appointments' && entry.kind === 'log' && <Button title="Schedule follow-up" variant="secondary" onPress={() => router.push(`/self-care/edit?module=appointments&followUpOf=${encodeURIComponent(entry.id)}` as Href)} />}<Button title="Edit" icon="create-outline" onPress={() => router.push(`/self-care/edit?id=${entry.id}` as Href)} />{entry.kind === 'item' && <Button title="Log activity" variant="secondary" onPress={() => router.push(`/self-care/edit?parentId=${entry.id}` as Href)} />}<Button title={entry.id.startsWith('routine:') ? 'Cancel occurrence' : 'Delete'} variant="danger" loading={mutation.isPending} onPress={async () => { if (await confirm(entry.id.startsWith('routine:') ? 'Cancel occurrence?' : 'Delete record?', entry.title)) { try { await mutation.mutateAsync({ action: 'delete', id: entry.id }); router.back(); } catch { /* Display mutation error. */ } } }} />{mutation.isError && <ErrorState compact error={mutation.error} />}</Stack></Card></Screen>;
}
function ReminderForm({ module, existing }: { module: CareModule; existing?: CareReminder }) {
  const router = useRouter(); const mutation = useCareMutation(); const [error, setError] = useState('');
  const [notificationMessage, setNotificationMessage] = useState('');
  const [form, setForm] = useState({ module, weekdays: existing?.weekdays ?? '', title: existing?.title ?? '', date: existing?.date ?? careToday(), time: existing?.time ?? '09:00', repeat: existing?.repeat ?? 'daily', enabled: existing?.enabled ?? true, timezone: existing?.timezone ?? careTimezone() });
  return <Screen><RouterStack.Screen options={{ title: 'Self-Care Reminder' }} /><Card><Stack><Button title="Enable Android notifications" variant="secondary" onPress={async () => { try { const granted = await requestCareNotificationPermission(); setNotificationMessage(granted ? 'Android reminders enabled. Open the app at least weekly to refresh the next 7 days. Delivery timing depends on Android battery and alarm restrictions.' : 'Notification permission denied. Enable it in Android app settings to receive device reminders.'); } catch (e) { setNotificationMessage((e as Error).message); } }} />{notificationMessage && <Text>{notificationMessage}</Text>}<Text variant="caption" tone="muted">In-app inbox and Android reminders use account quiet hours. Device reminders refresh for the next 7 days when the app opens.</Text><TextField label="Reminder name" required value={form.title} onChangeText={title => setForm({ ...form, title })} /><DateField label="Start date" value={form.date} onChange={date => setForm({ ...form, date })} /><TimeField label="Time" value={form.time} onChange={time => setForm({ ...form, time })} /><SelectField label="Repeat" clearable={false} value={form.repeat} options={options(['once', 'daily', 'weekly'])} onChange={repeat => setForm({ ...form, repeat: repeat as typeof form.repeat })} /><TextField label="Selected weekdays (0 Sunday … 6 Saturday, comma separated; blank uses repeat)" value={form.weekdays} onChangeText={weekdays => setForm({ ...form, weekdays })} /><TextField label="Timezone" value={form.timezone} onChangeText={timezone => setForm({ ...form, timezone })} /><SwitchField label="Enabled" value={form.enabled} onChange={enabled => setForm({ ...form, enabled })} />{error && <Text tone="danger">{error}</Text>}{mutation.isError && <ErrorState compact error={mutation.error} />}<Button title="Save Reminder" loading={mutation.isPending} onPress={async () => { const parsed = careReminderSchema.safeParse(form); if (!parsed.success) { setError(parsed.error.issues[0].message); return; } try { await mutation.mutateAsync({ action: 'reminder', id: existing?.id, data: parsed.data }); router.back(); } catch { /* Display mutation error. */ } }} />{existing && <Button title="Delete Reminder" variant="danger" disabled={mutation.isPending} onPress={async () => { if (await confirm('Delete reminder?', existing.title)) { try { await mutation.mutateAsync({ action: 'deleteReminder', id: existing.id }); router.back(); } catch { /* Display mutation error. */ } } }} />}</Stack></Card></Screen>;
}
export function CareReminderScreen() {
  const { module, id } = useLocalSearchParams<{ module: string; id?: string }>();
  const query = useQuery({ queryKey: ['self-care', 'reminder', id], queryFn: () => api.get<CareReminder>(`/self-care/reminders/${id}`), enabled: Boolean(id) });
  if (id && query.isPending) return <LoadingState />; if (query.isError) return <ErrorState error={query.error} />;
  if (!CARE_MODULES.includes(module as CareModule)) return <EmptyState title="Unknown tracker" />;
  return <ReminderForm key={id ?? module} module={module as CareModule} existing={query.data} />;
}
