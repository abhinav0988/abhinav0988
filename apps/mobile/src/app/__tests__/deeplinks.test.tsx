import type { ReactNode } from 'react';
import { Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider } from '@/theme/ThemeProvider';

// These tests drive the real router, not the screen-level mock from jest.setup.js.
jest.unmock('expo-router');

const { Slot, Stack, router } = jest.requireActual<typeof import('expo-router')>('expo-router');
const { act, cleanup, fireEvent, renderRouter } = jest.requireActual<typeof import('expo-router/testing-library')>('expo-router/testing-library');
const AppLayout = jest.requireActual<typeof import('../(app)/_layout')>('../(app)/_layout');
const UnmatchedRoute = jest.requireActual<typeof import('../+not-found')>('../+not-found').default;

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const wrapper = ({ children }: { children: ReactNode }) => (
  <SafeAreaProvider initialMetrics={metrics}>
    <ThemeProvider>{children}</ThemeProvider>
  </SafeAreaProvider>
);

function routes(appLayout: object = AppLayout) {
  return {
    _layout: () => <Stack screenOptions={{ headerShown: false }} />,
    '(app)/_layout': appLayout,
    '(app)/(tabs)/_layout': () => <Slot />,
    '(app)/(tabs)/index': () => <Text>Dashboard</Text>,
    '(app)/r/[resource]/index': () => <Text>Resource list</Text>,
    '+not-found': UnmatchedRoute,
  };
}

describe('deep links', () => {
  afterEach(async () => {
    await cleanup();
  });

  it('a link that cold-starts the app keeps the dashboard underneath, so Back works', async () => {
    const screen = await renderRouter(routes(), { initialUrl: '/r/tasks', wrapper });
    expect(await screen.findByText('Resource list')).toBeTruthy();
    expect(router.canGoBack()).toBe(true);
    await act(async () => router.back());
    expect(await screen.findByText('Dashboard')).toBeTruthy();
  });

  it('without the initial route the linked screen would be alone in the stack (control)', async () => {
    const screen = await renderRouter(routes({ default: AppLayout.default }), { initialUrl: '/r/tasks', wrapper });
    expect(await screen.findByText('Resource list')).toBeTruthy();
    expect(router.canGoBack()).toBe(false);
  });

  it('an unknown path shows the not-found screen, and its button returns to the dashboard', async () => {
    const screen = await renderRouter(routes(), { initialUrl: '/this-route-does-not-exist', wrapper });
    expect(await screen.findByText('Page not found')).toBeTruthy();
    expect(screen.queryByText(/Sitemap/)).toBeNull();
    await fireEvent.press(screen.getByText('Back to dashboard'));
    expect(await screen.findByText('Dashboard')).toBeTruthy();
  });

  it('a link received while running replaces nothing it should not: Back returns to the previous screen', async () => {
    const screen = await renderRouter(routes(), { initialUrl: '/', wrapper });
    expect(await screen.findByText('Dashboard')).toBeTruthy();
    await act(async () => router.push('/r/companies'));
    expect(await screen.findByText('Resource list')).toBeTruthy();
    await act(async () => router.back());
    expect(await screen.findByText('Dashboard')).toBeTruthy();
  });
});
