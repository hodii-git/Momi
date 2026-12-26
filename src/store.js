import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';

const KEY = 'momi.v1';
export const DAY = 86400000;
export const TRIAL_DAYS = 7;

// One document, shaped so it can be sent to a database later. synced=false means it has changes to send.
export const fresh = () => ({
  userId: `local-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
  updatedAt: Date.now(), synced: false, onboarded: false, step: 0,
  profile: { name: '', age: '', gender: '', country: '', occupation: '' },
  habits: { hours: 4, checks: '', hardness: '', times: [], goals: [] },
  apps: [], limit: 120, referee: { email: '', relationship: 'Friend' }, trialStart: 0, lastSeen: 0,
});
export async function load() {
  const raw = await AsyncStorage.getItem(KEY);
  return raw ? { ...fresh(), ...JSON.parse(raw) } : fresh();
}
export const save = (data) => AsyncStorage.setItem(KEY, JSON.stringify(data));

export const trialEnd = (d) => d.trialStart + TRIAL_DAYS * DAY;
// lastSeen only moves forward, so winding the phone clock back does not extend the trial
export const expired = (d) => d.trialStart > 0 && Math.max(Date.now(), d.lastSeen) >= trialEnd(d);

export async function remindTrial(start) {
  await Notifications.cancelAllScheduledNotificationsAsync();
  for (const [day, body] of [[6, 'Your free trial ends tomorrow.'], [7, 'Your free trial has ended. Open MOMI to continue.']]) {
    await Notifications.scheduleNotificationAsync({
      content: { title: 'MOMI', body },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(start + day * DAY) },
    });
  }
}
