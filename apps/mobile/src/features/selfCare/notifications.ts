import { useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { useSession } from '@/core/auth/session';
import { api } from '@/core/api/client';
import { webLinkToHref } from '@/core/navigation';
import { queryClient } from '@/core/api/queryClient';

type Plan = { items: { id: string; reminderId: string; title: string; at: number; link: string }[] };
let queue: Promise<void> = Promise.resolve();
const prefix = 'care:';
export function syncDeviceReminders(plan: Plan, userId: string | null) {
  queue = queue.catch(() => {}).then(async () => {
    const activeUser = useSession.getState().user?.id ?? null;
    if (activeUser !== userId) return;
    const permitted = userId && (await Notifications.getPermissionsAsync()).granted;
    const expected = new Map((permitted ? plan.items : []).map(item => [item.id, item]));
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    for (const item of scheduled) if (item.identifier.startsWith(prefix) && !expected.has(item.identifier)) await Notifications.cancelScheduledNotificationAsync(item.identifier);
    const present = new Set(scheduled.map(item => item.identifier));
    for (const item of expected.values()) {
      if (useSession.getState().user?.id !== userId) break;
      if (present.has(item.id) || item.at <= Date.now()) continue;
      await Notifications.scheduleNotificationAsync({ identifier: item.id,
        content: { title: item.title, body: 'Your ProgressStack reminder', data: { link: item.link, reminderId: item.reminderId, userId }, categoryIdentifier: 'self-care' },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(item.at), channelId: 'self-care' },
      });
    }
  });
  return queue;
}
export async function requestCareNotificationPermission() {
  if (Platform.OS !== 'android') return false;
  await Notifications.setNotificationChannelAsync('self-care', { name: 'Self-Care reminders', importance: Notifications.AndroidImportance.DEFAULT });
  const permission = await Notifications.requestPermissionsAsync();
  await queryClient.invalidateQueries({ queryKey: ['self-care', 'notification-plan'] });
  return permission.granted;
}
export function useCareNotifications() {
  const status = useSession(s => s.status); const userId = useSession(s => s.user?.id ?? null);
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
    else if (plan.data) void syncDeviceReminders(plan.data, userId).catch(() => {});
  }, [plan.data, userId, status]);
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
    const last = Notifications.getLastNotificationResponse();
    if (last) void handle(last).catch(() => {});
    const listener = Notifications.addNotificationResponseReceivedListener(response => { void handle(response).catch(() => {}); });
    return () => listener.remove();
  }, [status, userId]);
}
