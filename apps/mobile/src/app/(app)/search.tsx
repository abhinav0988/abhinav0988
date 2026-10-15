import { IllustratedHeader } from '@/ui/IllustratedHeader';
import type { SearchHit } from '@progressstack/shared';
import { Stack as RouterStack, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { labelOf } from '@/core/format';
import { useGet } from '@/core/api/useGet';
import { entityHref } from '@/core/navigation';
import { useDebounced } from '@/core/useDebounced';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space, TOUCH } from '@/theme/tokens';
import { Badge, Card, Icon, Row, Text } from '@/ui/primitives';
import { Screen } from '@/ui/Screen';
import { EmptyState, ErrorState, LoadingState } from '@/ui/states';

/** Global search over the server's per-user search index (`GET /search?q=`, 2+ characters, top 20). */
export default function Search() {
  const router = useRouter();
  const { colors } = useTheme();
  const [text, setText] = useState('');
  const q = useDebounced(text.trim(), 300);
  const res = useGet<{ items: SearchHit[] }>('/search', { q }, { enabled: q.length >= 2 });

  return (
    <Screen testID="search-screen">
      <IllustratedHeader title="Search" category="resources" />
      <RouterStack.Screen options={{ title: 'Search' }} />
      <Row style={{ borderWidth: 1, borderColor: colors.input, borderRadius: radius.md, paddingHorizontal: space.md, backgroundColor: colors.card, minHeight: TOUCH }}>
        <Icon name="search" />
        <TextInput
          testID="search-input"
          autoFocus
          value={text}
          onChangeText={setText}
          placeholder="Companies, applications, notes, topics…"
          placeholderTextColor={colors.textFaint}
          accessibilityLabel="Search everything"
          returnKeyType="search"
          style={{ flex: 1, color: colors.text, fontSize: 16, paddingVertical: space.sm }}
        />
        {text ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Clear search" onPress={() => setText('')} hitSlop={12}>
            <Icon name="close-circle" />
          </Pressable>
        ) : null}
      </Row>
      {q.length < 2 ? (
        <EmptyState icon="search-outline" title="Search everything" body="Type at least 2 characters to search across your job search, study, notes and growth records." />
      ) : res.isError ? (
        <ErrorState error={res.error} onRetry={() => res.refetch()} />
      ) : !res.data ? (
        <LoadingState rows={3} />
      ) : !res.data.items.length ? (
        <EmptyState icon="file-tray-outline" title="No results" body={`Nothing matched "${q}".`} />
      ) : (
        res.data.items.map((h) => {
          const href = entityHref(h.entityType, h.entityId);
          return (
            <Card key={`${h.entityType}-${h.entityId}`} onPress={href ? () => router.push(href) : undefined} accessibilityLabel={`${h.title}, ${labelOf(h.entityType)}`}>
              <Row style={{ alignItems: 'flex-start' }}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text weight="600" numberOfLines={2}>
                    {h.title}
                  </Text>
                  {h.snippet ? (
                    <Text variant="caption" tone="muted" numberOfLines={2}>
                      {h.snippet}
                    </Text>
                  ) : null}
                </View>
                <Badge label={labelOf(h.entityType)} />
              </Row>
            </Card>
          );
        })
      )}
    </Screen>
  );
}
