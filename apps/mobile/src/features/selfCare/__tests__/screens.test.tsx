import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { api } from '@/core/api/client';
import { renderScreen } from '@/test/render';
import { CareDashboard, CareEdit } from '../screens';

jest.mock('@/core/api/client', () => ({ ...jest.requireActual('@/core/api/client'), api: { get: jest.fn(), post: jest.fn(), put: jest.fn(), patch: jest.fn(), del: jest.fn(), upload: jest.fn() } }));
jest.mock('@/core/api/queryClient', () => ({ queryClient: { clear: jest.fn(), invalidateQueries: jest.fn() } }));
const params = jest.requireMock('expo-router').useLocalSearchParams;
const router = jest.requireMock('expo-router').__router;
const get = api.get as jest.Mock;
const post = api.post as jest.Mock;
beforeEach(() => {
  jest.clearAllMocks();
  params.mockReturnValue({ module: 'water' });
  get.mockImplementation((path: string, query: Record<string, string>) => {
    if (path === '/self-care/insights') return Promise.resolve({ ...query, stats: [], measurements: [], categories: [], habitStreaks: [] });
    if (path === '/self-care/water/insights') return Promise.resolve({ ...query, days: 1, totalMl: 750, averageMl: 750, goalMl: 2500, daysAtGoal: 0, bestDayMl: 750, distribution: [{ period: 'Morning', totalMl: 750 }] });
    if (path === '/self-care/summary') return Promise.resolve({ ...query, days: 1, daily: [{ module: 'water', date: query.to, total: 750, completed: 3, planned: 0 }], goals: [{ module: 'water', target: 2500 }], nutrition: { protein: 0, carbs: 0, fat: 0, fiber: 0 }, inventory: [] });
    return Promise.resolve({ items: [], total: 0, page: 1, limit: 25 });
  });
  post.mockResolvedValue({ id: 'new-log' });
});
it('renders server totals and submits quick water logs to the shared API', async () => {
  await renderScreen(<CareDashboard />);
  expect((await screen.findAllByText('750 ml')).length).toBeGreaterThan(0);
  await fireEvent.press(screen.getByText('+ 250 ml'));
  await waitFor(() => expect(post).toHaveBeenCalledWith('/self-care/records', expect.objectContaining({ operationId: expect.any(String), input: expect.objectContaining({ module: 'water', amount: 250, status: 'completed' }) })));
});
it('validates required fields before saving and preserves numeric quantities', async () => {
  await renderScreen(<CareEdit />);
  await fireEvent.press(screen.getByText('Save'));
  expect(post).not.toHaveBeenCalled();
  await fireEvent.changeText(screen.getByLabelText(/Name/), 'Morning water');
  await fireEvent.changeText(screen.getByLabelText('Amount (ml)'), '500');
  await fireEvent.press(screen.getByText('Save'));
  await waitFor(() => expect(post).toHaveBeenCalledWith('/self-care/records', expect.objectContaining({ input: expect.objectContaining({ title: 'Morning water', amount: 500 }) })));
  await waitFor(() => expect(router.back).toHaveBeenCalled());
});
it('shows a retryable server error instead of fake progress', async () => {
  get.mockRejectedValue(new Error('Network unavailable'));
  await renderScreen(<CareDashboard />);
  expect(await screen.findByText('Network unavailable')).toBeTruthy();
  expect(screen.queryByText('750 ml')).toBeNull();
});
it('shows only explicitly recorded health measurements in category insights', async () => {
  params.mockReturnValue({ module: 'health' });
  const original = get.getMockImplementation()!;
  get.mockImplementation((path: string, query: Record<string, string>) => path === '/self-care/entries' && query.kind === 'log' ? Promise.resolve({ items: [{ id: 'health-measurement', module: 'health', kind: 'log', title: 'Recorded weight', date: '2026-10-16', time: '09:00', status: 'completed', details: { weight: 69 } }], total: 1, page: 1, limit: 500 }) : original(path, query));
  await renderScreen(<CareDashboard />);
  expect(await screen.findByText('69 kg')).toBeTruthy();
  expect(screen.getByText('Blood Pressure')).toBeTruthy();
  expect(screen.queryByText('120 / 80')).toBeNull();
  expect(screen.queryByText('Overall health score')).toBeNull();
});
it('overview uses the canonical study log form and exposes all eight quick logs', async () => {
  params.mockReturnValue({});
  await renderScreen(<CareDashboard />);
  await screen.findByText('Quick Log');
  for (const label of ['Water', 'Meal', 'Workout', 'Medicine', 'Skincare', 'Sleep', 'Reading', 'Study']) {
    expect(screen.getAllByLabelText(`Log ${label}`).length).toBeGreaterThan(0);
  }
  await fireEvent.press(screen.getAllByLabelText('Log Study')[0]);
  expect(router.push).toHaveBeenCalledWith({ pathname: '/r/[resource]/edit', params: { resource: 'daily-logs' } });
});
