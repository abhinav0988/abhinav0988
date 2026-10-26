import { todayStr } from '@/lib/format';
import { useState } from 'react';
import { Pill } from 'lucide-react';
import { medicineLowStock, medicineOutcome, type CareEntry } from '@progressstack/shared';
import { fileUrl } from '@/lib/api';
import { InventoryAdjustment } from './InventoryAdjustment';
import { WorkflowDetail } from './WorkflowDetail';
import { useCareEntries, useCareMutation, useCareReminders } from './api';
const TABS = ['Overview', 'Schedule', 'History', 'Inventory', 'Notes'] as const;
export function MedicineDetailTabs({ entry }: {
    entry: CareEntry;
}) {
    const [tab, setTab] = useState<typeof TABS[number]>('Overview');
    const logs = useCareEntries({ module: 'medicine', kind: 'log', limit: 500, all: true });
    const reminders = useCareReminders('medicine');
    const change = useCareMutation();
    const doses = (logs.data?.items ?? []).filter(row => entry.kind === 'item' ? row.parentId === entry.id : row.id === entry.id).sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
    const schedule = doses.filter(row => row.date === todayStr());
    return <div className="care-medicine-tabs">
    <div className="medicine-detail-heading"><Pill /><div><h3>{entry.title}</h3><p className="care-muted">{String(entry.details.category ?? 'Medicine')}</p></div><span className={`care-status ${entry.status}`}>{entry.status}</span></div>
    <nav className="care-chart-tabs" aria-label="Medicine detail sections">{TABS.map(label => <button key={label} className={tab === label ? 'selected' : ''} onClick={() => setTab(label)}>{label}</button>)}</nav>
    <div className="medicine-facts"><div><b>{String(entry.details.dosage ?? `${entry.amount} dose`)}</b><small>Dosage</small></div><div><b>{entry.repeat === 'none' ? 'As recorded' : entry.repeat}</b><small>Frequency</small></div><div><b>{String(entry.details.instructions ?? 'As prescribed')}</b><small>Instructions</small></div></div>
    {(tab === 'Overview' || tab === 'Schedule') && <div className="care-detail"><h3>{tab === 'Overview' ? "Today's Schedule" : 'Dose schedule'}</h3>{(tab === 'Overview' ? schedule : doses.filter(row => row.status === 'planned')).map(row => <div key={row.id}><span>{row.date} · {row.time}</span><button className={`care-status ${row.status}`} disabled={change.isPending} onClick={() => change.mutate({ action: 'save', id: row.id, version: row.updatedAt, data: { status: row.status === 'completed' ? 'planned' : 'completed' } })}>{medicineOutcome(row)} · {row.status === 'completed' ? 'Undo' : 'Take'}</button></div>)}{!schedule.length && tab === 'Overview' && <p className="care-muted">No scheduled doses today.</p>}<h3>Medication information</h3>{[['Start date', entry.date], ['End date', entry.details.endDate ?? '—'], ['Scheduled times', [entry.time, entry.details.extraTimes].filter(Boolean).join(', ')], ['Remaining', entry.usage?.remaining == null ? 'Not supplied' : `${entry.usage.remaining} ${entry.details.inventoryUnit ?? 'doses'}${medicineLowStock(entry) ? ' · Low stock' : ''}`], ['Refill reminder', entry.details.refillEnabled === 'Yes' ? `When ${entry.details.refillAt ?? 5} left` : 'Off'], ['Dose reminders', entry.details.reminderEnabled ?? 'No'], ['Snooze duration', `${entry.details.snoozeMinutes ?? 10} minutes`]].map(([label, value]) => <div key={label}><span>{label}</span><b>{String(value)}</b></div>)}{reminders.data?.items.filter(row => row.id.startsWith(`medicine:${entry.id}:`)).map(row => <div key={row.id}><span>{row.time} · {row.weekdays || row.repeat}</span><b>{row.enabled ? 'Enabled' : 'Paused'}</b></div>)}</div>}
    {tab === 'History' && <><div className="care-detail"><h3>Recorded doses</h3>{doses.filter(row => row.status !== 'planned').map(row => <div key={row.id}><span>{row.date} · {row.time}</span><b>{medicineOutcome(row)}</b></div>)}{!doses.some(row => row.status !== 'planned') && <p>No recorded doses yet.</p>}{logs.error && <p role="alert">{logs.error.message}</p>}</div><WorkflowDetail entry={entry} mode="audit"/></>}
    {tab === 'Inventory' && (entry.kind === 'item' ? <div className="care-detail"><div><span>Remaining stock</span><b>{entry.usage?.remaining ?? 'Not supplied'} {entry.details.inventoryUnit ?? 'doses'}</b></div><div><span>Total stock supplied</span><b>{String(entry.details.stock ?? 'Not supplied')}</b></div><InventoryAdjustment entry={entry}/></div> : <p>Open the saved medicine to adjust stock.</p>)}
    {(tab === 'Overview' || tab === 'Notes') && <div className="care-detail"><h3>Notes</h3><p>{entry.notes || 'No notes added.'}</p><h3>Prescription</h3>{entry.fileKey ? <a className="care-link" href={fileUrl(entry.fileKey)!} target="_blank" rel="noreferrer">Download {entry.fileName ?? 'prescription'}</a> : <p className="care-muted">No prescription attached.</p>}</div>}
    {entry.kind === 'item' && <button className="care-footer-link" disabled={change.isPending} onClick={() => change.mutate({ action: 'save', id: entry.id, version: entry.updatedAt, data: { status: entry.status === 'active' ? 'paused' : 'active' } })}>{entry.status === 'active' ? 'Pause medicine' : 'Resume medicine'}</button>}
    {change.error && <p role="alert">{change.error.message}</p>}
  </div>;
}
