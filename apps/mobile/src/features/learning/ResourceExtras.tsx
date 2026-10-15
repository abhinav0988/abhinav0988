import { labelOf, type ListResponse, type Resource } from '@progressstack/shared';
import { useState } from 'react';
import { Linking } from 'react-native';
import { api } from '@/core/api/client';
import { useGet } from '@/core/api/useGet';
import { notify } from '@/ui/confirm';
import { SelectField } from '@/ui/fields';
import { Button, Card, SectionHeader, Stack, Text } from '@/ui/primitives';
import { space } from '@/theme/tokens';
import { StatStrip } from '../common/StatStrip';
import { useApiMutation } from '../resources/hooks';

interface ResourceStats {
  total: number;
  byCategory: Record<string, number>;
}

export function ResourceSummary() {
  return (
    <StatStrip<ResourceStats>
      path="/resources/stats"
      testID="summary-resources"
      cards={(d) => [
        { label: 'All resources', value: d.total, icon: 'library-outline' },
        ...Object.entries(d.byCategory)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 3)
          .map(([category, n]) => ({ label: labelOf(category), value: n })),
      ]}
    />
  );
}

/** Links the resource to an existing study topic, or creates a topic from it (same as the website drawer). */
export function ResourceExtras({ item }: { item: Resource }) {
  const [topicId, setTopicId] = useState('');
  const topics = useGet<ListResponse<{ id: string; name: string }>>('/study-topics', { limit: 500, sort: 'name', dir: 'asc' });
  const add = useApiMutation((body: { topicId?: string }) => api.post<{ name: string }>(`/resources/${item.id}/add-to-study-plan`, body));
  const options = (topics.data?.items ?? []).map((t) => ({ value: t.id, label: t.name }));

  return (
    <Stack gap={space.md}>
      {item.url ? <Button title="Open link" icon="open-outline" onPress={() => Linking.openURL(item.url!)} /> : null}
      <SectionHeader title="Add to study plan" />
      <Card>
        <Stack gap={space.sm}>
          <SelectField
            label="Study topic"
            value={topicId}
            options={options}
            onChange={setTopicId}
            placeholder={topics.isLoading ? 'Loading…' : 'Create a new topic from this resource'}
            hint={topics.isError ? 'Could not load topics' : 'Leave empty to create a new topic.'}
            testID="study-plan-topic"
          />
          <Button
            testID="study-plan-add"
            title={topicId ? 'Link to topic' : 'Create study topic'}
            icon="school-outline"
            loading={add.isPending}
            onPress={() => add.mutate(topicId ? { topicId } : {}, { onSuccess: (t) => notify('Added to study plan', `Linked to study topic "${t.name}".`) })}
          />
          {topicId && !item.url ? (
            <Text variant="caption" tone="muted">
              This resource has no URL, so linking it will not change the selected topic.
            </Text>
          ) : null}
        </Stack>
      </Card>
    </Stack>
  );
}
