// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';

const KEY = 'momi.v2';
export const DAY = 86400000;
export const TRIAL_DAYS = 7;

export async function load(): Promise<any> {
  const raw = await AsyncStorage.getItem(KEY);
  if (raw) return JSON.parse(raw);
  // Carry over the trial from the previous build, so updating does not restart it
  const old = JSON.parse((await AsyncStorage.getItem('momi.v1')) || 'null');
  return old ? { trialStart: old.trialStart, lastSeen: old.lastSeen, dailyLimitMinutes: old.limit } : {};
}
export const save = (data: object) => AsyncStorage.setItem(KEY, JSON.stringify(data));
export const trialEnd = (start: number) => start + TRIAL_DAYS * DAY;
// lastSeen only moves forward, so winding the phone clock back does not extend the trial
export const expired = (start: number, lastSeen: number) => start > 0 && Math.max(Date.now(), lastSeen) >= trialEnd(start);

export async function remindTrial(start: number) {
  for (const [day, body] of [[6, 'Your free trial ends tomorrow.'], [7, 'Your free trial has ended. Open Momi to continue.']] as const) {
    if (start + day * DAY <= Date.now()) continue; // a trial found again after a reinstall may be long past
    await Notifications.scheduleNotificationAsync({
      identifier: `trial${day}`,
      content: { title: 'Momi', body },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(start + day * DAY) },
    });
  }
}
