import { useRouter } from 'expo-router';
import { useResourceList } from '../resources/hooks';
import { ListRow } from '../resources/ListRow';
import { resourceFor } from '../resources/lookup';
import { Button, Row, SectionHeader, Stack, Text } from '@/ui/primitives';
import { Skeleton } from '@/ui/states';

/** Compact list of related records (e.g. a company's applications) with add / see-all actions. */
export function LinkedList({ resource, query, title, limit = 5, addLabel, prefill }: { resource: string; query: Record<string, string>; title: string; limit?: number; addLabel?: string; prefill?: Record<string, unknown> }) {
  const router = useRouter();
  const config = resourceFor(resource);
  const list = useResourceList(config!, query);
  if (!config) return null;
  const items = list.data?.pages.flatMap((p) => p.items).slice(0, limit) ?? [];
  const total = list.data?.pages[0]?.total ?? 0;
  return (
    <Stack gap={8}>
      <SectionHeader
        title={`${title}${total ? ` (${total})` : ''}`}
        action={total > limit ? 'See all' : undefined}
        onAction={() => router.push({ pathname: '/r/[resource]', params: { resource, query: JSON.stringify(query) } })}
      />
      {list.isLoading ? <Skeleton height={64} /> : null}
      {list.isError ? <Text tone="danger">Could not load {title.toLowerCase()}.</Text> : null}
      {!list.isLoading && !items.length ? <Text tone="muted">Nothing yet.</Text> : null}
      {items.map((it: { id: string }) => (
        <ListRow key={it.id} view={config.row(it)} icon={config.icon} onPress={() => router.push(`/r/${resource}/${it.id}`)} />
      ))}
      {addLabel ? (
        <Row>
          <Button small variant="secondary" icon="add" title={addLabel} onPress={() => router.push({ pathname: '/r/[resource]/edit', params: { resource, prefill: JSON.stringify(prefill ?? query) } })} />
        </Row>
      ) : null}
    </Stack>
  );
}
