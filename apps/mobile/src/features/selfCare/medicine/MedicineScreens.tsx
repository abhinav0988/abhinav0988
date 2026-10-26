import { requestCareNotificationPermission } from '../notifications';
import { Button, Segmented, DoseOutcomeChoices } from './MedicineUI';
import Svg, { Path, Rect } from 'react-native-svg';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Stack as RouterStack, useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { medicineLowStock, medicineOutcome, MEDICINE_DESIGN, careRange, type CareEntry } from '@progressstack/shared';
import { api } from '@/core/api/client';
import { openStoredFile } from '@/core/files';
import { useSession } from '@/core/auth/session';
import { useSavePreferences } from '@/features/settings/api';
import { Screen } from '@/ui/Screen';
import { Badge, Card, Row, Stack, Text } from '@/ui/primitives';
import { DateField, SelectField, SwitchField, TextField, TimeField } from '@/ui/fields';
import { ErrorState, LoadingState } from '@/ui/states';
import { useTheme } from '@/theme/ThemeProvider';
import { useCareEntries, useCareMutation, useCareReminders } from '../api';
import { CareEmptyState, CareSection, CareHeroBanner } from '../ui/CarePrimitives';
import { InventoryAdjustment } from '../InventoryAdjustment';
import { WorkflowDetail } from '../WorkflowDetail';
import { base, careToday, careTimezone } from '../modules/careHelpers';
function CareIcon({ module: _module }: {
    module: string;
}) { return <View style={{ padding: 12, borderRadius: 12, backgroundColor: '#fff0e7' }}><Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="#f58b22" strokeWidth={1.8}><Rect x={3} y={7} width={18} height={10} rx={5} rotation={-45} origin="12,12"/><Path d="m8.5 8.5 7 7"/></Svg></View>; }
const path = (name: string, query = '') => `/self-care/${name}${query}` as Href;
export function medicineBase() { return base('medicine'); }
function DoseRows({ rows }: {
    rows: CareEntry[];
}) {
    const router = useRouter(), change = useCareMutation();
    return <Stack gap={0}>{rows.slice().sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)).map(row => <View key={row.id} style={{ paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#8792b622' }}><Row><Text variant="caption" style={{ width: 58 }}>{row.time}</Text><View style={{ width: 12, height: 12, borderRadius: 6, borderWidth: 2, borderColor: row.status === 'completed' ? MEDICINE_DESIGN.completed : MEDICINE_DESIGN.scheduled, backgroundColor: row.status === 'completed' ? MEDICINE_DESIGN.completed : 'transparent' }}/><Pressable accessibilityRole="button" accessibilityLabel={`${row.title} ${row.time} details`} style={{ flex: 1, minHeight: 44, justifyContent: 'center' }} onPress={() => router.push(path('medicine-log', `?id=${encodeURIComponent(row.id)}`))}><Text weight="700">{row.title}</Text><Text variant="caption" tone="muted">{String(row.details.dosage ?? `${row.amount} dose`)} · {medicineOutcome(row)}</Text></Pressable><Button small title={row.status === 'completed' ? 'Undo' : 'Take'} disabled={change.isPending} variant={row.status === 'completed' ? 'secondary' : 'primary'} onPress={() => change.mutate({ action: 'save', id: row.id, version: row.updatedAt, data: { status: row.status === 'completed' ? 'planned' : 'completed' } })}/></Row></View>)}{change.error && <ErrorState compact error={change.error}/>}</Stack>;
}
export function MedicineList() {
    const router = useRouter(), [status, setStatus] = useState('all');
    const list = useCareEntries({ module: 'medicine', kind: 'item', limit: 500, all: true });
    const rows = (list.data?.items ?? []).filter(row => status === 'all' || row.status === status);
    return <Screen testID="self-care-medicine" onRefresh={() => list.refetch()} overlay={<View style={{ position: 'absolute', right: 22, bottom: 26 }}><Button title="Add medicine" icon="add" onPress={() => router.push(path('edit', '?module=medicine&kind=item'))}/></View>}><RouterStack.Screen options={{ title: 'Medicine' }}/>
    <CareHeroBanner module="medicine" title="Medicine Tracker" subtitle="Track your medicines, doses and health routine."/>
    <Segmented value={status} options={['all', 'active', 'completed', 'paused'].map(value => ({ value, label: value[0].toUpperCase() + value.slice(1) }))} onChange={setStatus}/>
    <Row wrap><Button small title="Today's medicines" variant="secondary" onPress={() => router.push(path('medicine-today'))}/><Button small title="History" variant="ghost" onPress={() => router.push(path('medicine-history'))}/><Button small title="Inventory" variant="ghost" onPress={() => router.push(path('medicine-inventory'))}/><Button small title="Reminders" variant="ghost" onPress={() => router.push(path('medicine-settings'))}/></Row>
    {list.isPending ? <LoadingState /> : list.error ? <ErrorState error={list.error} onRetry={() => list.refetch()}/> : rows.length ? rows.map(row => <Card key={row.id} onPress={() => router.push(path('detail', `?id=${encodeURIComponent(row.id)}`))} accessibilityLabel={row.title}><Row><CareIcon module="medicine"/><View style={{ flex: 1 }}><Text weight="700">{row.title}</Text><Text variant="caption" tone="muted">{String(row.details.dosage ?? `${row.amount} dose`)} · {row.repeat === 'none' ? 'As needed' : row.repeat}</Text><Text variant="caption" tone="muted">{String(row.details.instructions ?? 'As prescribed')}</Text>{medicineLowStock(row) && <Badge label="Low stock" tone="warning"/>}</View><Badge label={row.status} tone={row.status === 'active' ? 'success' : 'neutral'}/></Row></Card>) : <CareEmptyState title="No medicines" body="Keep your prescription instructions, dose schedule and stock together." actionLabel="Add medicine" onAction={() => router.push(path('edit', '?module=medicine&kind=item'))}/>}
  </Screen>;
}
export function MedicineToday() {
    const [date, setDate] = useState(careToday());
    const list = useCareEntries({ module: 'medicine', kind: 'log', from: date, to: date, limit: 500, all: true });
    const rows = (list.data?.items ?? []).filter(row => row.status !== 'cancelled').sort((a, b) => a.time.localeCompare(b.time)), done = rows.filter(row => row.status === 'completed').length;
    const { colors } = useTheme();
    return <Screen onRefresh={() => list.refetch()}><RouterStack.Screen options={{ title: "Today's Medicines" }}/><Card><Stack><DateField label="Date" value={date} onChange={setDate}/><Text weight="700">{done} / {rows.length} doses completed</Text><View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: rows.length, now: done }} style={{ height: 8, borderRadius: 5, backgroundColor: colors.border }}><View style={{ height: 8, borderRadius: 5, width: `${rows.length ? done / rows.length * 100 : 0}%`, backgroundColor: MEDICINE_DESIGN.completed }}/></View></Stack></Card><Card>{list.isPending ? <LoadingState /> : list.error ? <ErrorState error={list.error}/> : rows.length ? <DoseRows rows={rows}/> : <Text tone="muted">No doses scheduled for this date.</Text>}</Card></Screen>;
}
export function MedicineHistory() {
    const router = useRouter(), [date, setDate] = useState(careToday()), [filter, setFilter] = useState('All');
    const first = date.slice(0, 7) + '-01';
    const end = new Date(`${first}T12:00:00Z`);
    end.setUTCMonth(end.getUTCMonth() + 1);
    end.setUTCDate(0);
    const list = useCareEntries({ module: 'medicine', kind: 'log', from: first, to: end.toISOString().slice(0, 10), limit: 500, all: true });
    const rows = list.data?.items ?? [], days = end.getUTCDate(), offset = new Date(`${first}T12:00:00Z`).getUTCDay();
    const { colors } = useTheme();
    const move = (delta: number) => { const d = new Date(`${first}T12:00:00Z`); d.setUTCMonth(d.getUTCMonth() + delta); setDate(d.toISOString().slice(0, 10)); };
    return <Screen onRefresh={() => list.refetch()}><RouterStack.Screen options={{ title: 'Dose History' }}/><Card><Stack><Row><Button title="Previous month" small variant="ghost" icon="chevron-back" onPress={() => move(-1)}/><Text weight="700" style={{ flex: 1, textAlign: 'center' }}>{new Date(`${first}T12:00:00Z`).toLocaleDateString('en', { month: 'long', year: 'numeric' })}</Text><Button title="Next month" small variant="ghost" icon="chevron-forward" onPress={() => move(1)}/></Row><View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((label, i) => <Text key={`label${i}`} variant="caption" style={{ width: '14.28%', textAlign: 'center' }}>{label}</Text>)}{Array.from({ length: offset }, (_, i) => <View key={`blank${i}`} style={{ width: '14.28%' }}/>)}{Array.from({ length: days }, (_, i) => { const key = `${date.slice(0, 7)}-${String(i + 1).padStart(2, '0')}`, events = rows.filter(row => row.date === key); const color = events.some(row => row.details.outcome === 'Missed') ? MEDICINE_DESIGN.missed : events.some(row => row.status === 'completed') ? MEDICINE_DESIGN.completed : MEDICINE_DESIGN.scheduled; return <Pressable key={key} accessibilityRole="button" accessibilityLabel={`History ${key}`} onPress={() => setDate(key)} style={{ width: '14.28%', minHeight: 48, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: key === date ? colors.primary : 'transparent', borderRadius: 8 }}><Text variant="small">{i + 1}</Text><View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: events.length ? color : 'transparent', marginTop: 3 }}/></Pressable>; })}</View><Text variant="caption" tone="muted">Green Taken · Red Missed · Violet Scheduled</Text></Stack></Card><Segmented value={filter} options={['All', 'Taken', 'Skipped', 'Missed'].map(value => ({ value, label: value }))} onChange={setFilter}/><Text weight="700">{date}</Text>{list.isPending ? <LoadingState /> : list.error ? <ErrorState error={list.error}/> : rows.filter(row => row.date === date && (filter === 'All' || medicineOutcome(row) === filter)).map(row => <Card key={row.id} onPress={() => router.push(path('medicine-log', `?id=${encodeURIComponent(row.id)}`))} accessibilityLabel={`Correct ${row.title} ${row.time}`}><Row><Text>{row.time}</Text><Text weight="700" style={{ flex: 1 }}>{row.title}</Text><Badge label={medicineOutcome(row)} tone={row.status === 'completed' ? 'success' : row.details.outcome === 'Missed' ? 'danger' : 'neutral'}/></Row></Card>)}{!rows.some(row => row.date === date) && <Text tone="muted">No recorded doses on this day.</Text>}</Screen>;
}
export function MedicineInventory() {
    const [selected, setSelected] = useState<string | null>(null), list = useCareEntries({ module: 'medicine', kind: 'item', limit: 500, all: true });
    return <Screen onRefresh={() => list.refetch()}><RouterStack.Screen options={{ title: 'Inventory' }}/>{list.isPending ? <LoadingState /> : list.error ? <ErrorState error={list.error}/> : list.data?.items.map(row => <Card key={row.id}><Stack><Row><CareIcon module="medicine"/><View style={{ flex: 1 }}><Text weight="700">{row.title}</Text><Text variant="caption" tone="muted">{row.usage?.remaining == null ? 'Stock not supplied' : `${row.usage.remaining} ${row.details.inventoryUnit ?? 'doses'}`}</Text></View><Badge label={medicineLowStock(row) ? 'Low stock' : 'Good'} tone={medicineLowStock(row) ? 'warning' : 'success'}/></Row><Button title={`Update stock ${row.title}`} small variant="secondary" onPress={() => setSelected(selected === row.id ? null : row.id)}/>{selected === row.id && <InventoryAdjustment entry={row}/>}</Stack></Card>)}{list.data?.total === 0 && <Text tone="muted">Add medicines to track stock.</Text>}</Screen>;
}
export function MedicineDetail({ entry }: {
    entry: CareEntry;
}) {
    const router = useRouter(), [tab, setTab] = useState('Overview'), [error, setError] = useState(''), change = useCareMutation();
    const doses = useCareEntries({ module: 'medicine', kind: 'log', ...careRange(careToday(), 31), limit: 500, all: true });
    const linked = (doses.data?.items ?? []).filter(row => row.parentId === entry.id);
    return <Screen><RouterStack.Screen options={{ title: 'Medicine Details' }}/><Row><CareIcon module="medicine"/><View style={{ flex: 1 }}><Text variant="heading">{entry.title}</Text><Text variant="caption" tone="muted">{String(entry.details.category ?? 'Medicine')}</Text></View><Badge label={entry.status} tone={entry.status === 'active' ? 'success' : 'neutral'}/></Row><Segmented value={tab} options={['Overview', 'Schedule', 'History', 'Notes'].map(value => ({ value, label: value }))} onChange={setTab}/>
    <Card><Row>{[[entry.details.dosage ?? `${entry.amount} dose`, 'Dosage'], [entry.repeat, 'Frequency'], [entry.details.instructions ?? 'As prescribed', 'Instructions']].map(([value, label]) => <View key={String(label)} style={{ flex: 1 }}><Text variant="small" weight="700">{String(value)}</Text><Text variant="caption" tone="muted">{label}</Text></View>)}</Row></Card>
    {tab === 'Overview' && <><CareSection title="Today's Schedule"><DoseRows rows={linked.filter(row => row.date === careToday())}/></CareSection><Card><Stack><Button title="Edit medicine" variant="ghost" onPress={() => router.push(path('edit', `?id=${encodeURIComponent(entry.id)}`))}/><Button title={`Inventory (${entry.usage?.remaining ?? '—'} left)`} variant="ghost" onPress={() => router.push(path('medicine-inventory'))}/><Button title="Reminder settings" variant="ghost" onPress={() => router.push(path('medicine-settings', `?id=${encodeURIComponent(entry.id)}`))}/><Button title="Log dose" onPress={() => router.push(path('medicine-log', `?parentId=${encodeURIComponent(entry.id)}`))}/></Stack></Card></>}
    {tab === 'Schedule' && <><Text>{entry.date} — {String(entry.details.endDate ?? 'Ongoing')}</Text><Text>{[entry.time, entry.details.extraTimes].filter(Boolean).join(', ')}</Text><Text>Weekdays: {String(entry.details.weekdays || entry.repeat)}</Text><DoseRows rows={linked.filter(row => row.status === 'planned')}/></>}
    {tab === 'History' && <><Button title="Open dose calendar" variant="secondary" onPress={() => router.push(path('medicine-history'))}/><DoseRows rows={linked.filter(row => row.status !== 'planned')}/><WorkflowDetail entry={entry}/></>}
    {(tab === 'Notes' || tab === 'Overview') && <Card><Stack><Text weight="700">Notes</Text><Text>{entry.notes || 'No notes added.'}</Text><Text weight="700">Prescription</Text>{entry.fileKey ? <Button title={`Open ${entry.fileName ?? 'prescription'}`} variant="secondary" onPress={async () => { try {
        await openStoredFile(entry.fileKey!);
    }
    catch (e) {
        setError((e as Error).message);
    } }}/> : <Text tone="muted">No prescription attached.</Text>}</Stack></Card>}
    <Button title={entry.status === 'active' ? 'Pause medicine' : 'Resume medicine'} variant="secondary" disabled={change.isPending} onPress={() => change.mutate({ action: 'save', id: entry.id, version: entry.updatedAt, data: { status: entry.status === 'active' ? 'paused' : 'active' } })}/><Button title="Delete medicine" variant="danger" disabled={change.isPending} onPress={async () => { const { confirm } = await import('@/ui/confirm'); if (await confirm('Delete medicine?', `${entry.title}. Completed dose history is retained.`)) {
        await change.mutateAsync({ action: 'delete', id: entry.id });
        router.back();
    } }}/>{error && <Text tone="danger">{error}</Text>}{change.error && <ErrorState error={change.error}/>}</Screen>;
}
export function MedicineSettings() {
    const { id } = useLocalSearchParams<{
        id?: string;
    }>();
    const items = useCareEntries({ module: 'medicine', kind: 'item', limit: 500, all: true });
    const [selected, setSelected] = useState(id ?? '');
    const row = items.data?.items.find(row => row.id === selected);
    return <Screen><RouterStack.Screen options={{ title: 'Reminder Settings' }}/>{items.isPending ? <LoadingState /> : items.error ? <ErrorState error={items.error}/> : <SelectField presentation="select" label="Medicine" value={selected} options={(items.data?.items ?? []).map(row => ({ value: row.id, label: row.title }))} onChange={setSelected}/>}{row ? <SettingsForm key={row.id} entry={row}/> : <Text tone="muted">Choose a saved medicine to configure reminders.</Text>}</Screen>;
}
function SettingsForm({ entry }: {
    entry: CareEntry;
}) {
    const router=useRouter();
    const [version,setVersion] = useState(entry.updatedAt);
    const [notice, setNotice] = useState('');
    const [details, setDetails] = useState(entry.details), change = useCareMutation(), reminders = useCareReminders('medicine'), prefs = useSession(s => s.preferences), preferences = useSavePreferences();
    const set = (key: string, value: string | number) => setDetails(d => ({ ...d, [key]: value }));
    return <Stack>{notice && <Text>{notice}</Text>}<Button title="Enable Android notifications" variant="secondary" onPress={async()=>{try{const granted=await requestCareNotificationPermission();setNotice(granted?'Android notifications enabled.':'Allow notifications in Android settings to receive reminders.');}catch(e){setNotice((e as Error).message);}}}/><Card><Stack><SwitchField label="Enable reminders" value={details.reminderEnabled === 'Yes'} onChange={value => set('reminderEnabled', value ? 'Yes' : 'No')}/><Text>At scheduled times: {[entry.time, details.extraTimes].filter(Boolean).join(', ')}</Text><Button small title="Edit scheduled times" variant="ghost" onPress={()=>router.push(path('edit',`?id=${encodeURIComponent(entry.id)}`))}/><TextField label="Reminder weekdays (0 Sunday … 6 Saturday)" value={String(details.weekdays ?? '')} onChangeText={v => set('weekdays', v)}/><SelectField presentation="select" label="Snooze duration" value={String(details.snoozeMinutes ?? 10)} options={[5, 10, 15, 30, 60].map(n => ({ value: String(n), label: `${n} minutes` }))} onChange={v => set('snoozeMinutes', Number(v))}/><SwitchField label="Refill reminder" value={details.refillEnabled === 'Yes'} onChange={v => set('refillEnabled', v ? 'Yes' : 'No')}/><TextField label="Alert when stock left" keyboardType="number-pad" value={String(details.refillAt ?? 5)} onChangeText={v => set('refillAt', Number(v))}/><SwitchField label="Show medicine name" value={details.showMedicineName !== 'No'} onChange={v => set('showMedicineName', v ? 'Yes' : 'No')}/><Button title="Save reminder settings" loading={change.isPending} onPress={async()=>{try{const result=await change.mutateAsync({action:'save',id:entry.id,version,data:{details}}) as CareEntry;setVersion(result.updatedAt);}catch{/* visible below */}}}/>{change.isSuccess && <Text>Reminder settings saved.</Text>}{change.error && <ErrorState error={change.error}/>}</Stack></Card>
    {prefs && <Card><Stack><SwitchField label="Quiet hours" value={prefs.quietHoursEnabled} onChange={v => preferences.mutate({ quietHoursEnabled: v })}/>{prefs.quietHoursEnabled && <><TimeField label="Quiet hours start" value={prefs.quietHoursStart} onChange={v => preferences.mutate({ quietHoursStart: v })}/><TimeField label="Quiet hours end" value={prefs.quietHoursEnd} onChange={v => preferences.mutate({ quietHoursEnd: v })}/></>}{preferences.error && <ErrorState error={preferences.error}/>}</Stack></Card>}
    {reminders.data?.items.filter(row => row.id.startsWith(`medicine:${entry.id}:`)).map(row => <Card key={row.id}><Stack><Text>{row.time} · {row.enabled ? 'Enabled' : 'Paused'}</Text><Button title={`Snooze ${row.time}`} disabled={change.isPending} variant="secondary" onPress={async () => { try {
        await api.post(`/self-care/reminders/${encodeURIComponent(row.id)}/snooze`, { minutes: Number(details.snoozeMinutes ?? 10) });
        await reminders.refetch();
    }
    catch (e) {
        setNotice((e as Error).message);
    } }}/><Button title={`Cancel reminder ${row.time}`} variant="ghost" disabled={change.isPending} onPress={() => change.mutate({ action: 'reminder', id: row.id, data: { enabled: false } })}/></Stack></Card>)}
  </Stack>;
}
export function MedicineLog() {
    const router = useRouter(); const [selected, setSelected] = useState('');
    const { id, parentId } = useLocalSearchParams<{
        id?: string;
        parentId?: string;
    }>();
    const query = useQuery({ queryKey: ['self-care', 'entry', id ?? parentId], queryFn: () => api.get<CareEntry>(`/self-care/entries/${encodeURIComponent(id ?? parentId ?? '')}`), enabled: Boolean(id || parentId) });
    const choices = useCareEntries({module:'medicine',kind:'item',limit:500,all:true},!id&&!parentId);
    if (!id && !parentId) return <Screen><RouterStack.Screen options={{title:'Log Dose'}}/>{choices.isPending?<LoadingState/>:choices.error?<ErrorState error={choices.error}/>:<><SelectField presentation="select" label="Medicine" value={selected} options={(choices.data?.items??[]).filter(row=>row.status==='active').map(row=>({value:row.id,label:row.title}))} onChange={setSelected}/><Button title="Continue to dose" disabled={!selected} onPress={()=>router.replace(path('medicine-log',`?parentId=${encodeURIComponent(selected)}`))}/></>}</Screen>;
    if (query.isPending)
        return <LoadingState />;
    if (query.error)
        return <ErrorState error={query.error}/>;
    if (!query.data)
        return <Text>Choose a medicine.</Text>;
    return <DoseForm key={query.data.id} entry={query.data} editing={Boolean(id)}/>;
}
function DoseForm({ entry, editing }: {
    entry: CareEntry;
    editing: boolean;
}) {
    const [expectedVersion] = useState(entry.updatedAt);
    const router = useRouter(), change = useCareMutation(), reminders = useCareReminders('medicine');
    const [error, setError] = useState('');
    const [date, setDate] = useState(editing ? entry.date : careToday()), [time, setTime] = useState(editing ? entry.time : new Intl.DateTimeFormat('en-GB', { timeZone: careTimezone(), hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date())), [outcome, setOutcome] = useState(editing ? medicineOutcome(entry) : 'Taken'), [notes, setNotes] = useState(editing ? entry.notes : ''), [reason, setReason] = useState('');
    return <Screen><RouterStack.Screen options={{ title: 'Log Dose' }}/><Card><Row><CareIcon module="medicine"/><View style={{ flex: 1 }}><Text weight="700">{entry.title}</Text><Text variant="caption" tone="muted">{String(entry.details.dosage ?? `${entry.amount} dose`)} · Follow your prescription instructions</Text></View></Row></Card><DateField label="Date" value={date} onChange={setDate}/><TimeField label="Time" value={time} onChange={setTime}/><DoseOutcomeChoices value={outcome} onChange={setOutcome}/><TextField label="Notes" multiline value={notes} onChangeText={setNotes}/>{editing && <TextField label="Correction reason" value={reason} onChangeText={setReason}/>}<Button title="Save dose" loading={change.isPending} onPress={async () => { const details = { dosage: entry.details.dosage ?? '', ...(editing ? entry.details : {}), correctionReason: reason }; delete (details as Record<string, unknown>).outcome; if (['Taken', 'Skipped', 'Missed'].includes(outcome))
        Object.assign(details, { outcome }); try {
        if (outcome === 'Snoozed') {
            const parent = editing ? entry.parentId : entry.id;
            const rule = reminders.data?.items.find(row => row.id === `medicine:${parent}:${time}` && row.enabled);
            if (!rule)
                throw Error('Enable a reminder at this dose time in Reminder Settings before snoozing.');
            const medicine = await api.get<CareEntry>(`/self-care/entries/${encodeURIComponent(parent!)}`);
            const minutes = Number(medicine.details.snoozeMinutes ?? 10);
            await api.post(`/self-care/reminders/${encodeURIComponent(rule.id)}/snooze`, { minutes });
            Object.assign(details, { snoozedUntil: new Date(Date.now() + minutes * 60000).toISOString() });
        }
        else
            delete (details as Record<string, unknown>).snoozedUntil;
        await change.mutateAsync({ action: 'save', id: editing ? entry.id : undefined, version: editing ? expectedVersion : undefined, data: { ...base('medicine'), title: entry.title, parentId: editing ? entry.parentId : entry.id, date, time, amount: entry.amount, notes, details, status: outcome === 'Taken' ? 'completed' : ['Skipped', 'Missed'].includes(outcome) ? 'skipped' : 'planned' } });
        router.back();
    }
    catch (e) {
        setError((e as Error).message);
    } }}/>{outcome === 'Snoozed' && <Text tone="muted">Snooze the linked notification for the duration in Reminder Settings. Stock stays unchanged.</Text>}{error && <Text tone="danger">{error}</Text>}{change.error && <ErrorState error={change.error}/>}</Screen>;
}
