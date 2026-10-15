import { screen } from '@testing-library/react-native';
import type { ComponentType } from 'react';
import { Alert } from 'react-native';
import { api, ApiError } from '@/core/api/client';
import '@/features/resources/registry';
import { renderScreen } from '@/test/render';

jest.mock('@/core/api/client', () => {
  const actual = jest.requireActual('@/core/api/client');
  return { ...actual, api: { get: jest.fn(), post: jest.fn(), put: jest.fn(), patch: jest.fn(), del: jest.fn(), upload: jest.fn() } };
});

// Node built-ins, typed locally: the app's tsconfig deliberately has no Node types.
const { readdirSync, statSync } = jest.requireActual('fs') as { readdirSync: (p: string) => string[]; statSync: (p: string) => { isDirectory: () => boolean } };
const { join, relative } = jest.requireActual('path') as { join: (...p: string[]) => string; relative: (from: string, to: string) => string };
declare const __dirname: string;

const APP = join(__dirname, '..');
function routeFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return name === '__tests__' ? [] : routeFiles(full);
    return name.endsWith('.tsx') && !name.startsWith('_layout') ? [full] : [];
  });
}
const ROUTES = routeFiles(APP).map((f) => relative(APP, f));

// Params for dynamic segments: a real resource key and a placeholder id.
const params = jest.requireMock('expo-router').useLocalSearchParams as jest.Mock;

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  params.mockReturnValue({ resource: 'tasks', id: 'missing-id' });
});

it('finds the route files', () => {
  expect(ROUTES.length).toBeGreaterThan(40);
});

describe.each(ROUTES)('%s', (file) => {
  // requireActual loads the screen itself; its imports still receive the mocks above.
  const load = async () => jest.requireActual<{ default: ComponentType }>(join(APP, file)).default;

  it('mounts while data is loading', async () => {
    (api.get as jest.Mock).mockReturnValue(new Promise(() => {}));
    const Screen = await load();
    await renderScreen(<Screen />);
    expect(screen.toJSON()).not.toBeUndefined();
  });

  it('survives an API failure', async () => {
    (api.get as jest.Mock).mockRejectedValue(new ApiError(500, 'Server unavailable'));
    const Screen = await load();
    await renderScreen(<Screen />);
    // Let the rejected queries settle and the error state render.
    await new Promise((r) => setTimeout(r, 0));
    expect(screen.toJSON()).not.toBeUndefined();
  });
});
