// Plan and rules: BUILD_PLAN.md at the repository root (P1-24). Turns the phone's days into what the server takes. No phone code, so it can be tested.
import { KNOWN } from './apps';
import type { Log } from './history';
import type { Session } from './insights';

export type DayUpload = { date: string; apps: Record<string, number>; limit: number; limits: Record<string, number>; off: boolean; sessions: Session[]; names?: Record<string, string> };

const clamp = (n: number) => Math.max(0, Math.min(1440, Math.round(n) || 0));
const clampAll = (o: Record<string, number>) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, clamp(v)]));

/** Every package that counts for the apps the person tracks (TikTok has two). */
export const trackedPackages = (apps: { pkg: string }[]) =>
  new Set(apps.flatMap((a) => Object.values(KNOWN).find((p) => p.includes(a.pkg)) ?? [a.pkg]));

/** `keys[ago]` is the date of that many days ago and `sessions[ago]` that day's sessions, as the phone reports them (index 0 is today). */
export function buildDays(log: Log, keys: string[], sessions: Session[][], tracked: Set<string>, apps: { pkg: string; label?: string }[] = []): DayUpload[] {
  const names = Object.fromEntries(apps.filter((a) => a.label).map((a) => [a.pkg, a.label!.slice(0, 60)]));
  const out: DayUpload[] = [];
  keys.forEach((date, ago) => {
    const day = log[date];
    if (!day) return;
    out.push({
      date, apps: clampAll(day.apps), limit: clamp(day.limit), limits: clampAll(day.limits ?? {}), off: !!day.off,
      sessions: (sessions[ago] ?? []).filter((s) => tracked.has(s.app) && s.secs >= 1).slice(0, 3000),
      ...(Object.keys(names).length && { names }),
    });
  });
  return out;
}

/** A short fingerprint, to tell whether a day changed since it was last sent. */
export function fingerprint(day: DayUpload): string {
  const text = JSON.stringify(day);
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h * 33) ^ text.charCodeAt(i)) >>> 0;
  return `${text.length}.${h}`;
}

/** The days that are new or changed, given what was last sent (date to fingerprint). */
export const changed = (days: DayUpload[], sent: Record<string, string>) => days.filter((d) => sent[d.date] !== fingerprint(d));
