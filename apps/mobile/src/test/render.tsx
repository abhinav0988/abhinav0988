import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider } from '@/theme/ThemeProvider';

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };

/** Renders a screen with the real theme and a fresh React Query cache (no retries, no shared state between tests). */
export async function renderScreen(ui: ReactElement) {
  // Infinite gcTime: no cache-cleanup timers are scheduled, so Jest can exit after the run.
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { retry: false, gcTime: Infinity } } });
  return {
    client,
    ...(await render(
      <SafeAreaProvider initialMetrics={metrics}>
        <QueryClientProvider client={client}>
          <ThemeProvider>{ui}</ThemeProvider>
        </QueryClientProvider>
      </SafeAreaProvider>,
    )),
  };
}
