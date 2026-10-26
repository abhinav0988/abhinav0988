import { type CSSProperties } from 'react';
import { Check, ChevronRight, Pencil, Pill, BookOpen, Sparkles, CalendarDays, HeartPulse, Dumbbell, Droplets, Utensils, Moon, Leaf, GraduationCap } from 'lucide-react';
import { CARE, parseCareArray, type CareEntry, type CareInput, type WorkoutSet } from '@progressstack/shared';
import { fileUrl } from '@/lib/api';

const icons = { medicine: Pill, water: Droplets, food: Utensils, fitness: Dumbbell, skincare: Sparkles, sleep: Moon, reading: BookOpen, study: GraduationCap, health: HeartPulse, appointments: CalendarDays, habits: Leaf };
const number = (value: number) => Number(value.toFixed(1)).toLocaleString();
function description(row: CareEntry) {
  const d = row.details;
  switch (row.module) {
    case 'medicine': return [d.dosage, d.instructions, row.kind === 'item' ? d.category : d.outcome].filter(Boolean).join(' · ');
    case 'food': return [d.mealType, `${number(Number(d.protein ?? 0))} g protein`, `${number(Number(d.carbs ?? 0))} g carbs`, `${number(Number(d.fat ?? 0))} g fat`].filter(Boolean).join(' · ');
    case 'fitness': { const sets = parseCareArray<WorkoutSet>(d.workoutSets); return sets.length ? `${new Set(sets.map(set => set.exercise)).size} exercises · ${sets.filter(set => set.completed).length} / ${sets.length} sets completed` : String(d.muscle ?? d.workoutType ?? d.equipment ?? ''); }
    case 'skincare': return [d.brand, d.category, d.routine, d.mood, d.expiryDate && `Expires ${d.expiryDate}`].filter(Boolean).join(' · ');
    case 'sleep': return [d.bedtime && `Bed ${d.bedtime}`, d.wakeTime && `Wake ${d.wakeTime}`, d.quality].filter(Boolean).join(' · ');
    case 'reading': return [d.author, d.category, d.pages !== undefined && `${d.pages} pages`, d.noteType].filter(Boolean).join(' · ');
    case 'health': return [d.recordType, d.vaccine, d.doctor, d.facility, d.nextDoseDate && `Next dose ${d.nextDoseDate}`].filter(Boolean).join(' · ');
    case 'appointments': return [d.type, d.doctor, d.facility, d.visitType].filter(Boolean).join(' · ');
    case 'water': return String(d.label ?? 'Water intake');
    case 'habits': return String(d.category ?? d.frequency ?? '');
    case 'study': return 'Open Study Plan';
  }
}
export function RecordCollection({ rows, library, busy, open, edit, log, status }: { rows: CareEntry[]; library: boolean; busy: boolean; open: (row: CareEntry) => void; edit: (row: CareEntry) => void; log: (row: CareEntry) => void; status: (row: CareEntry, value: CareInput['status']) => void }) {
  const groups = new Map<string, CareEntry[]>();
  for (const row of rows) { const key = library ? 'library' : row.date; groups.set(key, [...(groups.get(key) ?? []), row]); }
  return <div className={library ? 'care-library-cards' : 'care-history-groups'}>{[...groups].map(([date, records]) => <section key={date} className="care-record-group">
    {!library && <header className="care-history-date"><h3>{new Date(`${date}T12:00:00Z`).toLocaleDateString(undefined, { timeZone: 'UTC', weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' })}</h3><span>{records.length} records on this page</span></header>}
    <div className={library ? 'care-product-grid' : 'care-history-list'}>{records.map(row => {
      const Icon = icons[row.module]; const remaining = row.usage?.remaining; const low = remaining != null && remaining <= Number(row.details.refillAt ?? 5);
      const totalPages = Number(row.details.totalPages ?? 0); const pages = Number(row.details.currentPage ?? 0);
      return <article className={`care-record-card ${library ? 'library' : ''}`} key={row.id} style={{ '--care-color': CARE[row.module].color } as CSSProperties}>
        {row.fileKey && row.fileName && /\.(png|jpe?g|webp)$/i.test(row.fileName) && ['skincare', 'food', 'reading'].includes(row.module) ? <img className="care-record-photo" src={fileUrl(row.fileKey)!} alt={`${row.title} attachment`} loading="lazy" /> : <span className="care-record-symbol"><Icon size={22} /></span>}
        <div className="care-record-copy"><button className="care-row-title" onClick={() => open(row)}><strong>{row.title}</strong><small>{library ? description(row) || CARE[row.module].item : `${row.time} · ${number(row.amount)} ${CARE[row.module].unit}`}</small></button>{!library && <p>{description(row)}</p>}
          {library && row.module === 'reading' && totalPages > 0 && <div className="care-book-progress"><progress aria-label={`${row.title} reading progress`} value={pages} max={totalPages} /><small>{pages} / {totalPages} pages · Current page entered by you</small></div>}
          {remaining != null && <p className={low ? 'care-stock-warning' : ''}>{number(remaining)} {String(row.details.inventoryUnit??'doses')} remaining{low ? ' · Low stock' : ''}</p>}
          {row.notes && <p className="care-record-excerpt">{row.notes}</p>}
          <span className={`care-status ${row.status}`}>{row.status}</span>
        </div>
        <div className="care-record-controls">{library ? <button className="care-link" disabled={busy} onClick={() => log(row)}>Log</button> : <button className={`care-check ${row.status === 'completed' ? 'checked' : ''}`} aria-label={`Mark ${row.title} ${row.status === 'completed' ? 'planned' : 'complete'}`} disabled={busy || !!row.details.sessionState || !!row.details.workoutState} onClick={() => status(row, row.status === 'completed' ? 'planned' : 'completed')}>{row.status === 'completed' && <Check size={15} />}</button>}<button aria-label={`Edit ${row.title}`} onClick={() => edit(row)}><Pencil size={16} /></button><button aria-label={`Details for ${row.title}`} onClick={() => open(row)}><ChevronRight size={16} /></button></div>
      </article>;
    })}</div>
  </section>)}</div>;
}
