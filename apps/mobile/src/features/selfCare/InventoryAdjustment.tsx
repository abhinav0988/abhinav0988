import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { CareEntry } from '@progressstack/shared';
import { api } from '@/core/api/client';
import { Button, Card, SectionHeader, Stack, Text } from '@/ui/primitives';
import { TextField } from '@/ui/fields';
import { ErrorState } from '@/ui/states';
export function InventoryAdjustment({ entry }: { entry: CareEntry }) {
  const [delta, setDelta] = useState(''); const [reason, setReason] = useState(''); const qc = useQueryClient();
  const change = useMutation({ mutationFn: () => api.post(`/self-care/entries/${encodeURIComponent(entry.id)}/inventory-action`, { delta: Number(delta), reason, version: entry.updatedAt }), onSuccess: async () => { setDelta(''); setReason(''); await qc.invalidateQueries({ queryKey: ['self-care'] }); } });
  return <Card><Stack><SectionHeader title="Adjust medicine stock" /><Text variant="caption" tone="muted">Refills add to total stock supplied. Negative adjustments correct that total; dose history is retained.</Text><TextField label="Stock adjustment (positive to add, negative to remove)" value={delta} onChangeText={setDelta} keyboardType="numbers-and-punctuation" /><TextField label="Adjustment reason" value={reason} onChangeText={setReason} maxLength={500} /><Button title="Save stock adjustment" loading={change.isPending} disabled={!Number(delta) || !reason.trim()} onPress={() => change.mutate()} />{change.error && <ErrorState error={change.error} />}{change.isSuccess && <Text>Stock adjustment saved to change history.</Text>}</Stack></Card>;
}
