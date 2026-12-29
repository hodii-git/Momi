// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
import { useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { useNotices } from './notices';
import { dayKey } from './history';
import { DAY } from './store';

// Show them even while MOMI is open
Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});

/** Usage warnings come from the watcher service, which runs while MOMI is closed. */
const WATCHED = (id: string) => id === 'limit' || id === 'near' || id.includes('.');
const WEEKLY = ['referee', 'reminder'];

/** Sends every other in-app notification to the phone too, once a day (or once a week for gentle nudges). */
export function usePush() {
  const notices = useNotices();
  const ids = notices.map((n) => n.id).join();
  useEffect(() => {
    (async () => {
      if (!(await Notifications.getPermissionsAsync()).granted) return;
      const sent: Record<string, number> = JSON.parse((await AsyncStorage.getItem('momi.pushed')) || '{}');
      const now = Date.now();
      for (const n of notices) {
        if (WATCHED(n.id)) continue;
        const last = sent[n.id] || 0;
        if (WEEKLY.includes(n.id) ? now - last < 7 * DAY : last && dayKey(new Date(last)) === dayKey(new Date(now))) continue;
        sent[n.id] = now;
        await Notifications.scheduleNotificationAsync({ identifier: `notice-${n.id}`, content: { title: n.title, body: n.body, data: { go: n.go, ...(n.page ? { page: n.page } : {}) } }, trigger: null });
      }
      await AsyncStorage.setItem('momi.pushed', JSON.stringify(sent));
    })().catch(() => {});
  }, [ids]);
}
