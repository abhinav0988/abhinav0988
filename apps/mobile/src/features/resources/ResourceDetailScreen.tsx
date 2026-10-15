import type { ListResponse } from '@progressstack/shared';
import { Stack, useRouter } from 'expo-router';
import { Linking, View } from 'react-native';
import { fmtDate, fmtDateTime, fmtTime, labelOf } from '@/core/format';
import { space } from '@/theme/tokens';
import { confirm, notify } from '@/ui/confirm';
import { Card, Divider, IconButton, Row, Stack as VStack, Text } from '@/ui/primitives';
import { Screen } from '@/ui/Screen';
import { QueryView } from '@/ui/states';
import { enumOptions, isEmpty } from './form';
import { useDeleteResource, useResourceItem, useResourceOptions } from './hooks';
import { resourceFor } from './lookup';
import type { FieldDef, ResourceConfig } from './types';

const WEEKDAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function RelationValue({ field, id }: { field: FieldDef; id: string }) {
  const source = field.relation ? resourceFor(field.relation) : undefined;
  const q = useResourceOptions(source);
  const item = (q.data as ListResponse<Record<string, unknown>> | undefined)?.items.find((i) => i.id === id);
  const router = useRouter();
  const label = item && source ? source.row(item).title : q.isLoading ? 'Loading…' : 'Linked item';
  return (
    <Text tone="primary" weight="600" onPress={source ? () => router.push(`/r/${source.key}/${id}`) : undefined} accessibilityRole="link">
      {label}
    </Text>
  );
}

export function formatValue(field: FieldDef, raw: unknown): string {
  if (isEmpty(raw)) return '';
  switch (field.type) {
    case 'select': {
      const opt = enumOptions(field.options ?? []).find((o) => o.value === raw);
      return opt?.label ?? labelOf(String(raw));
    }
    case 'date':
      return fmtDate(String(raw));
    case 'time':
      return fmtTime(String(raw));
    case 'datetime':
      return fmtDateTime(Number(raw));
    case 'switch':
      return raw ? 'Yes' : 'No';
    case 'tags':
    case 'list':
      return (raw as string[]).join(', ');
    case 'weekdays':
      return (raw as number[]).map((d) => WEEKDAY[d]).join(', ');
    default:
      return String(raw);
  }
}

export function FieldList({ config, item: raw }: { config: ResourceConfig; item: Record<string, unknown> }) {
  const item = (config.toForm ? config.toForm(raw) : raw) as Record<string, unknown>;
  const rows = config.fields.filter((f) => !f.hideInDetail && !isEmpty(item[f.name]) && (!f.visible || f.visible(item)));
  if (!rows.length) return null;
  return (
    <Card>
      <VStack gap={space.md}>
        {rows.map((f, i) => (
          <View key={f.name} style={{ gap: 2 }}>
            {i > 0 ? <Divider /> : null}
            <Text variant="caption" tone="muted" style={{ marginTop: i > 0 ? space.sm : 0 }}>
              {f.label}
            </Text>
            {f.type === 'relation' ? (
              <RelationValue field={f} id={String(item[f.name])} />
            ) : f.type === 'url' ? (
              <Text tone="primary" accessibilityRole="link" onPress={() => Linking.openURL(String(item[f.name]))}>
                {String(item[f.name])}
              </Text>
            ) : (
              <Text selectable>{formatValue(f, item[f.name])}</Text>
            )}
          </View>
        ))}
      </VStack>
    </Card>
  );
}

export function ResourceDetailScreen({ config, id }: { config: ResourceConfig; id: string }) {
  const router = useRouter();
  const query = useResourceItem<Record<string, unknown>>(config, id);
  const del = useDeleteResource(config);
  const onDelete = async () => {
    const ok = await confirm(`Delete ${config.singular.toLowerCase()}?`, query.data && config.deleteMessage ? config.deleteMessage(query.data) : 'This cannot be undone.');
    if (!ok) return;
    try {
      await del.mutateAsync(id);
      router.back();
    } catch (e) {
      notify('Could not delete', e instanceof Error ? e.message : undefined);
    }
  };
  const item = query.data;
  return (
    <Screen onRefresh={() => query.refetch()}>
      <Stack.Screen
        options={{
          title: item ? (config.heading ? config.heading(item) : config.row(item).title) : config.singular,
          headerRight: () =>
            item ? (
              <Row gap={0}>
                <IconButton testID="detail-edit" icon="create-outline" label={`Edit ${config.singular}`} onPress={() => router.push({ pathname: '/r/[resource]/edit', params: { resource: config.key, id } })} />
                {config.canDelete === false ? null : <IconButton testID="detail-delete" icon="trash-outline" label={`Delete ${config.singular}`} onPress={onDelete} />}
              </Row>
            ) : null,
        }}
      />
      <QueryView query={query}>
        {(data) => {
          const view = config.row(data);
          return (
            <VStack>
              {config.DetailBody ? (
                <config.DetailBody item={data} />
              ) : (
                <>
                  <View style={{ gap: 4 }}>
                    <Text variant="heading">{view.title}</Text>
                    {view.subtitle ? <Text tone="muted">{view.subtitle}</Text> : null}
                  </View>
                  <FieldList config={config} item={data} />
                </>
              )}
              {config.DetailExtras ? <config.DetailExtras item={data} /> : null}
            </VStack>
          );
        }}
      </QueryView>
    </Screen>
  );
}
