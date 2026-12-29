// Plan and rules: BUILD_PLAN.md at the repository root (P1-33, P1-34). Which days the phone keeps and which it asks the database for. No phone code, so it can be tested.
import { dateOf, keyOf } from './ranges';
import type { Session } from './insights';

/** Days kept in full (with every session) on the phone, today included. */
export const KEEP = 90;
/** The phone itself still measures this many days. */
export const LIVE = 7;

export const back = (today: string, n: number) => { const d = dateOf(today); d.setDate(d.getDate() - n); return keyOf(d); };
export const kept = (key: string, today: string) => key >= back(today, KEEP - 1);

/** Android drops old events bit by bit, so a later reading of a day can be shorter. Nothing already saved is lost. */
export function mergeSessions(a: Session[], b: Session[]): Session[] {
  const out = new Map<string, Session>();
  for (const s of [...a, ...b]) {
    const id = `${s.app}|${s.at}`, old = out.get(id);
    if (!old || s.secs > old.secs) out.set(id, s);
  }
  return [...out.values()].sort((x, y) => x.at - y.at);
}

/** Days in `keys` to ask the database for: past the phone's own week and not saved here. */
export const wanted = (keys: string[], saved: Record<string, unknown>, today: string) =>
  keys.filter((k) => k <= back(today, LIVE) && !saved[k]);

/** The database gives at most a year per request. */
export function chunks(from: string, to: string): [string, string][] {
  const out: [string, string][] = [];
  for (let a = from; a <= to;) {
    const end = back(a, -365), b = end < to ? end : to;
    out.push([a, b]);
    a = back(b, -1);
  }
  return out;
}
