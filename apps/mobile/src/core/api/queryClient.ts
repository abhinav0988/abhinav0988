import NetInfo from '@react-native-community/netinfo';
import { focusManager, onlineManager, QueryClient } from '@tanstack/react-query';
import { AppState, type AppStateStatus } from 'react-native';
import { ApiError } from './client';

/**
 * Server state lives only in memory. Personal data (salary, journal, notes) is deliberately not
 * persisted to disk; while offline, already-loaded screens stay readable and writes are paused
 * by TanStack Query until the connection returns.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: 30 * 60_000,
      retry: (count, error) => {
        if (error instanceof ApiError && error.status >= 400 && error.status < 500) return false;
        return count < 2;
      },
    },
    mutations: { retry: false },
  },
});

let wired = false;
/** Connects TanStack Query to NetInfo (online/offline) and AppState (refetch on resume). */
export function wireQueryEnvironment() {
  if (wired) return;
  wired = true;
  onlineManager.setEventListener((setOnline) =>
    NetInfo.addEventListener((state) => setOnline(state.isConnected !== false && state.isInternetReachable !== false)),
  );
  AppState.addEventListener('change', (status: AppStateStatus) => focusManager.setFocused(status === 'active'));
}

/**
 * Cross-module counters (dashboard, schedule, analytics, goals) derive from many tables, so a
 * write anywhere marks every cached query stale. Only queries on screen refetch immediately.
 */
export function invalidateAll() {
  return queryClient.invalidateQueries();
}
