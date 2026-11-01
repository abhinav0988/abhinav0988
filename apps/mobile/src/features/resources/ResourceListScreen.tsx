import { Stack, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, RefreshControl, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IllustratedHeader } from '@/ui/IllustratedHeader';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space, TOUCH } from '@/theme/tokens';
import { Chip, Fab, Icon, Row } from '@/ui/primitives';
import { EmptyState, ErrorState, LoadingState } from '@/ui/states';
import { useDebounced } from '@/core/useDebounced';
import { useResourceList } from './hooks';
import { ListRow } from './ListRow';
import type { ResourceConfig } from './types';

export function ResourceListScreen({ config, fixedQuery, headerShown = true }: { config: ResourceConfig; fixedQuery?: Record<string, string>; headerShown?: boolean }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const [search, setSearch] = useState('');
  const q = useDebounced(search.trim(), 350);
  const [filters, setFilters] = useState<Record<string, string>>({});
  const params = useMemo(() => ({ ...fixedQuery, ...filters, q: q || undefined }), [fixedQuery, filters, q]);
  const list = useResourceList(config, params);
  const items = list.data?.pages.flatMap((p) => p.items) ?? [];
  const total = list.data?.pages[0]?.total ?? 0;
  const filtered = Object.values(filters).some(Boolean) || !!q;

  const Summary = fixedQuery ? undefined : config.ListSummary;
  const header = (
    <View style={{ gap: space.sm, paddingBottom: space.sm }}>
      {!fixedQuery ? <IllustratedHeader title={config.title} category={config.key} /> : null}
      {Summary ? <Summary /> : null}
      {config.searchable !== false ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, paddingHorizontal: space.md, minHeight: TOUCH }}>
          <Icon name="search" size={18} />
          <TextInput
            testID="list-search"
            value={search}
            onChangeText={setSearch}
            placeholder={`Search ${config.title.toLowerCase()}`}
            placeholderTextColor={colors.textFaint}
            accessibilityLabel={`Search ${config.title}`}
            style={{ flex: 1, color: colors.text, fontSize: 15 }}
          />
        </View>
      ) : null}
      {config.filters?.map((f) => (
        <ScrollView key={f.param} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
          <Chip label={`All ${f.label.toLowerCase()}`} selected={!filters[f.param]} onPress={() => setFilters((s) => ({ ...s, [f.param]: '' }))} />
          {f.options.map((o) => (
            <Chip key={o.value} label={o.label} selected={filters[f.param] === o.value} onPress={() => setFilters((s) => ({ ...s, [f.param]: s[f.param] === o.value ? '' : o.value }))} />
          ))}
        </ScrollView>
      ))}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {headerShown ? <Stack.Screen options={{ title: total ? `${config.title} (${total})` : config.title }} /> : null}
      <FlatList
        testID={`list-${config.key}`}
        data={items}
        keyExtractor={(it: { id: string }) => it.id}
        contentContainerStyle={{ padding: space.lg, gap: space.md, paddingBottom: Math.max(insets.bottom, 8) + 88 }}
        ListHeaderComponent={header}
        renderItem={({ item }) => <ListRow view={config.row(item)} icon={config.icon} onPress={() =>
            router.push(config.noDetail ? { pathname: '/r/[resource]/edit', params: { resource: config.key, id: item.id } } : `/r/${config.key}/${item.id}`)
          } testID={`row-${item.id}`} />}
        ListEmptyComponent={
          list.isLoading ? (
            <LoadingState rows={3} />
          ) : list.isError ? (
            <ErrorState error={list.error} onRetry={() => list.refetch()} />
          ) : filtered ? (
            <EmptyState icon="search-outline" title="No results found" body="Try a different search or clear the filters." />
          ) : (
            <EmptyState
              category={config.key}
              icon={config.icon}
              title={config.empty.title}
              body={config.empty.body}
              // FAB already provides create — omit duplicate CTA so it cannot be covered by the FAB.
              actionLabel={undefined}
              onAction={undefined}
            />
          )
        }
        onEndReachedThreshold={0.4}
        onEndReached={() => list.hasNextPage && !list.isFetchingNextPage && list.fetchNextPage()}
        refreshControl={<RefreshControl refreshing={list.isRefetching && !list.isFetchingNextPage} onRefresh={() => list.refetch()} tintColor={colors.primary} colors={[colors.primary]} />}
        ListFooterComponent={list.isFetchingNextPage ? <Row style={{ justifyContent: 'center' }}><LoadingState rows={1} /></Row> : null}
      />
      {config.canCreate === false ? null : (
        <Fab
          testID="fab-add"
          label={`Add ${config.singular.toLowerCase()}`}
          onPress={() => router.push({ pathname: '/r/[resource]/edit', params: { resource: config.key, ...(fixedQuery ? { prefill: JSON.stringify(fixedQuery) } : {}) } })}
        />
      )}
    </View>
  );
}
