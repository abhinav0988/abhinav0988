import { useLocalSearchParams } from 'expo-router';
import { getResource } from '@/features/resources/registry';
import { ResourceDetailScreen } from '@/features/resources/ResourceDetailScreen';
import { NotFound } from '@/ui/states';

export default function ResourceDetailRoute() {
  const { resource, id } = useLocalSearchParams<{ resource: string; id: string }>();
  const config = getResource(resource);
  if (!config || !id) return <NotFound />;
  return <ResourceDetailScreen config={config} id={id} />;
}
