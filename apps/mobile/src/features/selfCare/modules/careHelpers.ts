import { CARE, careEntrySchema, type CareInput, type CareModule } from '@progressstack/shared';
import { todayIn } from '@/core/format';
import { useSession } from '@/core/auth/session';

export const careToday = () => todayIn(useSession.getState().preferences?.timezone);
export const careTimezone = () => useSession.getState().preferences?.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
export const careNow = () =>
  new Intl.DateTimeFormat('en-GB', {
    timeZone: careTimezone(),
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(new Date());

export function base(module: CareModule, kind: 'log' | 'item' = 'log'): CareInput {
  return {
    module,
    kind,
    repeat: 'none',
    title: '',
    date: careToday(),
    time: careNow(),
    amount: module === 'water' ? 250 : 1,
    status: kind === 'item' ? 'active' : module === 'appointments' ? 'planned' : 'completed',
    parentId: null,
    notes: '',
    details: {},
    fileKey: null,
    fileName: null,
  };
}

export function waterLog(amount: number): CareInput {
  return { ...base('water'), title: 'Water', amount };
}

export { CARE, careEntrySchema };
