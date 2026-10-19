import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { CareEntry } from '@progressstack/shared';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
export function InventoryAdjustment({ entry }: { entry: CareEntry }) {
  const [delta, setDelta] = useState(''); const [reason, setReason] = useState(''); const qc = useQueryClient();
  const change = useMutation({ mutationFn: () => api.post(`/self-care/entries/${encodeURIComponent(entry.id)}/inventory-action`, { delta: Number(delta), reason, version: entry.updatedAt }), onSuccess: async () => { setDelta(''); setReason(''); await qc.invalidateQueries({ queryKey: ['self-care'] }); } });
  return <section className="care-panel"><h3>Adjust medicine stock</h3><p className="care-muted">Refills add to total stock supplied. A negative adjustment corrects that total; dose history is retained.</p><form className="care-form" onSubmit={e => { e.preventDefault(); change.mutate(); }}><label>Stock adjustment (positive to add, negative to remove)<input required type="number" min="-100000" max="100000" step="any" value={delta} onChange={e => setDelta(e.target.value)} /></label><label>Adjustment reason<input required maxLength={500} value={reason} onChange={e => setReason(e.target.value)} /></label><Button type="submit" disabled={!Number(delta) || !reason.trim()} loading={change.isPending}>Save stock adjustment</Button>{change.error && <p role="alert">{change.error.message}</p>}{change.isSuccess && <p role="status">Stock adjustment saved to change history.</p>}</form></section>;
}
