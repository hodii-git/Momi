/**
 * Runs about every 15 minutes, also while MOMI is closed, with no Firebase: it uploads this phone's days
 * and, for a referee, reads the people they watch and shows local notifications (rules: D-13).
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as BackgroundTask from 'expo-background-task';
import * as Notifications from 'expo-notifications';
import * as TaskManager from 'expo-task-manager';
import Usage from '../modules/momi-usage';
import { myAwards, people, personDays, signedIn } from './api';
import { newAwards, winText } from './awardText';
import { dayKey } from './history';
import { mergeUsage } from './merge';
import { updateIcon } from './appIcon';
import { load } from './store';
import { syncNow } from './sync';
import { MONGO, directBoards } from './direct';
import { openPerson, silentSince } from './watch';
import { RULES, alertText, alertToSend, judge, summaryDue, summaryText } from '../server/src/alerts';

const TASK = 'momi-check';
const SENT = 'momi.alerts';

const SILENT = 'momi.silent';
const WON = 'momi.won';

const notify = (title: string, body: string, data: Record<string, string>) => Notifications.scheduleNotificationAsync({ content: { title, body, data }, trigger: null });

async function check() {
  // Once a day is plenty; a failure is tried again on the next run and must not stop the alerts
  if (MONGO && (await signedIn()) && (await AsyncStorage.getItem('momi.boards')) !== dayKey(new Date()))
    await directBoards().then(() => AsyncStorage.setItem('momi.boards', dayKey(new Date()))).catch(() => {});
  const state = await load();
  if (state.onboarded && state.apps?.length) {
    const usage = await Usage.usage(7).catch(() => []);
    await syncNow(mergeUsage(state, usage), state.apps);
    await updateIcon(state);
  }
  if (!(await signedIn())) return;
  const now = new Date(), today = dayKey(now);
  // Told once for each award; a failure here must not stop the referee alerts below
  await (async () => {
    const told: string[] = JSON.parse((await AsyncStorage.getItem(WON)) || '[]');
    const fresh = newAwards((await myAwards())?.awards ?? [], told, now);
    for (const award of fresh) {
      const t = winText(award);
      await notify(t.title, t.body, { url: `momi://go/23?page=${award.id}` });
      told.push(award.id);
      await AsyncStorage.setItem(WON, JSON.stringify(told));
    }
  })().catch(() => {});
  const sent: Record<string, string[]> = JSON.parse((await AsyncStorage.getItem(SENT)) || '{}');
  const quiet: Record<string, string> = JSON.parse((await AsyncStorage.getItem(SILENT)) || '{}');
  for (const person of (await people()).filter((p) => p.side === 'watching')) {
    const month = new Date(now);
    month.setDate(month.getDate() - 30);
    const { name, days: recent } = await personDays(person.userId, dayKey(month), today);
    const tap = openPerson(person.userId, name);
    // Told once for each silence: a new report and a new gap tells again
    const since = silentSince(recent.map((d) => d.date), today);
    if (since && quiet[person.userId] !== since) {
      await notify(`${name || 'Your person'} has stopped reporting`, `Nothing from their phone since ${since}.`, tap);
      quiet[person.userId] = since;
    }
    const days = recent.filter((d) => d.date === today);
    if (!days[0]) continue;
    const verdict = judge(days[0]);
    const key = `${person.userId}.${today}`;
    const done = sent[key] ?? [];
    const level = alertToSend(verdict.level, done);
    if (level) { const t = alertText(name, verdict); await notify(t.title, t.body, tap); done.push(level); }
    const slot = summaryDue(now, Intl.DateTimeFormat().resolvedOptions().timeZone, RULES.summaryHours, done);
    if (slot) { const t = summaryText(name, verdict); await notify(t.title, t.body, tap); done.push(slot); }
    sent[key] = done;
  }
  await AsyncStorage.setItem(SILENT, JSON.stringify(quiet));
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
