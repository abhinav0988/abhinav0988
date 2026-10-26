import {Platform} from 'react-native';
import * as Notifications from 'expo-notifications';
import { useSession } from '@/core/auth/session';
import {api} from '@/core/api/client';
import { syncDeviceReminders, requestCareNotificationPermission, useDeviceReminderState } from '../notifications';

jest.mock('expo-notifications', () => ({
  setNotificationChannelAsync:jest.fn(), requestPermissionsAsync:jest.fn(), AndroidImportance:{DEFAULT:3},
  getPermissionsAsync: jest.fn(), getAllScheduledNotificationsAsync: jest.fn(),
  cancelScheduledNotificationAsync: jest.fn(), scheduleNotificationAsync: jest.fn(),
  SchedulableTriggerInputTypes: { DATE: 'date' },
}));
jest.mock('@/core/api/client',()=>({...jest.requireActual('@/core/api/client'),api:{get:jest.fn()}}));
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

it('registers the unchanged server plan immediately after granting notification permission',async()=>{
 Object.defineProperty(Platform,'OS',{configurable:true,value:'android'});
 (Notifications.requestPermissionsAsync as jest.Mock).mockResolvedValue({granted:true});
 (api.get as jest.Mock).mockResolvedValue({items:[item]});
 expect(await requestCareNotificationPermission()).toBe(true);
 expect(schedule).toHaveBeenCalledWith(expect.objectContaining({identifier:item.id}));
});
it('reports a scheduling failure and recovers by reconciling the same plan',async()=>{

 schedule.mockRejectedValueOnce(new Error('Synthetic OS scheduling failure'));
 await expect(syncDeviceReminders({items:[item]},'qa-user')).rejects.toThrow('Synthetic OS scheduling failure');
 expect(useDeviceReminderState.getState()).toMatchObject({state:'error',error:'Synthetic OS scheduling failure'});
 await syncDeviceReminders({items:[item]},'qa-user');
 expect(useDeviceReminderState.getState().state).toBe('scheduled');
});
it('reports OS cancellation failure without claiming synchronization',async()=>{
 scheduled.mockResolvedValue([{identifier:'care:obsolete'}]);cancel.mockRejectedValueOnce(new Error('Synthetic OS cancellation failure'));
 await expect(syncDeviceReminders({items:[]},'qa-user')).rejects.toThrow('Synthetic OS cancellation failure');
 expect(useDeviceReminderState.getState().state).toBe('error');
});
it('restores future OS registrations on restart even if Expo retains the stored identifier',async()=>{scheduled.mockResolvedValue([{identifier:item.id}]);await syncDeviceReminders({items:[item]},'qa-user',true);expect(schedule).toHaveBeenCalledTimes(1);expect(schedule).toHaveBeenCalledWith(expect.objectContaining({identifier:item.id}));});

it('counts only actual registrations when the plan includes elapsed grace-period occurrences',async()=>{
 const elapsed={...item,id:'care:elapsed',at:Date.now()-60000};
 await syncDeviceReminders({items:[elapsed,item]},'qa-user');
 expect(useDeviceReminderState.getState()).toMatchObject({state:'scheduled',count:1});
 scheduled.mockResolvedValue([{identifier:elapsed.id}]);
 await syncDeviceReminders({items:[elapsed]},'qa-user',true);
 expect(useDeviceReminderState.getState()).toMatchObject({state:'scheduled',count:1});
 expect(schedule).toHaveBeenCalledTimes(1);
});

it('clears obsolete success counts if cancellation fails after a previous successful sync',async()=>{
 await syncDeviceReminders({items:[item]},'qa-user');
 scheduled.mockResolvedValue([{identifier:item.id}]);cancel.mockRejectedValueOnce(new Error('Cancellation failed'));
 await expect(syncDeviceReminders({items:[]},'qa-user')).rejects.toThrow('Cancellation failed');
 expect(useDeviceReminderState.getState()).toMatchObject({state:'error',count:0,lastSync:0});
});
