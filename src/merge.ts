import { keyAgo, type Log } from './history';
import { minutesOf } from './usage';

type Tracked = { apps: { pkg: string }[]; log: Log; trialStart: number; dailyLimitMinutes: number; appLimits: Record<string, number>; offDays: number[] };
/** Adds what the phone reports (index 0 is today) to the kept days. Days before the person joined are left out. */
export function mergeUsage(p: Tracked, usage: Record<string, number>[]): Log {
  const log = { ...p.log };
  const joined = new Date(p.trialStart).setHours(0, 0, 0, 0);
  usage.forEach((minutes, ago) => {
    const date = new Date(); date.setHours(12); date.setDate(date.getDate() - ago);
    if (date.getTime() < joined) return;
    const key = keyAgo(ago);
    const old = log[key];
    const apps = Object.fromEntries(p.apps.map((a) => [a.pkg, Math.max(minutesOf(minutes, a.pkg), old?.apps[a.pkg] || 0)]));
    // Past days keep the limits they were played under
    log[key] = ago && old ? { ...old, apps: { ...apps, ...old.apps } } : { apps, limit: p.dailyLimitMinutes, limits: p.appLimits, off: (p.offDays ?? []).includes(date.getDay()) };
  });
  return log;
}
