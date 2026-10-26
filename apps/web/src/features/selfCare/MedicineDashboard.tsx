import { getAppTimezone } from '@/lib/format';
import { useState, type CSSProperties, type ReactNode } from 'react';
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip } from 'recharts';
import { Bell, Check, Clock, FileUp, History, Package, Pill, Plus, ShieldCheck, Timer } from 'lucide-react';
import { careRange, medicineAdherence, medicineLowStock, medicineOutcome, MEDICINE_DESIGN } from '@progressstack/shared';
import { useCareEntries } from './api';
import type { Props } from './DedicatedDashboard';
const Panel = ({ title, children, action }: {
    title: string;
    children: ReactNode;
    action?: ReactNode;
}) => <section className="care-panel care-dedicated-panel"><div className="care-panel-heading"><h2>{title}</h2>{action}</div>{children}</section>;
export function MedicineDashboard({ summary, actions, busy, reminders = [] }: Props) {
    const [filter, setFilter] = useState('All');
    const range = careRange(summary.to, 7);
    const logs = useCareEntries({ module: 'medicine', kind: 'log', ...range, limit: 500, all: true });
    const inventory = useCareEntries({ module: 'medicine', kind: 'item', limit: 500, all: true });
    if (logs.isPending || inventory.isPending)
        return <p role="status">Loading medicines…</p>;
    if (logs.error || inventory.error)
        return <p role="alert">{(logs.error || inventory.error)?.message}<button onClick={() => { void logs.refetch(); void inventory.refetch(); }}>Retry</button></p>;
    const rows = logs.data?.items ?? [], items = inventory.data?.items ?? [];
    const today = rows.filter(row => row.date === summary.to && row.status !== 'cancelled').sort((a, b) => a.time.localeCompare(b.time));
    const adherence = medicineAdherence(rows, summary.to, new Intl.DateTimeFormat('en-GB', { timeZone: getAppTimezone(), hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date()));
    const taken = today.filter(row => row.status === 'completed').length;
    const nowTime = new Intl.DateTimeFormat('en-GB',{timeZone:getAppTimezone(),hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date());
    const todayKey = new Intl.DateTimeFormat('en-CA',{timeZone:getAppTimezone(),year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
    const pending = today.filter(row => row.status === 'planned' && (row.date > todayKey || (row.date === todayKey && row.time >= nowTime)));
    const metrics = [
        ['Total Medicines', String(items.filter(row => row.status === 'active').length), 'Active', Package, '#3085ff'],
        ['Doses Today', `${taken} / ${today.length}`, 'Completed', Pill, '#ff8b29'],
        ['Adherence (7 days)', adherence.percent == null ? '—' : `${adherence.percent}%`, `${adherence.taken} / ${adherence.total} due doses`, ShieldCheck, MEDICINE_DESIGN.completed],
        ['Upcoming Doses', String(pending.length), pending[0] ? `Next at ${pending[0].time}` : 'No pending doses today', Clock, MEDICINE_DESIGN.scheduled],
        ['Refill Alerts', String(items.filter(medicineLowStock).length), 'Low stock', Bell, '#ed497d'],
        ['Missed Doses', String(rows.filter(row => row.details.outcome === 'Missed').length), 'Recorded this week', Timer, MEDICINE_DESIGN.missed],
    ] as const;
    const bars = Array.from({ length: 7 }, (_, i) => { const date = new Date(`${range.from}T12:00:00Z`); date.setUTCDate(date.getUTCDate() + i); const key = date.toISOString().slice(0, 10); const result = medicineAdherence(rows.filter(row => row.date === key), key, key === summary.to ? new Intl.DateTimeFormat('en-GB', { timeZone: getAppTimezone(), hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date()) : '23:59'); return { date: key.slice(5), percent: result.percent, due: result.total }; });
    return <div className="medicine-dashboard">
    <div className="care-stats care-reference-stats medicine-kpis">{metrics.map(([label, value, caption, Icon, color]) => <div className="care-stat" key={label} style={{ '--care-color': color } as CSSProperties}><span className="care-stat-symbol"><Icon size={22}/></span><div><span>{label}</span><strong>{value}</strong><small>{caption}</small></div></div>)}</div>
    <div className="medicine-columns">
      <Panel title="Today's Medicine Schedule" action={<button className="care-link" onClick={() => actions.add('medicine', 'log')}>Log dose</button>}>
        <p className="care-muted">{summary.to}</p><nav className="care-chart-tabs" aria-label="Dose status">{['All', 'Pending', 'Taken', 'Skipped', 'Missed'].map(status => <button key={status} className={filter === status ? 'selected' : ''} onClick={() => setFilter(status)}>{status} ({today.filter(row => status === 'All' || medicineOutcome(row) === status).length})</button>)}</nav>
        <ol className="medicine-schedule">{today.filter(row => filter === 'All' || medicineOutcome(row) === filter).map(row => <li key={row.id}><time>{row.time}</time><span className={`medicine-node ${row.status}`}>{row.status === 'completed' ? <Check size={12}/> : null}</span><Pill size={21}/><button className="care-row-title" onClick={() => actions.open(items.find(item=>item.id===row.parentId)??row)}><strong>{row.title}</strong><small>{String(row.details.dosage ?? `${row.amount} dose`)}<br />{items.find(item => item.id === row.parentId)?.details.instructions ?? ''}</small></button><button className={`care-status ${row.status}`} disabled={busy} aria-label={`${row.status === 'completed' ? 'Undo' : 'Take'} ${row.title} ${row.time}`} onClick={() => actions.status(row, row.status === 'completed' ? 'planned' : 'completed')}>{row.status === 'completed' ? 'Taken · Undo' : 'Take'}</button><button className="care-link" onClick={() => actions.edit(row)} aria-label={`Edit ${row.title} ${row.time}`}>⋮</button></li>)}</ol>{!today.length && <p className="care-honest-empty">No doses scheduled today. Add a medicine with a daily or weekly schedule.</p>}
      </Panel>
      <div className="care-reference-column"><Panel title="Adherence (Last 7 Days)" action={<button className="care-link" onClick={() => actions.view('history')}>View Details</button>}><div role="img" aria-label={bars.map(row => `${row.date}: ${row.percent == null ? 'no due doses' : `${row.percent}%`}`).join(', ')}><ResponsiveContainer width="100%" height={190}><BarChart data={bars}><XAxis dataKey="date" tick={{ fontSize: 10 }}/><YAxis domain={[0, 100]} hide/><Tooltip formatter={value => `${value}%`}/><Bar dataKey="percent" fill={MEDICINE_DESIGN.completed} radius={[5, 5, 0, 0]} label={{ position: 'top', fontSize: 10 }}/></BarChart></ResponsiveContainer></div><small className="care-muted">Taken ÷ due doses; future pending and cancelled doses excluded.</small></Panel>
      <Panel title="Medicine Inventory" action={<button className="care-link" onClick={() => actions.view('library')}>View All</button>}><div className="care-library-preview">{items.map(item => <button key={item.id} onClick={() => actions.open(item)}><Pill size={22}/><span><strong>{item.title}</strong><small>{item.usage?.remaining == null ? 'Stock not supplied' : `${item.usage.remaining} ${item.details.inventoryUnit ?? 'doses'} left`}</small></span><b className={medicineLowStock(item) ? 'care-low-stock' : 'medicine-good'}>{medicineLowStock(item) ? 'Low stock' : 'Good'}</b></button>)}</div>{!items.length && <p className="care-honest-empty">Your saved medicines will appear here.</p>}</Panel></div>
      <div className="care-reference-column"><Panel title="Quick Actions"><div className="care-reference-actions">{[
            ['Add Medicine', Plus, () => actions.add('medicine', 'item')], ['Log Dose', Check, () => actions.add('medicine')], ['Medicine History', History, () => actions.view('history')], ['Refill Reminder', Bell, () => actions.view('reminders')], ['Manage Inventory', Package, () => actions.view('library')], ['Upload Prescription', FileUp, () => actions.add('medicine', 'item')],
        ].map(([label, Icon, run]) => { const ActionIcon = Icon as typeof Plus; return <button key={String(label)} onClick={run as () => void}><ActionIcon size={24}/><span>{String(label)}</span></button>; })}</div></Panel><Panel title="Reminders" action={<button className="care-link" onClick={() => actions.view('reminders')}>View All</button>}><div className="care-reminder-preview">{reminders.map(row => <button key={row.id} onClick={() => actions.reminder('medicine', row)}><Bell size={19}/><span><strong>{row.title}</strong><small>{row.time} · {row.enabled ? 'Enabled' : 'Paused'}</small></span></button>)}</div>{!reminders.length && <p className="care-honest-empty">Enable dose reminders when adding a medicine.</p>}</Panel></div>
    </div>
  </div>;
}
