// Plan and rules: BUILD_PLAN.md at the repository root (P1-33, P1-34). The last 90 days of sessions on the phone; older days from the database.
import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { myDays, signedIn } from './api';
import { back, chunks, KEEP, kept, mergeSessions, wanted } from './dayCache';
import { daysIn, keyOf } from './ranges';
import type { Session } from './insights';

// One entry per day: Android cannot read back a single entry over about 2 MB
const PREFIX = 'momi.day.';
type Saved = Record<string, Session[]>;

export async function readDays(keys: string[]): Promise<Saved> {
  const rows = await AsyncStorage.multiGet(keys.map((k) => PREFIX + k));
  const out: Saved = {};
  rows.forEach(([, v], i) => { if (v) out[keys[i]] = JSON.parse(v); });
  return out;
}

/** Adds to what is saved for each day and drops days older than 90. Returns the full lists. */
export async function keepDays(days: Saved): Promise<Saved> {
  const today = keyOf(new Date());
  const keys = Object.keys(days).filter((k) => kept(k, today));
  const old = await readDays(keys);
  const out: Saved = {};
  for (const k of keys) {
    out[k] = mergeSessions(old[k] ?? [], days[k]);
    if (out[k].length && JSON.stringify(out[k]) !== JSON.stringify(old[k])) await AsyncStorage.setItem(PREFIX + k, JSON.stringify(out[k]));
  }
  const oldest = PREFIX + back(today, KEEP - 1);
  const gone = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(PREFIX) && k < oldest);
  if (gone.length) await AsyncStorage.multiRemove(gone);
  return out;
}

/** For "Erase everything". */
export async function clearDays() {
  const mine = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(PREFIX) || k === 'momi.sent');
  await AsyncStorage.multiRemove(mine);
}

type Stored = { id: string; sessions: Saved; apps: Record<string, Record<string, number>>; note?: string };

/** Everything saved for a stretch of days: the phone's copy first, then whatever the database adds. */
export function useStoredDays(from: string, to: string): Stored {
  const id = `${from}.${to}`;
  const [data, setData] = useState<Stored>({ id, sessions: {}, apps: {} });
  useEffect(() => {
    let open = true;
    (async () => {
      const today = keyOf(new Date());
      const keys = daysIn({ from, to, mode: 'custom' }).filter((k) => k <= today);
      const sessions = await readDays(keys.filter((k) => kept(k, today)));
      const apps: Stored['apps'] = {};
      const show = (note?: string) => { if (open) setData({ id, sessions: { ...sessions }, apps: { ...apps }, note }); };
      show();
      const need = wanted(keys, sessions, today);
      if (!need.length) return;
      if (!(await signedIn())) return show('Some of these days have no sessions saved on this phone.');
      try {
        const fetched: Saved = {};
        for (const [a, b] of chunks(need[0], need[need.length - 1])) {
          for (const day of (await myDays(a, b)).days) {
            apps[day.date] = day.apps;
            fetched[day.date] = sessions[day.date] = mergeSessions(sessions[day.date] ?? [], day.sessions ?? []);
          }
        }
        show();
        await keepDays(fetched);
      } catch {
        show('You are offline, so some older days are not shown. The last 90 days stay on your phone.');
      }
    })().catch(() => {});
    return () => { open = false; };
  }, [id]);
  return data.id === id ? data : { id, sessions: {}, apps: {} };
}
