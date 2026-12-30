// Plan and rules: BUILD_PLAN.md at the repository root (P1-24, P1-25). Sends the phone's days to the server.
import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Usage from '../modules/momi-usage';
import { putDays, signedIn } from './api';
import { dayKey } from './history';
import type { Log } from './history';
import { keepDays } from './storedDays';
import { buildDays, changed, fingerprint, trackedPackages } from './syncDays';

const SENT = 'momi.sent';
const SEEN = 'momi.seen';
/** Today is sent again this often even when nothing changed: a challenge only passes once the phone has reported after it ended */
const HEARTBEAT = 5 * 60000;
const keysBack = (n: number) => Array.from({ length: n }, (_, ago) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - ago); return dayKey(d); });

let running = false;
/** One pass: save the week's sessions on the phone, then send every day that is new or changed. A day that fails is simply sent again next time, so being offline loses nothing the phone still holds. */
export async function syncNow(log: Log, apps: { pkg: string; label?: string }[]) {
  if (running) return;
  running = true;
  try {
    const keys = keysBack(7);
    const tracked = trackedPackages(apps);
    const read = await Usage.sessions(7).catch(() => []);
    // Saved with or without an account. The saved copy is what gets sent, so a partly forgotten day does not replace a full one
    const saved = await keepDays(Object.fromEntries(keys.map((k, ago) => [k, (read[ago] ?? []).filter((s: { app: string }) => tracked.has(s.app))])));
    if (!(await signedIn())) return;
    const days = buildDays(log, keys, keys.map((k) => saved[k] ?? []), tracked, apps);
    const sent: Record<string, string> = JSON.parse((await AsyncStorage.getItem(SENT)) || '{}');
    const todo = changed(days, sent);
    const stale = Date.now() - Number((await AsyncStorage.getItem(SEEN)) || 0) > HEARTBEAT;
    const today = days.find((d) => d.date === keys[0]);
    if (stale && today && !todo.includes(today)) todo.push(today);
    if (!todo.length) return;
    await putDays(todo);
    if (todo.includes(today!)) await AsyncStorage.setItem(SEEN, String(Date.now()));
    for (const d of todo) sent[d.date] = fingerprint(d);
    await AsyncStorage.setItem(SENT, JSON.stringify(sent));
  } catch {
    // Offline or the server is down: nothing to do, the next pass tries again
  } finally {
    running = false;
  }
}

/** Runs a pass when the days change (at most once a minute) and when the app comes back to the front. */
export function useSync(log: Log, apps: { pkg: string; label?: string }[], on: boolean) {
  const latest = useRef({ log, apps });
  latest.current = { log, apps };
  const last = useRef(0);
  useEffect(() => {
    if (!on) return;
    const run = () => { last.current = Date.now(); syncNow(latest.current.log, latest.current.apps); };
    const wait = Math.max(2000, 60000 - (Date.now() - last.current));
    const timer = setTimeout(run, wait);
    const sub = AppState.addEventListener('change', (s) => s === 'active' && Date.now() - last.current > 15000 && run());
    return () => { clearTimeout(timer); sub.remove(); };
  }, [on, log]);
}
