import type { ListResponse } from '@progressstack/shared';
import { useInfiniteQuery, useMutation, useQuery } from '@tanstack/react-query';
import { api, describeError, type Query } from '@/core/api/client';
import { notify } from '@/ui/confirm';
import { invalidateAll, queryClient } from '@/core/api/queryClient';
import type { ResourceConfig } from './types';

const PAGE_SIZE = 50;

export const keys = {
  all: (key: string) => [key] as const,
  list: (key: string, params: Query) => [key, 'list', params] as const,
  item: (key: string, id: string) => [key, 'item', id] as const,
};

export function useResourceList<T>(config: ResourceConfig<T>, params: Query = {}) {
  const query = { ...config.listQuery, ...params };
  return useInfiniteQuery({
    queryKey: keys.list(config.key, query),
    initialPageParam: 1,
    queryFn: ({ pageParam }) => api.get<ListResponse<T>>(config.endpoint, { ...query, page: pageParam, limit: PAGE_SIZE }),
    getNextPageParam: (last) => (last.page * last.limit < last.total ? last.page + 1 : undefined),
  });
}

/** All items of a resource (first 500), for relation pickers and small lookups. */
export function useResourceOptions<T>(config: ResourceConfig<T> | undefined, enabled = true) {
  return useQuery({
    queryKey: config ? [config.key, 'options'] : ['none'],
    enabled: !!config && enabled,
    queryFn: () => api.get<ListResponse<T>>(config!.endpoint, { ...config!.listQuery, limit: 500 }),
    staleTime: 60_000,
  });
}

export function useResourceItem<T>(config: ResourceConfig<T>, id: string | undefined) {
  return useQuery({
    queryKey: keys.item(config.key, id ?? ''),
    enabled: !!id,
    queryFn: () => (config.fetchItem ? config.fetchItem(id!) : api.get<T>(`${config.endpoint}/${id}`)),
  });
}

export function useSaveResource<T>(config: ResourceConfig<T>, id?: string) {
  return useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      id ? api.patch<T>(`${config.endpoint}/${id}`, { ...payload, ...(config.key === 'study-topics' ? { version: queryClient.getQueryData<{updatedAt?: number}>(keys.item(config.key, id))?.updatedAt } : {}) }) : api.post<T>(config.endpoint, payload),
    onSuccess: async (saved) => {
      config.onSaved?.(saved, id ? 'edit' : 'create');
      if (id) queryClient.setQueryData(keys.item(config.key, id), saved);
      await invalidateAll();
    },
  });
}

export function useDeleteResource<T>(config: ResourceConfig<T>) {
  return useMutation({
    mutationFn: (id: string) => api.del(config.deletePath ? config.deletePath(id) : `${config.endpoint}/${id}`),
    onSuccess: (_r, id) => {
      queryClient.removeQueries({ queryKey: keys.item(config.key, id) });
      return invalidateAll();
    },
  });
}

/**
 * Generic mutation that refreshes every cached view afterwards (used by custom actions).
 * Failures surface as an alert unless the caller handles them (`silent`).
 */
export function useApiMutation<I, O = unknown>(fn: (input: I) => Promise<O>, { silent = false }: { silent?: boolean } = {}) {
  return useMutation({
    mutationFn: fn,
    onSuccess: () => invalidateAll(),
    onError: (e) => {
      if (!silent) notify('Could not save', describeError(e));
    },
  });
}
