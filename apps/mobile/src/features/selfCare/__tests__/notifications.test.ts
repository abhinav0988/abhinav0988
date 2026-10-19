import * as Notifications from 'expo-notifications';
import { useSession } from '@/core/auth/session';
import { syncDeviceReminders } from '../notifications';

jest.mock('expo-notifications', () => ({
  getPermissionsAsync: jest.fn(), getAllScheduledNotificationsAsync: jest.fn(),
  cancelScheduledNotificationAsync: jest.fn(), scheduleNotificationAsync: jest.fn(),
  SchedulableTriggerInputTypes: { DATE: 'date' },
}));
jest.mock('@/core/api/queryClient', () => ({ queryClient: { invalidateQueries: jest.fn() } }));
const permission = Notifications.getPermissionsAsync as jest.Mock;
const scheduled = Notifications.getAllScheduledNotificationsAsync as jest.Mock;
const cancel = Notifications.cancelScheduledNotificationAsync as jest.Mock;
const schedule = Notifications.scheduleNotificationAsync as jest.Mock;
beforeEach(() => {
  jest.clearAllMocks();
  useSession.setState({ user: { id: 'qa-user' } as NonNullable<ReturnType<typeof useSession.getState>['user']> });
  permission.mockResolvedValue({ granted: true }); scheduled.mockResolvedValue([]);
  cancel.mockResolvedValue(undefined); schedule.mockResolvedValue('care:qa');
});
const item = { id: 'care:qa:1', reminderId: 'qa-rule', at: Date.now()+3600000, title: 'QA reminder', link: '/self-care/water?view=reminders' };
it('schedules a future plan and does not duplicate already scheduled identifiers', async () => {
  await syncDeviceReminders({ items: [item] }, 'qa-user');
  expect(schedule).toHaveBeenCalledWith(expect.objectContaining({ identifier: item.id, content: expect.objectContaining({ data: expect.objectContaining({ userId: 'qa-user' }) }) }));
  scheduled.mockResolvedValue([{ identifier: item.id }]);
  await syncDeviceReminders({ items: [item] }, 'qa-user');
  expect(schedule).toHaveBeenCalledTimes(1);
});
it('cancels changed or deleted reminders while preserving other notification categories', async () => {
  scheduled.mockResolvedValue([{ identifier: 'care:old' }, { identifier: 'task:existing' }]);
  await syncDeviceReminders({ items: [item] }, 'qa-user');
  expect(cancel).toHaveBeenCalledWith('care:old');
  expect(cancel).not.toHaveBeenCalledWith('task:existing');
  expect(schedule).toHaveBeenCalledTimes(1);
});
it('permission denial removes queued care reminders and schedules nothing', async () => {
  permission.mockResolvedValue({ granted: false });
  scheduled.mockResolvedValue([{ identifier: item.id }]);
  await syncDeviceReminders({ items: [item] }, 'qa-user');
  expect(cancel).toHaveBeenCalledWith(item.id);
  expect(schedule).not.toHaveBeenCalled();
});
it('rejects stale-account plans and clears care reminders on logout', async () => {
  await syncDeviceReminders({ items: [item] }, 'another-account');
  expect(scheduled).not.toHaveBeenCalled();
  useSession.setState({ user: null });
  scheduled.mockResolvedValue([{ identifier: item.id }]);
  await syncDeviceReminders({ items: [] }, null);
  expect(cancel).toHaveBeenCalledWith(item.id);
});
it('serializes rapid refreshes and ignores past notification times', async () => {
  scheduled.mockResolvedValueOnce([]).mockResolvedValueOnce([{ identifier: item.id }]);
  await Promise.all([syncDeviceReminders({ items: [item] }, 'qa-user'), syncDeviceReminders({ items: [item] }, 'qa-user')]);
  expect(schedule).toHaveBeenCalledTimes(1);
  await syncDeviceReminders({ items: [{ ...item, id: 'care:past', at: Date.now()-1000 }] }, 'qa-user');
  expect(schedule).toHaveBeenCalledTimes(1);
});
