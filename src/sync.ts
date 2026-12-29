// Plan and rules: BUILD_PLAN.md at the repository root (P1-24, P1-25). Sends the phone's days to the server.
import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Usage from '../modules/momi-usage';
import { putDays, signedIn } from './api';
import { dayKey } from './history';
import type { Log } from './history';
import { buildDays, changed, fingerprint, trackedPackages } from './syncDays';

const SENT = 'momi.sent';
const keysBack = (n: number) => Array.from({ length: n }, (_, ago) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - ago); return dayKey(d); });

let running = false;
/** One pass: send every day that is new or changed. A day that fails is simply sent again next time, so being offline loses nothing the phone still holds. */
export async function syncNow(log: Log, apps: { pkg: string }[]) {
  if (running || !(await signedIn())) return;
  running = true;
  try {
    const keys = keysBack(7);
    const sessions = await Usage.sessions(7).catch(() => []);
    const days = buildDays(log, keys, sessions, trackedPackages(apps));
    const sent: Record<string, string> = JSON.parse((await AsyncStorage.getItem(SENT)) || '{}');
    const todo = changed(days, sent);
    if (!todo.length) return;
    await putDays(todo);
    for (const d of todo) sent[d.date] = fingerprint(d);
    await AsyncStorage.setItem(SENT, JSON.stringify(sent));
  } catch {
    // Offline or the server is down: nothing to do, the next pass tries again
  } finally {
    running = false;
  }
}

/** Runs a pass when the days change (at most once a minute) and when the app comes back to the front. */
export function useSync(log: Log, apps: { pkg: string }[], on: boolean) {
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
