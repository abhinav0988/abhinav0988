import { APPLICATION_STATUSES, applicationStatusSchema, labelOf, type Application, type ApplicationEvent } from '@progressstack/shared';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { api, ApiError } from '@/core/api/client';
import { fmtDateTime } from '@/core/format';
import { Documents } from '../common/Documents';
import { LinkedList } from '../common/LinkedList';
import { parseWith } from '../resources/form';
import { useApiMutation } from '../resources/hooks';
import { toneOf } from '../resources/tones';
import { SelectField, TextField } from '@/ui/fields';
import { Badge, Button, Card, Row, SectionHeader, Stack, Text } from '@/ui/primitives';
import { Sheet } from '@/ui/Sheet';

export function StatusChanger({ app }: { app: Application }) {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<string>(app.status);
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const save = useApiMutation((body: Record<string, unknown>) => api.patch(`/applications/${app.id}/status`, body), { silent: true });
  const submit = async () => {
    const parsed = parseWith(applicationStatusSchema, { status, note });
    if (!parsed.ok) return setError(Object.values(parsed.errors)[0]);
    try {
      await save.mutateAsync(parsed.data);
      setOpen(false);
      setNote('');
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not update status');
    }
  };
  return (
    <>
      <Row>
        <Badge label={labelOf(app.status)} tone={toneOf(app.status)} />
        <Button small variant="secondary" icon="swap-vertical" title="Change status" onPress={() => { setStatus(app.status); setError(null); setOpen(true); }} />
      </Row>
      <Sheet visible={open} onClose={() => setOpen(false)} title="Change status">
        <SelectField label="Status" required value={status} options={APPLICATION_STATUSES.map((s) => ({ value: s, label: labelOf(s) }))} onChange={setStatus} />
        <TextField label="Note (optional)" value={note} onChangeText={setNote} multiline placeholder="What happened?" />
        {error ? <Text tone="danger">{error}</Text> : null}
        <Button title="Update status" loading={save.isPending} onPress={submit} />
      </Sheet>
    </>
  );
}

function Timeline({ id }: { id: string }) {
  const q = useQuery({ queryKey: ['applications', 'timeline', id], queryFn: () => api.get<{ items: ApplicationEvent[] }>(`/applications/${id}/timeline`) });
  const items = q.data?.items ?? [];
  return (
    <Stack gap={8}>
      <SectionHeader title="Timeline" />
      <Card>
        {q.isError ? <Text tone="danger">Could not load timeline.</Text> : null}
        {!items.length && !q.isLoading ? <Text tone="muted">Status changes will appear here.</Text> : null}
        <Stack gap={10}>
          {items.map((e) => (
            <Stack key={e.id} gap={2}>
              <Text weight="600">
                {e.fromStatus ? `${labelOf(e.fromStatus)} → ` : ''}
                {labelOf(e.toStatus ?? '')}
              </Text>
              {e.note ? <Text tone="muted">{e.note}</Text> : null}
              <Text variant="caption" tone="faint">
                {fmtDateTime(e.occurredAt)}
              </Text>
            </Stack>
          ))}
        </Stack>
      </Card>
    </Stack>
  );
}

export function ApplicationExtras({ item }: { item: Application }) {
  return (
    <Stack gap={18}>
      <StatusChanger app={item} />
      <LinkedList resource="interviews" title="Interviews" query={{ applicationId: item.id }} addLabel="Schedule interview" />
      <Timeline id={item.id} />
      <Documents applicationId={item.id} />
      <LinkedList resource="notes" title="Notes" query={{ applicationId: item.id }} addLabel="Add note" prefill={{ applicationId: item.id, companyId: item.companyId, category: 'company' }} />
    </Stack>
  );
}
