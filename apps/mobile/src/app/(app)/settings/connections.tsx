import { useQueryClient } from '@tanstack/react-query';
import { Stack as RouterStack } from 'expo-router';
import { View } from 'react-native';
import { api, describeError } from '@/core/api/client';
import { useGet } from '@/core/api/useGet';
import { fmtDateTime } from '@/core/format';
import type { Connection } from '@/features/settings/api';
import { useApiMutation } from '@/features/resources/hooks';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { confirm, notify } from '@/ui/confirm';
import { Badge, Button, Card, Divider, Row, Stack, Text } from '@/ui/primitives';
import { Screen } from '@/ui/Screen';
import { ErrorState, LoadingState } from '@/ui/states';

const PROVIDERS = [
  { provider: 'google', name: 'Google', mark: 'G' },
  { provider: 'github', name: 'GitHub', mark: 'GH' },
];

/**
 * Listing and disconnecting work through the API. Connecting uses the website's cookie-based
 * OAuth redirect, which the app does not reuse, so new connections are made on the website.
 */
export default function ConnectionSettings() {
  const { colors } = useTheme();
  const qc = useQueryClient();
  const providers = useGet<Record<string, boolean>>('/auth/oauth/providers');
  const connections = useGet<{ items: Connection[] }>('/me/connections');
  const disconnect = useApiMutation((p: string) => api.del(`/me/connections/${p}`), { silent: true });
  const linked = new Map(connections.data?.items.map((c) => [c.provider, c]));

  const onDisconnect = async (name: string, provider: string) => {
    if (!(await confirm(`Disconnect ${name}?`, 'Make sure you can still sign in with your password or another connected account.', 'Disconnect'))) return;
    try {
      await disconnect.mutateAsync(provider);
      await qc.invalidateQueries({ queryKey: ['/me/connections'] });
      notify('Disconnected');
    } catch (e) {
      notify('Could not disconnect', describeError(e));
    }
  };

  return (
    <Screen testID="connection-settings" onRefresh={() => connections.refetch()}>
      <RouterStack.Screen options={{ title: 'Connected accounts' }} />
      {connections.isError ? (
        <ErrorState error={connections.error} onRetry={() => connections.refetch()} />
      ) : !connections.data ? (
        <LoadingState rows={2} />
      ) : (
        <Card>
          <Stack gap={0}>
            {PROVIDERS.map((p, i) => {
              const c = linked.get(p.provider);
              return (
                <View key={p.provider}>
                  {i ? <Divider /> : null}
                  <Row gap={space.md} style={{ paddingVertical: space.md }}>
                    <View style={{ width: 40, height: 40, borderRadius: radius.md, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
                      <Text weight="700" tone="primary">
                        {p.mark}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text weight="600">{p.name}</Text>
                      <Text variant="caption" tone="muted">
                        {c ? `Connected${c.createdAt ? ` ${fmtDateTime(c.createdAt)}` : ''}` : providers.data?.[p.provider] === false ? 'Not enabled on this server' : 'Not connected'}
                      </Text>
                    </View>
                    {c ? (
                      <Button small variant="ghost" title="Disconnect" disabled={disconnect.isPending} onPress={() => onDisconnect(p.name, p.provider)} testID={`disconnect-${p.provider}`} />
                    ) : (
                      <Badge label="Website" />
                    )}
                  </Row>
                </View>
              );
            })}
          </Stack>
        </Card>
      )}
      <Text variant="caption" tone="muted">
        To connect Google or GitHub, open Settings › Connected Accounts on the ProgressStack website. Signing in to the app with Google or GitHub is not available yet; use your email and password.
      </Text>
    </Screen>
  );
}
