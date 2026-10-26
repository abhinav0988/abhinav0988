import type { CareInput } from '@progressstack/shared';
export function MedicineFields({ form, onChange }: {
    form: CareInput;
    onChange: (form: CareInput) => void;
}) {
    const set = (key: string, value: string | number) => onChange({ ...form, details: { ...form.details, [key]: value } });
    const times = [form.time, ...String(form.details.extraTimes ?? '').split(',').filter(Boolean)];
    return <>
    <label>Category<select aria-label="Category" value={form.details.category ?? 'Prescription'} onChange={e => set('category', e.target.value)}>{['Prescription', 'Vitamin / Supplement', 'Over the counter'].map(v => <option key={v}>{v}</option>)}</select></label>
    <label>Medicine status<select aria-label="Medicine status" value={form.status} onChange={e=>onChange({...form,status:e.target.value as CareInput['status']})}>{['active','paused','completed'].map(status=><option key={status}>{status}</option>)}</select></label>
    <div className="care-form-grid"><label>Dosage<input placeholder="e.g. 1 tablet" value={form.details.dosage ?? ''} onChange={e => set('dosage', e.target.value)}/></label><label>Frequency<select aria-label="Frequency" value={form.repeat} onChange={e => onChange({ ...form, repeat: e.target.value as CareInput['repeat'] })}><option value="none">As needed / no schedule</option><option value="daily">Daily</option><option value="weekly">Weekly</option></select></label></div>
    <fieldset><legend>Scheduled times</legend><div className="medicine-form-times">{times.map((time, i) => <label key={i}>Time {i + 1}<input aria-label={`Dose time ${i + 1}`} type="time" required value={time} onChange={e => { const next = [...times]; next[i] = e.target.value; onChange({ ...form, time: next[0], details: { ...form.details, extraTimes: next.slice(1).join(',') } }); }}/>{i > 0 && <button type="button" onClick={() => set('extraTimes', times.slice(1).filter((_, index) => index !== i - 1).join(','))}>Remove {time}</button>}</label>)}<button type="button" disabled={times.length >= 8} onClick={() => set('extraTimes', [...times.slice(1), '20:00'].join(','))}>+ Add time</button></div></fieldset>
    <label>Instructions<select aria-label="Instructions" value={form.details.instructions ?? 'As prescribed'} onChange={e => set('instructions', e.target.value)}>{['As prescribed', 'After food', 'Before food', 'With food'].map(v => <option key={v}>{v}</option>)}</select></label>
    <div className="care-form-grid"><label>Start date<input required type="date" value={form.date} onChange={e => onChange({ ...form, date: e.target.value })}/></label><label>End date (optional)<input type="date" min={form.date} value={form.details.endDate ?? ''} onChange={e => set('endDate', e.target.value)}/></label></div>
    <label>Selected weekdays (0 Sunday … 6 Saturday)<input value={form.details.weekdays ?? ''} onChange={e => set('weekdays', e.target.value)} placeholder="Blank follows frequency"/></label>
    <label><input type="checkbox" checked={form.details.reminderEnabled === 'Yes'} onChange={e => set('reminderEnabled', e.target.checked ? 'Yes' : 'No')}/>Reminder at scheduled times</label>
    <label><input type="checkbox" checked={form.details.refillEnabled === 'Yes'} onChange={e => set('refillEnabled', e.target.checked ? 'Yes' : 'No')}/>Refill reminder</label>
    <div className="care-form-grid"><label>Total stock supplied<input type="number" min="0" max="100000" value={form.details.stock ?? ''} onChange={e => { if (!e.target.value) {
        const details = { ...form.details };
        delete details.stock;
        onChange({ ...form, details });
    }
    else
        set('stock', Number(e.target.value)); }}/></label><label>Inventory unit<select aria-label="Inventory unit" value={form.details.inventoryUnit ?? 'tablets'} onChange={e => set('inventoryUnit', e.target.value)}>{['tablets', 'capsules', 'doses', 'ml'].map(v => <option key={v}>{v}</option>)}</select></label></div>
    <label>Inventory units per dose<input type="number" min="0.01" step="any" value={form.amount} onChange={e => onChange({ ...form, amount: Number(e.target.value) })}/></label>
    <label>Snooze duration (minutes)<input type="number" min="1" max="1440" value={form.details.snoozeMinutes ?? 10} onChange={e => set('snoozeMinutes', Number(e.target.value))}/></label>
    <label><input type="checkbox" checked={form.details.showMedicineName !== 'No'} onChange={e => set('showMedicineName', e.target.checked ? 'Yes' : 'No')}/>Show medicine name in notifications</label>
    <label>Refill alert threshold<input type="number" min="0" value={form.details.refillAt ?? 5} onChange={e => set('refillAt', Number(e.target.value))}/></label>
  </>;
}
