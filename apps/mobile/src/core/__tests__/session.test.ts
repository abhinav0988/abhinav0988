import { api, ApiError } from '../api/client';
import { queryClient } from '../api/queryClient';
import { useSession } from '../auth/session';
import { tokenStore } from '../auth/tokenStore';
import { clearFileCache } from '../files';

jest.mock('../api/client', () => {
  const actual = jest.requireActual('../api/client');
  return { ...actual, api: { get: jest.fn(), post: jest.fn() } };
});
jest.mock('../api/queryClient', () => ({ queryClient: { clear: jest.fn() } }));
jest.mock('../auth/tokenStore', () => ({ tokenStore: { get: jest.fn(), set: jest.fn(), clear: jest.fn() } }));
jest.mock('../files', () => ({ clearFileCache: jest.fn() }));

const user = { id: 'u1', name: 'Synthetic User', email: 'user@example.test' };

beforeEach(() => {
  jest.clearAllMocks();
  useSession.setState({ status: 'signedIn', user: user as never, preferences: null, notice: null });
});

function expectLocalDataCleared() {
  expect(tokenStore.clear).toHaveBeenCalled();
  expect(queryClient.clear).toHaveBeenCalled();
  expect(clearFileCache).toHaveBeenCalled();
  expect(useSession.getState()).toMatchObject({ status: 'signedOut', user: null, preferences: null });
}

describe('session', () => {
  it('revokes the server session and clears token, cache and files on logout', async () => {
    (api.post as jest.Mock).mockResolvedValue({ ok: true });
    await useSession.getState().logout();
    expect(api.post).toHaveBeenCalledWith('/auth/logout');
    expectLocalDataCleared();
  });

  it('still clears local data when the logout request fails', async () => {
    (api.post as jest.Mock).mockRejectedValue(new ApiError(0, 'Network error'));
    await useSession.getState().logout();
    expectLocalDataCleared();
  });

  it('signs out with a notice when the stored token is rejected', async () => {
    (tokenStore.get as jest.Mock).mockResolvedValue('stored-token');
    (api.get as jest.Mock).mockRejectedValue(new ApiError(401, 'Unauthorized'));
    await useSession.getState().bootstrap();
    expectLocalDataCleared();
    expect(useSession.getState().notice).toMatch(/session ended/);
  });

  it('keeps the session when offline at start-up', async () => {
    (tokenStore.get as jest.Mock).mockResolvedValue('stored-token');
    (api.get as jest.Mock).mockRejectedValue(new ApiError(0, 'Network error'));
    await useSession.getState().bootstrap();
    expect(tokenStore.clear).not.toHaveBeenCalled();
    expect(useSession.getState().status).toBe('signedIn');
  });

  it('refuses a login response without a mobile token', async () => {
    useSession.setState({ status: 'signedOut' });
    (api.post as jest.Mock).mockResolvedValue({ user });
    await expect(useSession.getState().login({ email: 'user@example.test', password: 'x' } as never)).rejects.toThrow(/mobile session/);
    expect(tokenStore.set).not.toHaveBeenCalled();
  });
});
