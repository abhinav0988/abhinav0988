import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api, ApiError } from '@/core/api/client';
import { useSession } from '@/core/auth/session';
import { todayIn } from '@/core/format';
import { useApiMutation } from '@/features/resources/hooks';
import { notify } from '@/ui/confirm';
import type { ActionInput, Conflicts, Insights, ItemsResponse, MissedResponse, PlansResponse, Recurrence, Report, Review, ScheduleItem, ScheduleSettings } from './types';

const live = { placeholderData: keepPreviousData } as const;

export const useScheduleItems = (from: string, to: string, filters: Record<string, string | undefined> = {}, enabled = true) =>
  useQuery({
    queryKey: ['schedule', 'items', from, to, filters],
    queryFn: () => api.get<ItemsResponse>('/schedule/items', { from, to, ...filters }),
    enabled,
    ...live,
  });
export const useMissed = () => useQuery({ queryKey: ['schedule', 'missed'], queryFn: () => api.get<MissedResponse>('/schedule/missed'), ...live });
export const useScheduleSettings = () => useQuery({ queryKey: ['schedule', 'settings'], queryFn: () => api.get<ScheduleSettings>('/schedule/settings') });
export const useRecurrences = () => useQuery({ queryKey: ['schedule', 'recurrences'], queryFn: () => api.get<{ items: Recurrence[] }>('/schedule/recurrences') });
export const usePlans = () => useQuery({ queryKey: ['schedule', 'plans'], queryFn: () => api.get<PlansResponse>('/schedule/plans'), ...live });
export const useInsights = () => useQuery({ queryKey: ['schedule', 'insights'], queryFn: () => api.get<Insights>('/schedule/insights'), ...live });
export const useReport = (period: 'week' | 'month', date: string) =>
  useQuery({ queryKey: ['schedule', 'report', period, date], queryFn: () => api.get<Report>('/schedule/report', { period, date }), ...live });
export const useReview = (date: string) => useQuery({ queryKey: ['schedule', 'review', date], queryFn: () => api.get<Review>('/schedule/review', { date }) });

export const checkConflicts = (body: { date: string; time: string; durationMin: number; excludeTaskId?: string | null }) => api.post<Conflicts>('/schedule/check', body);
export const weekendProposals = () => api.get<MissedResponse>('/schedule/missed', { weekendOnly: 1 });

/** "Today" in the account timezone plus the week start preference, as the website computes them. */
export function useScheduleClock() {
  const prefs = useSession((s) => s.preferences);
  return { today: todayIn(prefs?.timezone), weekStartsOn: (prefs?.weekStart === 'sunday' ? 0 : 1) as 0 | 1, timeFormat: prefs?.timeFormat ?? '12h' };
}

/** The API keeps one occurrence per recurring schedule per day; moving onto a taken day fails its unique index with a bare "Duplicate value". */
export const RECURRING_DAY_TAKEN = 'This recurring schedule already has a task on that day. Pick another date.';

export const useTaskAction = () =>
  useApiMutation(({ id, ...body }: ActionInput) =>
    api.post<ScheduleItem>(`/schedule/tasks/${id}/action`, body).catch((e: unknown) => {
      if (body.action === 'reschedule' && e instanceof ApiError && e.status === 409 && e.message === 'Duplicate value') throw new ApiError(409, RECURRING_DAY_TAKEN);
      throw e;
    }),
  );

export const useApplyRecovery = () =>
  useApiMutation(async (items: { taskId: string; date: string; time?: string | null }[]) => {
    const r = await api.post<{ applied: number; skipped: string[] }>('/schedule/recovery/apply', { items });
    notify(r.applied ? `Rescheduled ${r.applied} task${r.applied === 1 ? '' : 's'}` : 'Nothing to reschedule');
    return r;
  });

export const useSaveScheduleSettings = () => useApiMutation((s: ScheduleSettings) => api.put<ScheduleSettings>('/schedule/settings', s), { silent: true });

export const useDeleteRecurrence = () => useApiMutation(({ id, removeFuture }: { id: string; removeFuture: boolean }) => api.del(`/schedule/recurrences/${id}${removeFuture ? '?removeFuture=1' : ''}`));

export const useLinkTopicRange = () =>
  useApiMutation(async (id: string) => {
    const r = await api.post<{ linked: number }>(`/schedule/plans/topics/${id}/link-range`);
    notify(`Linked ${r.linked} task${r.linked === 1 ? '' : 's'}`);
    return r;
  });
