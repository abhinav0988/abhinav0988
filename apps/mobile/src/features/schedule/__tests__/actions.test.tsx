import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, screen, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { api, ApiError } from '@/core/api/client';
import { renderScreen } from '@/test/render';
import { notify } from '@/ui/confirm';
import { RECURRING_DAY_TAKEN, useTaskAction } from '../api';
import { TaskConflicts } from '../components';

jest.mock('@/core/api/client', () => {
  const actual = jest.requireActual('@/core/api/client');
  return { ...actual, api: { get: jest.fn(), post: jest.fn(), put: jest.fn(), patch: jest.fn(), del: jest.fn(), upload: jest.fn() } };
});
jest.mock('@/core/api/queryClient', () => ({ invalidateAll: jest.fn(() => Promise.resolve()), queryClient: { invalidateQueries: jest.fn() } }));
jest.mock('@/ui/confirm', () => ({ notify: jest.fn(), confirm: jest.fn() }));

const post = api.post as jest.Mock;

async function hook() {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false, gcTime: Infinity } } });
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  return (await renderHook(() => useTaskAction(), { wrapper })).result;
}

beforeEach(() => jest.clearAllMocks());

describe('useTaskAction', () => {
  it.each([
    [{ action: 'start' }],
    [{ action: 'pause' }],
    [{ action: 'resume' }],
    [{ action: 'complete' }],
    [{ action: 'reopen' }],
    [{ action: 'skip', reason: 'Office ran late' }],
    [{ action: 'reschedule', date: '2026-10-13', time: '07:00' }],
    [{ action: 'notes', notes: 'Leftmost prefix' }],
  ])('posts %o to the task action route', async (body) => {
    post.mockResolvedValueOnce({ id: 't1' });
    const result = await hook();
    await act(() => result.current.mutateAsync({ id: 't1', ...body }));
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(post).toHaveBeenCalledWith('/schedule/tasks/t1/action', body);
  });

  it('explains the one-occurrence-per-day rule when a recurring task is moved onto a taken day', async () => {
    post.mockRejectedValueOnce(new ApiError(409, 'Duplicate value'));
    const result = await hook();
    await act(async () => {
      await expect(result.current.mutateAsync({ id: 't1', action: 'reschedule', date: '2026-10-13', time: null })).rejects.toThrow(RECURRING_DAY_TAKEN);
    });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(notify).toHaveBeenCalledWith('Could not save', RECURRING_DAY_TAKEN);
  });

  it('keeps the server message for other conflicts', async () => {
    post.mockRejectedValueOnce(new ApiError(409, 'Reopen the task before rescheduling it'));
    const result = await hook();
    await act(async () => {
      await expect(result.current.mutateAsync({ id: 't1', action: 'reschedule', date: '2026-10-13', time: null })).rejects.toThrow('Reopen the task before rescheduling it');
    });
    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});

describe('TaskConflicts', () => {
  it('checks the picked slot and lists what it overlaps', async () => {
    post.mockResolvedValueOnce({ template: 'weekday', conflicts: [{ kind: 'office', label: 'Office and commute' }] });
    await renderScreen(<TaskConflicts values={{ dueDate: '2026-10-12', dueTime: '14:00', durationMin: '' }} id="t1" />);
    expect(await screen.findByText('This slot overlaps your Working day routine:')).toBeTruthy();
    expect(screen.getByText('• Office and commute')).toBeTruthy();
    expect(post).toHaveBeenCalledWith('/schedule/check', { date: '2026-10-12', time: '14:00', durationMin: 30, excludeTaskId: 't1' });
  });

  it('does not check until a start time is picked', async () => {
    await renderScreen(<TaskConflicts values={{ dueDate: '2026-10-12', dueTime: '', durationMin: 45 }} />);
    await new Promise((r) => setTimeout(r, 350));
    expect(post).not.toHaveBeenCalled();
  });
});
