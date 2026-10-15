import { useLocalSearchParams } from 'expo-router';
import { getResource } from '@/features/resources/registry';
import { ResourceFormScreen } from '@/features/resources/ResourceFormScreen';
import { parseJsonParam } from '@/features/resources/params';
import { NotFound } from '@/ui/states';

export default function ResourceEditRoute() {
  const { resource, id, prefill } = useLocalSearchParams<{ resource: string; id?: string; prefill?: string }>();
  const config = getResource(resource);
  if (!config || (!id && config.canCreate === false)) return <NotFound />;
  return <ResourceFormScreen config={config} id={id} prefill={parseJsonParam(prefill)} />;
}
