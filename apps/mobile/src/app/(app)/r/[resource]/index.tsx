import { useLocalSearchParams } from 'expo-router';
import { getResource } from '@/features/resources/registry';
import { ResourceListScreen } from '@/features/resources/ResourceListScreen';
import { parseJsonParam } from '@/features/resources/params';
import { NotFound } from '@/ui/states';

export default function ResourceListRoute() {
  const { resource, query } = useLocalSearchParams<{ resource: string; query?: string }>();
  const config = getResource(resource);
  if (!config) return <NotFound />;
  return <ResourceListScreen key={`${resource}:${query ?? ''}`} config={config} fixedQuery={parseJsonParam<Record<string, string>>(query)} />;
}
