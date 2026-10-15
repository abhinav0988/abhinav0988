import type { DocumentFile } from '@progressstack/shared';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '@/core/api/client';
import { fileForm, MAX_UPLOAD_BYTES, openStoredFile, pickFile } from '@/core/files';
import { useApiMutation } from '../resources/hooks';
import { confirm, notify } from '@/ui/confirm';
import { Button, Card, IconButton, Row, SectionHeader, Stack, Text } from '@/ui/primitives';

/** Documents attached to an application or interview (resume, JD, offer letter…). */
export function Documents({ applicationId, interviewId }: { applicationId?: string; interviewId?: string }) {
  const params = applicationId ? { applicationId } : { interviewId: interviewId! };
  const q = useQuery({ queryKey: ['documents', params], queryFn: () => api.get<{ items: DocumentFile[] }>('/documents', params) });
  const [busy, setBusy] = useState(false);
  const upload = useApiMutation((form: FormData) => api.upload<DocumentFile>('/documents', form), { silent: true });
  const remove = useApiMutation((id: string) => api.del(`/documents/${id}`));

  const onUpload = async () => {
    const file = await pickFile();
    if (!file) return;
    if (file.size && file.size > MAX_UPLOAD_BYTES) return notify('File too large', 'Documents must be 10 MB or smaller.');
    try {
      await upload.mutateAsync(fileForm(file, { ...params, kind: 'other' }));
    } catch (e) {
      notify('Upload failed', e instanceof Error ? e.message : undefined);
    }
  };
  const onOpen = async (d: DocumentFile) => {
    setBusy(true);
    try {
      await openStoredFile(d.r2Key);
    } catch (e) {
      notify('Could not open file', e instanceof Error ? e.message : undefined);
    } finally {
      setBusy(false);
    }
  };
  const onDelete = async (d: DocumentFile) => {
    if (!(await confirm('Delete document?', d.fileName))) return;
    remove.mutate(d.id);
  };
  const items = q.data?.items ?? [];
  return (
    <Stack gap={8}>
      <SectionHeader title={`Documents${items.length ? ` (${items.length})` : ''}`} />
      {q.isError ? <Text tone="danger">Could not load documents.</Text> : null}
      {items.map((d) => (
        <Card key={d.id} style={{ paddingVertical: 4 }}>
          <Row>
            <Text style={{ flex: 1 }} numberOfLines={1} onPress={() => onOpen(d)} accessibilityRole="link">
              {d.fileName}
            </Text>
            <Text variant="caption" tone="faint">
              {d.size ? `${Math.max(1, Math.round(d.size / 1024))} KB` : ''}
            </Text>
            <IconButton icon="open-outline" label={`Open ${d.fileName}`} onPress={() => onOpen(d)} />
            <IconButton icon="trash-outline" label={`Delete ${d.fileName}`} onPress={() => onDelete(d)} />
          </Row>
        </Card>
      ))}
      <Row>
        <Button small variant="secondary" icon="cloud-upload-outline" title="Attach document" loading={upload.isPending || busy} onPress={onUpload} />
      </Row>
      <Text variant="caption" tone="faint">
        PDF, Word, text or image · up to 10 MB
      </Text>
    </Stack>
  );
}
