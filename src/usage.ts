// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
import { useEffect, useState } from 'react';
import { AppState, Linking } from 'react-native';
import * as Notifications from 'expo-notifications';
import type { Session } from './insights';
import Usage from '../modules/momi-usage';

export type Picked = { pkg: string; label: string; icon?: string };
export { KNOWN, knownId } from './apps';
import { KNOWN, knownId } from './apps';

const readers = new Set<() => Promise<unknown>>();
/** Reads every screen's numbers from the phone again. */
export const refreshUsage = () => Promise.all([...readers].map((read) => read()));

/** Minutes per app for the last 7 days, today first. */
/** TikTok ships under two package names; both count. */
export const minutesOf = (day: Record<string, number> = {}, pkg: string) => {
  const id = knownId(pkg);
  return (id ? KNOWN[id] : [pkg]).reduce((n, p) => n + (day[p] || 0), 0);
};

export function useUsage(): Record<string, number>[] {
  const [days, setDays] = useState<Record<string, number>[]>([]);
  useEffect(() => {
    const read = () => Usage.usage(7).then(setDays).catch(() => {});
    read();
    readers.add(read);
    const timer = setInterval(read, 30000);
    const sub = AppState.addEventListener('change', (s) => s === 'active' && read());
    return () => { readers.delete(read); clearInterval(timer); sub.remove(); };
  }, []);
  return days;
}

/** Every session of the last 7 days, all apps, oldest first. Refreshes like useUsage. */
export function useSessions(): Session[] {
  const [list, setList] = useState<Session[]>([]);
  useEffect(() => {
    const read = () => Usage.sessions(7).then((days: Session[][]) => setList(days.flat().sort((a, b) => a.at - b.at))).catch(() => {});
    read();
    readers.add(read);
    const timer = setInterval(read, 30000);
    const sub = AppState.addEventListener('change', (st) => st === 'active' && read());
    return () => { readers.delete(read); clearInterval(timer); sub.remove(); };
  }, []);
  return list;
}

export const PERMS = [
  ['usage', 'Usage access', 'Lets Momi read how long you spend in each app.'],
  ['overlay', 'Display over other apps', 'Shows the stop screen when your limit is reached.'],
  ['battery', 'Run in the background', 'Stops your phone from switching the limit off.'],
  ['notify', 'Notifications', 'Trial reminders and the limit watcher.'],
] as const;
export type Perms = Record<string, boolean>;
export const allGranted = (p: Perms | null) => !!p && PERMS.every(([k]) => p[k]);

export function usePermissions() {
  const [perms, setPerms] = useState<Perms | null>(null);
  const refresh = async () => setPerms({ ...Usage.permissions(), notify: (await Notifications.getPermissionsAsync()).granted });
  useEffect(() => {
    refresh();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && refresh());
    return () => sub.remove();
  }, []);
  const ask = async (k: string) => {
    if (k !== 'notify') return Usage.request(k);
    await Notifications.setNotificationChannelAsync('default', { name: 'Reminders', importance: Notifications.AndroidImportance.DEFAULT });
    const r = await Notifications.requestPermissionsAsync();
    if (!r.granted && !r.canAskAgain) await Linking.openSettings();
    refresh();
  };
  return { perms, ask };
}
