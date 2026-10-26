import type { CareInsights } from '@progressstack/shared';
import { useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { CareWaterInsights, CareEntry, CareInput, CareModule, CareReminder, CareSummary } from '@progressstack/shared';
import { api } from '@/core/api/client';
export type CareList<T> = { items: T[]; total: number; page: number; limit: number };
export function useCareSummary(from: string, to: string) { return useQuery({ queryKey: ['self-care', 'summary', from, to], queryFn: () => api.get<CareSummary>('/self-care/summary', { from, to }) }); }
export function useCareEntries(params: { module?: CareModule; kind: 'log' | 'item'; status?: string; from?: string; to?: string; q?: string; page?: number; limit?: number; all?: boolean }, enabled = true) { return useQuery({ enabled, queryKey: ['self-care', 'entries', params], queryFn: async () => {
    const { all, ...query } = params;
    const first = await api.get<CareList<CareEntry>>('/self-care/entries', query);
    if (!all) return first;
    const items = [...first.items];
    for (let page = first.page + 1; items.length < first.total; page++) {
      const next = await api.get<CareList<CareEntry>>('/self-care/entries', { ...query, page });
      if (!next.items.length) break;
      items.push(...next.items);
    }
    return { ...first, items };
  } }); }
export function useCareReminders(module?: CareModule) { return useQuery({ queryKey: ['self-care', 'reminders', module], queryFn: () => api.get<CareList<CareReminder>>('/self-care/reminders', { module, limit: 500 }) }); }
type Change = { action:'readingGoals'; id?:string; version?:number; data:CareInput } | { action: 'save'; id?: string; version?: number; data: CareInput | Partial<CareInput> } | { action: 'delete'; id: string } | { action: 'goal'; module: CareModule; target: number } | { action: 'reminder'; id?: string; data: Partial<CareReminder> & {version?:number} } | { action: 'deleteReminder'; id: string };
export function useCareMutation() {
  const qc = useQueryClient();
  // Retry identity only; account authentication and ownership remain server-side.
  const operation = useRef<{ payload: string; id: string } | null>(null);
  return useMutation({ mutationFn: async (change: Change) => {
    if(change.action==='readingGoals')return change.id?api.patch<CareEntry>('/self-care/entries/'+encodeURIComponent(change.id),{...change.data,version:change.version}):api.post<CareEntry>('/self-care/records',{operationId:'reading-book-goals',input:change.data});
    if (change.action === 'save') {
      if (change.id) {
        const cached = qc.getQueryData<CareEntry>(['self-care', 'entry', change.id]) ?? qc.getQueriesData<CareList<CareEntry>>({ queryKey: ['self-care', 'entries'] }).flatMap(([,value]) => value?.items ?? []).find(row => row.id === change.id);
        const version = change.version ?? ('updatedAt' in change.data ? change.data.updatedAt as number : cached?.updatedAt);
        const data = { ...change.data } as Partial<CareEntry>; delete data.id; delete data.userId; delete data.createdAt; delete data.updatedAt; delete data.usage;
        return api.patch<CareEntry>(`/self-care/entries/${encodeURIComponent(change.id)}`, { ...data, ...(version !== undefined ? { version } : {}) });
      }
      const payload = JSON.stringify(change.data);
      if (operation.current?.payload !== payload) operation.current = { payload, id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}` };
      return api.post<CareEntry>('/self-care/records', { operationId: operation.current.id, input: change.data });
    }
    if (change.action === 'delete') return api.del(`/self-care/entries/${change.id}`);
    if (change.action === 'goal') return api.put(`/self-care/goals/${change.module}`, { target: change.target });
    if (change.action === 'deleteReminder') return api.del(`/self-care/reminders/${change.id}`);
    if(change.id){const cached=qc.getQueryData<CareReminder>(['self-care','reminder',change.id])??qc.getQueriesData<CareList<CareReminder>>({queryKey:['self-care','reminders']}).flatMap(([,v])=>v?.items??[]).find(r=>r.id===change.id);return api.patch(`/self-care/reminders/${encodeURIComponent(change.id)}`,{...change.data,version:change.data.version??cached?.updatedAt});}
    if(change.data.module==='habits'){const payload=JSON.stringify(change.data);if(operation.current?.payload!==payload)operation.current={payload,id:`habit-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`};return api.post('/self-care/habits/reminders',{operationId:operation.current.id,input:change.data});}
    return api.post('/self-care/reminders', change.data);
  }, onSuccess: async () => { operation.current = null; await Promise.all([qc.invalidateQueries({ queryKey: ['self-care'] }), qc.invalidateQueries({ queryKey: ['schedule'] }), qc.invalidateQueries({ queryKey: ['calendar'] }), qc.invalidateQueries({ queryKey: ['/calendar'] })]); } });
}

export function useWaterInsights(from: string, to: string, enabled: boolean) {
  return useQuery({ queryKey: ['self-care', 'water-insights', from, to], queryFn: () => api.get<CareWaterInsights>('/self-care/water/insights', { from, to }), enabled });
}

export function useCareInsights(from: string, to: string) { return useQuery({ queryKey: ['self-care', 'insights', from, to], queryFn: () => api.get<CareInsights>('/self-care/insights', { from, to }) }); }
