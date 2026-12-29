// Plan and rules: BUILD_PLAN.md at the repository root (P1-32). Every number about sessions comes from here.
import { appKey } from './apps';

/** One time an app was on screen: start (epoch ms) and seconds. */
export type Session = { app: string; at: number; secs: number };

export type Insights = {
  /** Seconds on screen, all selected apps */
  secs: number;
  /** Times an app was opened (every session starts with an open) */
  opens: number;
  longest: number; shortest: number; average: number; median: number;
  /** When the first and last session of the whole stretch started (epoch ms), null when there are none */
  firstOpen: number | null; lastOpen: number | null;
  /** Average time of the first open on days that have one, in minutes after midnight, null when none */
  typicalFirstOpen: number | null;
  /** Minutes on screen in each hour of the day (0 to 23), summed over the stretch */
  perHour: number[];
  /** The hour with the most minutes, null when there are none */
  busiestHour: number | null;
  /** The longest time with no app between two sessions on the same day, in minutes */
  longestBreak: number;
  /** Days that had at least one session */
  activeDays: number;
};

const localKey = (ms: number) => { const d = new Date(ms); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };

/** Keep the sessions of one app (TikTok's two packages count as one). Omit `only` for every app. */
export const onlyApp = (sessions: Session[], only?: string | null) => (only ? sessions.filter((s) => appKey(s.app) === appKey(only)) : sessions);

/** Add the seconds of one session to the 24 hour buckets, splitting it where it crosses an hour. */
function spread(perHour: number[], at: number, secs: number) {
  let t = at; const end = at + secs * 1000;
  while (t < end) {
    const d = new Date(t);
    const next = Math.min(end, new Date(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours() + 1).getTime());
    perHour[d.getHours()] += (next - t) / 60000;
    t = next;
  }
}

export function insights(all: Session[], only?: string | null): Insights {
  const sessions = onlyApp(all, only).filter((s) => s.secs > 0).sort((a, b) => a.at - b.at);
  const lengths = sessions.map((s) => s.secs).sort((a, b) => a - b);
  const secs = lengths.reduce((a, b) => a + b, 0);
  const perHour = Array<number>(24).fill(0);
  const days = new Map<string, Session[]>();
  for (const s of sessions) {
    spread(perHour, s.at, s.secs);
    const k = localKey(s.at);
    days.set(k, [...(days.get(k) ?? []), s]);
  }
  let longestBreak = 0; const firsts: number[] = [];
  for (const list of days.values()) {
    const first = new Date(list[0].at);
    firsts.push(first.getHours() * 60 + first.getMinutes());
    let freeFrom = list[0].at + list[0].secs * 1000;
    for (const s of list.slice(1)) {
      longestBreak = Math.max(longestBreak, Math.round((s.at - freeFrom) / 60000));
      freeFrom = Math.max(freeFrom, s.at + s.secs * 1000);
    }
  }
  const mid = Math.floor(lengths.length / 2);
  const peak = Math.max(...perHour);
  return {
    secs, opens: sessions.length,
    longest: lengths.length ? lengths[lengths.length - 1] : 0,
    shortest: lengths[0] ?? 0,
    average: lengths.length ? Math.round(secs / lengths.length) : 0,
    median: !lengths.length ? 0 : lengths.length % 2 ? lengths[mid] : Math.round((lengths[mid - 1] + lengths[mid]) / 2),
    firstOpen: sessions.length ? sessions[0].at : null,
    lastOpen: sessions.length ? sessions[sessions.length - 1].at : null,
    typicalFirstOpen: firsts.length ? Math.round(firsts.reduce((a, b) => a + b, 0) / firsts.length) : null,
    perHour: perHour.map((m) => Math.round(m * 10) / 10),
    busiestHour: peak > 0 ? perHour.indexOf(peak) : null,
    longestBreak, activeDays: days.size,
  };
}

/** Sessions grouped by the day they started, 'YYYY-MM-DD' in the phone's time zone. */
export function byDay(sessions: Session[]): Record<string, Session[]> {
  const out: Record<string, Session[]> = {};
  for (const s of sessions) {
    const d = new Date(s.at);
    const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    (out[k] ??= []).push(s);
  }
  return out;
}

/** Every app that has a session, most seconds first, with its share of the total. */
export function perApp(sessions: Session[]) {
  const total = sessions.reduce((a, s) => a + s.secs, 0);
  const secs: Record<string, number> = {};
  for (const s of sessions) secs[appKey(s.app)] = (secs[appKey(s.app)] ?? 0) + s.secs;
  return Object.entries(secs).sort((a, b) => b[1] - a[1]).map(([app, n]) => ({ app, secs: n, share: total ? n / total : 0 }));
}
