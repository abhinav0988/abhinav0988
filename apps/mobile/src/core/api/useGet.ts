import { useQuery, type UseQueryOptions } from '@tanstack/react-query';
import { api, type Query } from './client';

/** GET query keyed by path + params, for the non-CRUD endpoints (dashboard, analytics, schedule, salary...). */
export function useGet<T>(path: string, query?: Query, options: Omit<UseQueryOptions<T>, 'queryKey' | 'queryFn'> = {}) {
  return useQuery<T>({
    queryKey: query ? [path, query] : [path],
    queryFn: () => api.get<T>(path, query),
    ...options,
  });
}
