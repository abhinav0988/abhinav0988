import type { CareEntry } from './selfCare';
export const MEDICINE_DESIGN = { primary: '#653bff', completed: '#0bb884', low: '#f59e0b', missed: '#ed497d', scheduled: '#8055ff', soft: '#f2efff', radius: 12 } as const;
export function medicineOutcome(row: CareEntry) {
    return row.status === 'completed' ? 'Taken' : row.status === 'skipped' ? String(row.details.outcome ?? 'Skipped') : row.status === 'cancelled' ? 'Cancelled' : row.details.snoozedUntil ? 'Snoozed' : 'Pending';
}
/** Future pending and cancelled occurrences are excluded; past pending counts as missed. */
export function medicineAdherence(rows: CareEntry[], date: string, time = '23:59') {
    const eligible = rows.filter(row => row.kind === 'log' && row.status !== 'cancelled' && (row.status !== 'planned' || row.date + row.time <= date + time));
    const taken = eligible.filter(row => row.status === 'completed').length;
    return { taken, total: eligible.length, percent: eligible.length ? Math.round(taken / eligible.length * 100) : null };
}
export function medicineLowStock(row: CareEntry) { return row.usage?.remaining != null && row.usage.remaining <= Number(row.details.refillAt ?? 5); }
