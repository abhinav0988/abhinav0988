import { useState } from 'react';
import { CARE, careFields, type CareEntry } from '@progressstack/shared';
import { InventoryAdjustment } from './InventoryAdjustment';
import { WorkflowDetail } from './WorkflowDetail';

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'schedule', label: 'Schedule' },
  { id: 'history', label: 'History' },
  { id: 'inventory', label: 'Inventory' },
] as const;

type Tab = (typeof TABS)[number]['id'];

export function MedicineDetailTabs({ entry }: { entry: CareEntry }) {
  const [tab, setTab] = useState<Tab>(entry.kind === 'item' ? 'inventory' : 'overview');
  const fields = careFields(entry.module, entry.kind).filter((f) => entry.details[f.key] !== undefined);

  return (
    <div className="care-medicine-tabs">
      <nav className="care-chart-tabs" aria-label="Medicine detail sections">
        {TABS.map((t) => (
          <button key={t.id} type="button" className={tab === t.id ? 'selected' : ''} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </nav>

      {tab === 'overview' ? (
        <div className="care-detail">
          <strong>
            {Number(entry.amount.toFixed(1)).toLocaleString()} {CARE.medicine.unit}
          </strong>
          <span className={`care-status ${entry.status}`}>{entry.status}</span>
          {fields.map((f) => (
            <div key={f.key}>
              <span>{f.label}</span>
              <b>{String(entry.details[f.key])}</b>
            </div>
          ))}
          {entry.notes ? <p>{entry.notes}</p> : <p className="care-muted">No notes added.</p>}
        </div>
      ) : null}

      {tab === 'schedule' ? (
        <div className="care-detail">
          <div>
            <span>Date</span>
            <b>{entry.date}</b>
          </div>
          <div>
            <span>Time</span>
            <b>{entry.time}</b>
          </div>
          <div>
            <span>Repeat</span>
            <b>{entry.repeat}</b>
          </div>
          {entry.details.dosage != null ? (
            <div>
              <span>Dosage</span>
              <b>{String(entry.details.dosage)}</b>
            </div>
          ) : (
            <p className="care-muted">No dosage recorded on this entry.</p>
          )}
        </div>
      ) : null}

      {tab === 'history' ? <WorkflowDetail entry={entry} mode="audit" /> : null}

      {tab === 'inventory' ? (
        <div className="care-detail">
          {entry.kind === 'item' ? (
            <>
              {entry.usage?.remaining != null ? (
                <div>
                  <span>Remaining stock</span>
                  <b>
                    {entry.usage.remaining}
                    {entry.usage.remaining <= Number(entry.details.refillAt ?? 5) ? ' · Low stock' : ''}
                  </b>
                </div>
              ) : (
                <p className="care-muted">Stock not supplied for this medicine.</p>
              )}
              {entry.usage ? (
                <div>
                  <span>Logged doses</span>
                  <b>{entry.usage.logs}</b>
                </div>
              ) : null}
              <InventoryAdjustment entry={entry} />
            </>
          ) : (
            <p className="care-muted">Open a medicine library item to adjust inventory. This dose log has no stock ledger.</p>
          )}
        </div>
      ) : null}
    </div>
  );
}
