import type { CareInsights } from '@progressstack/shared';
import { useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { CareWaterInsights, CareEntry, CareInput, CareModule, CareReminder, CareSummary } from '@progressstack/shared';
import { api } from '@/core/api/client';
export type CareList<T> = { items: T[]; total: number; page: number; limit: number };
export function useCareSummary(from: string, to: string) { return useQuery({ queryKey: ['self-care', 'summary', from, to], queryFn: () => api.get<CareSummary>('/self-care/summary', { from, to }) }); }
export function useCareEntries(params: { module?: CareModule; kind: 'log' | 'item'; status?: string; from?: string; to?: string; q?: string; page?: number; limit?: number }, enabled = true) { return useQuery({ enabled, queryKey: ['self-care', 'entries', params], queryFn: () => api.get<CareList<CareEntry>>('/self-care/entries', params) }); }
export function useCareReminders(module?: CareModule) { return useQuery({ queryKey: ['self-care', 'reminders', module], queryFn: () => api.get<CareList<CareReminder>>('/self-care/reminders', { module, limit: 500 }) }); }
type Change = { action: 'save'; id?: string; data: CareInput | Partial<CareInput> } | { action: 'delete'; id: string } | { action: 'goal'; module: CareModule; target: number } | { action: 'reminder'; id?: string; data: Partial<CareReminder> } | { action: 'deleteReminder'; id: string };
export function useCareMutation() {
  const qc = useQueryClient();
  // Retry identity only; account authentication and ownership remain server-side.
  const operation = useRef<{ payload: string; id: string } | null>(null);
  return useMutation({ mutationFn: async (change: Change) => {
    if (change.action === 'save') {
      if (change.id) return api.patch<CareEntry>(`/self-care/entries/${encodeURIComponent(change.id)}`, change.data);
      const payload = JSON.stringify(change.data);
      if (operation.current?.payload !== payload) operation.current = { payload, id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}` };
      return api.post<CareEntry>('/self-care/records', { operationId: operation.current.id, input: change.data });
    }
    if (change.action === 'delete') return api.del(`/self-care/entries/${change.id}`);
    if (change.action === 'goal') return api.put(`/self-care/goals/${change.module}`, { target: change.target });
    if (change.action === 'deleteReminder') return api.del(`/self-care/reminders/${change.id}`);
    return change.id ? api.patch(`/self-care/reminders/${change.id}`, change.data) : api.post('/self-care/reminders', change.data);
  }, onSuccess: async () => { operation.current = null; await Promise.all([qc.invalidateQueries({ queryKey: ['self-care'] }), qc.invalidateQueries({ queryKey: ['schedule'] }), qc.invalidateQueries({ queryKey: ['calendar'] }), qc.invalidateQueries({ queryKey: ['/calendar'] })]); } });
}

export function useWaterInsights(from: string, to: string, enabled: boolean) {
  return useQuery({ queryKey: ['self-care', 'water-insights', from, to], queryFn: () => api.get<CareWaterInsights>('/self-care/water/insights', { from, to }), enabled });
}

export function useCareInsights(from: string, to: string) { return useQuery({ queryKey: ['self-care', 'insights', from, to], queryFn: () => api.get<CareInsights>('/self-care/insights', { from, to }) }); }
