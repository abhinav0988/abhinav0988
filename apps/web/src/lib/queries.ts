import { keepPreviousData, useMutation, useQuery, useQueryClient, type QueryKey } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { ListResponse } from '@progressstack/shared';
import { api } from './api';

export type ListParams = Record<string, string | number | boolean | undefined | null>;

/** Dashboard-style aggregates depend on almost every entity, so writes refresh them too. */
const DERIVED_KEYS = ['dashboard', 'analytics', 'calendar', 'activities', 'stats', 'profile-summary', 'tags', 'schedule', 'learning-course', 'learning-reviews'];

export function useInvalidate() {
  const qc = useQueryClient();
  return (...roots: string[]) => {
    for (const root of [...roots, ...DERIVED_KEYS]) qc.invalidateQueries({ queryKey: [root] });
  };
}

/**
 * Standard hooks for a REST resource served by the generic CRUD router.
 * `related` lists other resource roots whose data changes when this one does.
 */
export function createResource<T extends { id: string }>(path: string, related: string[] = []) {
  const root = path.replace(/^\//, '');

  function useList(params: ListParams = {}, options: { enabled?: boolean } = {}) {
    return useQuery({
      queryKey: [root, 'list', params],
      queryFn: () => api.get<ListResponse<T>>(path, params),
      placeholderData: keepPreviousData,
      enabled: options.enabled,
    });
  }

  function useItem(id: string | null | undefined) {
    return useQuery({
      queryKey: [root, 'item', id],
      queryFn: () => api.get<T>(`${path}/${id}`),
      enabled: Boolean(id),
    });
  }

  function useSave(opts: { silent?: boolean } = {}) {
    const invalidate = useInvalidate();
    return useMutation({
      mutationFn: ({ id, data }: { id?: string; data: Record<string, unknown> }) =>
        id ? api.patch<T>(`${path}/${id}`, data) : api.post<T>(path, data),
      onSuccess: (_row, vars) => {
        invalidate(root, ...related);
        if (!opts.silent) toast.success(vars.id ? 'Saved' : 'Created');
      },
      onError: (e: Error) => toast.error(e.message),
    });
  }

  function useRemove() {
    const invalidate = useInvalidate();
    return useMutation({
      mutationFn: (id: string) => api.del(`${path}/${id}`),
      onSuccess: () => {
        invalidate(root, ...related);
        toast.success('Deleted');
      },
      onError: (e: Error) => toast.error(e.message),
    });
  }

  return { root, path, useList, useItem, useSave, useRemove };
}

export function useApiQuery<T>(key: QueryKey, path: string, params?: ListParams, enabled = true) {
  return useQuery({
    queryKey: [...key, params ?? {}],
    queryFn: () => api.get<T>(path, params),
    placeholderData: keepPreviousData,
    enabled,
  });
}
