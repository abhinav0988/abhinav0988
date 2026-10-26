import { Button } from './MedicineUI';
import { useState } from 'react';
import { Stack as RouterStack, useRouter } from 'expo-router';
import { careEntrySchema, validateCareDetails, type CareInput } from '@progressstack/shared';
import { api } from '@/core/api/client';
import { fileForm, MAX_UPLOAD_BYTES, pickFile } from '@/core/files';
import { Screen } from '@/ui/Screen';
import { Card, Row, Stack, Text } from '@/ui/primitives';
import { DateField, SelectField, SwitchField, TextField, TimeField } from '@/ui/fields';
import { ErrorState } from '@/ui/states';
import { useCareMutation } from '../api';
const options = (values: string[]) => values.map(value => ({ value, label: value }));
export function MedicineForm({ initial, id, version }: {
    initial: CareInput;
    id?: string;
    version?: number;
}) {
    const [expectedVersion] = useState(version);
    const router = useRouter(), mutation = useCareMutation(), [form, setForm] = useState<CareInput>({ ...initial, details: { category: 'Prescription', inventoryUnit: 'tablets', instructions: 'As prescribed', ...initial.details } }), [error, setError] = useState(''), [uploading, setUploading] = useState(false);
    const set = <K extends keyof CareInput>(key: K, value: CareInput[K]) => setForm(v => ({ ...v, [key]: value }));
    const detail = (key: string, value: string | number) => setForm(v => ({ ...v, details: { ...v.details, [key]: value } }));
    const times = [form.time, ...String(form.details.extraTimes ?? '').split(',').filter(Boolean)];
    return <Screen><RouterStack.Screen options={{ title: `${id ? 'Edit' : 'Add'} Medicine` }}/><Card><Stack>
    <TextField label="Medicine name" required value={form.title} onChangeText={v => set('title', v)} maxLength={160}/>
    <SelectField presentation="select" label="Category" value={String(form.details.category ?? 'Prescription')} options={options(['Prescription', 'Vitamin / Supplement', 'Over the counter'])} onChange={v => detail('category', v)}/>
    <SelectField presentation="select" label="Medicine status" value={form.status} clearable={false} options={options(['active','paused','completed'])} onChange={v=>set('status',v as CareInput['status'])}/>
    <TextField label="Dosage" value={String(form.details.dosage ?? '')} onChangeText={v => detail('dosage', v)} placeholder="e.g. 1 tablet"/>
    <SelectField presentation="select" label="Frequency" clearable={false} value={form.repeat} options={[{ value: 'none', label: 'As needed / no schedule' }, { value: 'daily', label: 'Daily' }, { value: 'weekly', label: 'Weekly' }]} onChange={v => set('repeat', v as CareInput['repeat'])}/>
    <Text weight="700">Scheduled times</Text>{times.map((time, i) => <Stack key={i}><TimeField label={`Dose time ${i + 1}`} value={time} onChange={v => { const next = [...times]; next[i] = v; setForm({ ...form, time: next[0], details: { ...form.details, extraTimes: next.slice(1).join(',') } }); }}/>{i > 0 && <Button small title={`Remove time ${i + 1}`} variant="ghost" onPress={() => detail('extraTimes', times.slice(1).filter((_, index) => index !== i - 1).join(','))}/>}</Stack>)}<Button small title="Add time" variant="secondary" disabled={times.length >= 8} onPress={() => detail('extraTimes', [...times.slice(1), '20:00'].join(','))}/>
    <SelectField presentation="select" label="Instructions" value={String(form.details.instructions ?? 'As prescribed')} options={options(['As prescribed', 'Before food', 'After food', 'With food'])} onChange={v => detail('instructions', v)}/>
    <DateField label="Start date" value={form.date} onChange={v => set('date', v)}/><DateField label="End date (optional)" value={String(form.details.endDate ?? '')} onChange={v => detail('endDate', v)}/>
    <TextField label="Selected weekdays (0 Sunday … 6 Saturday)" value={String(form.details.weekdays ?? '')} onChangeText={v => detail('weekdays', v)} placeholder="Blank follows frequency"/>
    <SwitchField label="Reminder" value={form.details.reminderEnabled === 'Yes'} onChange={v => detail('reminderEnabled', v ? 'Yes' : 'No')}/><SwitchField label="Refill reminder" value={form.details.refillEnabled === 'Yes'} onChange={v => detail('refillEnabled', v ? 'Yes' : 'No')}/>
    <TextField label="Initial stock / total supplied" keyboardType="decimal-pad" value={String(form.details.stock ?? '')} onChangeText={v => { const details = { ...form.details }; if (v === '')
        delete details.stock;
    else
        details.stock = Number(v); set('details', details); }}/><SelectField presentation="select" label="Inventory unit" value={String(form.details.inventoryUnit ?? 'tablets')} options={options(['tablets', 'capsules', 'doses', 'ml'])} onChange={v => detail('inventoryUnit', v)}/><TextField label="Refill alert threshold" keyboardType="number-pad" value={String(form.details.refillAt ?? 5)} onChangeText={v => detail('refillAt', Number(v))}/>
    <TextField label="Inventory units per dose" keyboardType="decimal-pad" value={String(form.amount)} onChangeText={v => set('amount', Number(v))}/><TextField label="Notes" multiline value={form.notes} onChangeText={v => set('notes', v)} maxLength={10000}/>
    <Button title={uploading ? 'Uploading prescription…' : 'Upload prescription'} variant="secondary" disabled={uploading} onPress={async () => { try {
        const file = await pickFile(['application/pdf', 'image/png', 'image/jpeg', 'image/webp']);
        if (!file)
            return;
        if (file.size != null && file.size > MAX_UPLOAD_BYTES)
            throw Error('Choose a file smaller than 10 MB.');
        setUploading(true);
        const result = await api.upload<{
            key: string;
            fileName: string;
        }>('/uploads', fileForm(file, { purpose: 'docs' }));
        setForm(v => ({ ...v, fileKey: result.key, fileName: result.fileName }));
    }
    catch (e) {
        setError((e as Error).message);
    }
    finally {
        setUploading(false);
    } }}/>{form.fileKey && <><Text variant="caption">{form.fileName}</Text><Button title="Remove prescription" variant="ghost" onPress={() => setForm(v => ({ ...v, fileKey: null, fileName: null }))}/></>}
    {error && <Text tone="danger" accessibilityRole="alert">{error}</Text>}{mutation.error && <ErrorState error={mutation.error}/>}<Row><Button title="Cancel" variant="secondary" style={{ flex: 1 }} disabled={mutation.isPending} onPress={() => router.back()}/><Button title="Save Medicine" testID="care-save" style={{ flex: 1 }} loading={mutation.isPending} disabled={uploading} onPress={async () => { const parsed = careEntrySchema.safeParse(form); if (!parsed.success) {
        setError(parsed.error.issues[0].message);
        return;
    } const invalid = validateCareDetails(parsed.data); if (invalid) {
        setError(invalid);
        return;
    } try {
        await mutation.mutateAsync({ action: 'save', id, version: expectedVersion, data: parsed.data });
        router.back();
    }
    catch { /* shown above */ } }}/></Row>
  </Stack></Card></Screen>;
}
