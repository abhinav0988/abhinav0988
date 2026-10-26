import { useEffect, useState, useRef } from 'react';
import {create} from 'zustand';
import { AppState, Platform } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { useSession } from '@/core/auth/session';
import { api } from '@/core/api/client';
import { webLinkToHref } from '@/core/navigation';
import { queryClient } from '@/core/api/queryClient';

type Plan = { items: { id: string; reminderId: string; title: string; at: number; link: string }[] };
export const useDeviceReminderState=create<{state:'unknown'|'syncing'|'scheduled'|'blocked'|'error';error:string;count:number;lastSync:number}>(()=>({state:'unknown',error:'',count:0,lastSync:0}));
let queue: Promise<void> = Promise.resolve();
const prefix = 'care:';
export function syncDeviceReminders(plan: Plan, userId: string | null, restore = false) {
  queue = queue.catch(() => {}).then(async () => {
    const activeUser = useSession.getState().user?.id ?? null;
    if (activeUser !== userId) return;
    useDeviceReminderState.setState({state:'syncing',error:''});
    const permitted = userId && (await Notifications.getPermissionsAsync()).granted;
    const expected = new Map((permitted ? plan.items : []).map(item => [item.id, item]));
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    for (const item of scheduled) if (item.identifier.startsWith(prefix) && !expected.has(item.identifier)) await Notifications.cancelScheduledNotificationAsync(item.identifier);
    const present = new Set(scheduled.map(item => item.identifier));
    let registered = 0;
    for (const item of expected.values()) {
      if (useSession.getState().user?.id !== userId) break;
      // A grace-period occurrence may remain pending, but cannot be newly
      // scheduled in the past. Count registrations rather than server plan rows.
      if (present.has(item.id) && (!restore || item.at <= Date.now())) { registered++; continue; }
      if (item.at <= Date.now()) continue;
      await Notifications.scheduleNotificationAsync({ identifier: item.id,
        content: { title: item.title, body: 'Your ProgressStack reminder', data: { link: item.link, reminderId: item.reminderId, userId }, categoryIdentifier: 'self-care' },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(item.at), channelId: 'self-care' },
      });
      registered++;
    }
    if((useSession.getState().user?.id??null)===userId)useDeviceReminderState.setState({state:permitted?'scheduled':'blocked',error:'',count:registered,lastSync:Date.now()});
  }).catch(error=>{useDeviceReminderState.setState({state:'error',count:0,lastSync:0,error:error instanceof Error?error.message:'Android notification synchronization failed'});throw error;});
  return queue;
}
export async function requestCareNotificationPermission() {
  if (Platform.OS !== 'android') return false;
  await Notifications.setNotificationChannelAsync('self-care', { name: 'Self-Care reminders', importance: Notifications.AndroidImportance.DEFAULT });
  const permission = await Notifications.requestPermissionsAsync();
  const userId = useSession.getState().user?.id ?? null;
  if (userId) {
    // The plan can remain structurally identical after permission changes, so
    // invalidation alone need not re-run the data-dependent scheduling effect.
    const plan = await api.get<Plan>('/self-care/notification-plan');
    await syncDeviceReminders(plan, userId, true);
  }
  await queryClient.invalidateQueries({ queryKey: ['self-care', 'notification-plan'] });
  return permission.granted;
}
export function useCareNotifications() {
  const status = useSession(s => s.status); const userId = useSession(s => s.user?.id ?? null);
  const restoredUser=useRef<string|null|undefined>(undefined);
  const [foreground, setForeground] = useState(true);
  const plan = useQuery({ queryKey: ['self-care', 'notification-plan', userId], queryFn: () => api.get<Plan>('/self-care/notification-plan'), enabled: status === 'signedIn' && Boolean(userId) && Platform.OS === 'android', refetchInterval: foreground ? 60000 : false });
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const listener = AppState.addEventListener('change', state => { setForeground(state === 'active'); if (state === 'active') void queryClient.invalidateQueries({ queryKey: ['self-care', 'notification-plan'] }); });
    return () => listener.remove();
  }, []);
  useEffect(() => {
    if (Platform.OS !== 'android' || status === 'loading') return;
    // Never request permission on launch: users opt in from reminder settings.
    if (status !== 'signedIn') void syncDeviceReminders({ items: [] }, null).catch(() => {});
    else if (plan.data) void syncDeviceReminders(plan.data, userId,restoredUser.current!==userId).then(()=>{restoredUser.current=userId;}).catch(() => {});
  }, [plan.data, plan.dataUpdatedAt, userId, status]);
  useEffect(()=>{if(plan.error)useDeviceReminderState.setState({state:'error',error:'Reminder plan could not be refreshed. Saved preferences may differ from Android alarms.'});},[plan.error]);
  useEffect(() => {
    if (Platform.OS !== 'android' || status !== 'signedIn' || !userId) return;
    Notifications.setNotificationHandler({ handleNotification: async () => ({ shouldPlaySound: false, shouldSetBadge: false, shouldShowBanner: true, shouldShowList: true }) });
    void Notifications.setNotificationChannelAsync('self-care', { name: 'Self-Care reminders', importance: Notifications.AndroidImportance.DEFAULT });
    void Notifications.setNotificationCategoryAsync('self-care', [{ identifier: 'snooze', buttonTitle: 'Snooze 10 minutes', options: { opensAppToForeground: true } }]);
    const handle = async (response: Notifications.NotificationResponse) => {
      const data = response.notification.request.content.data;
      if (!data) return;
      if (data.userId !== userId) return;
      if (response.actionIdentifier === 'snooze' && typeof data.reminderId === 'string') {
        await api.post(`/self-care/reminders/${encodeURIComponent(data.reminderId)}/snooze`, { minutes: 10 });
        await queryClient.invalidateQueries({ queryKey: ['self-care'] });
      }
      const href = webLinkToHref(typeof data.link === 'string' ? data.link : null);
      if (href) router.push(href);
      await Notifications.clearLastNotificationResponseAsync();
    };
    const pending=new Set<string>();
    const dispatch=(response:Notifications.NotificationResponse)=>{
      const key=response.notification.request.identifier+':'+response.notification.date+':'+response.actionIdentifier;
      if(pending.has(key))return;pending.add(key);
      void handle(response).catch(error=>{useDeviceReminderState.setState({state:'error',error:'Notification action failed: '+(error instanceof Error?error.message:String(error))});}).finally(()=>pending.delete(key));
    };
    const last = Notifications.getLastNotificationResponse();
    if (last) dispatch(last);
    const listener = Notifications.addNotificationResponseReceivedListener(dispatch);
    // A response can reach native before the JavaScript listener after restart.
    // Re-read it when the activity resumes; clearing on success prevents replay.
    const resume=AppState.addEventListener('change',state=>{if(state==='active'){const response=Notifications.getLastNotificationResponse();if(response)dispatch(response);}});
    return () => {listener.remove();resume.remove();};
  }, [status, userId]);
}

export async function reconcileCareNotifications(){const userId=useSession.getState().user?.id??null;const plan=userId?await api.get<Plan>('/self-care/notification-plan'):{items:[]};return syncDeviceReminders(plan,userId,true);}
