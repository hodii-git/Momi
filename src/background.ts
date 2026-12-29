/**
 * Runs about every 15 minutes, also while MOMI is closed, with no Firebase: it uploads this phone's days
 * and, for a referee, reads the people they watch and shows local notifications (rules: D-13).
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as BackgroundTask from 'expo-background-task';
import * as Notifications from 'expo-notifications';
import * as TaskManager from 'expo-task-manager';
import Usage from '../modules/momi-usage';
import { people, personDays, signedIn } from './api';
import { dayKey } from './history';
import { mergeUsage } from './merge';
import { load } from './store';
import { syncNow } from './sync';
import { RULES, alertText, alertToSend, judge, summaryDue, summaryText } from '../server/src/alerts';

const TASK = 'momi-check';
const SENT = 'momi.alerts';

const notify = (title: string, body: string) => Notifications.scheduleNotificationAsync({ content: { title, body }, trigger: null });

async function check() {
  if (!(await signedIn())) return;
  const state = await load();
  if (state.onboarded && state.apps?.length) {
    const usage = await Usage.days(7).catch(() => []);
    await syncNow(mergeUsage(state, usage), state.apps);
  }
  const now = new Date(), today = dayKey(now);
  const sent: Record<string, string[]> = JSON.parse((await AsyncStorage.getItem(SENT)) || '{}');
  for (const person of (await people()).filter((p) => p.side === 'watching')) {
    const { name, days } = await personDays(person.userId, today, today);
    if (!days[0]) continue;
    const verdict = judge(days[0]);
    const key = `${person.userId}.${today}`;
    const done = sent[key] ?? [];
    const level = alertToSend(verdict.level, done);
    if (level) { const t = alertText(name, verdict); await notify(t.title, t.body); done.push(level); }
    const slot = summaryDue(now, Intl.DateTimeFormat().resolvedOptions().timeZone, RULES.summaryHours, done);
    if (slot) { const t = summaryText(name, verdict); await notify(t.title, t.body); done.push(slot); }
    sent[key] = done;
  }
  await AsyncStorage.setItem(SENT, JSON.stringify(Object.fromEntries(Object.entries(sent).filter(([k]) => k.endsWith(today)))));
}

TaskManager.defineTask(TASK, async () => {
  try {
    await check();
    return BackgroundTask.BackgroundTaskResult.Success;
  } catch {
    return BackgroundTask.BackgroundTaskResult.Failed;
  }
});
BackgroundTask.registerTaskAsync(TASK, { minimumInterval: 15 }).catch(() => {});
