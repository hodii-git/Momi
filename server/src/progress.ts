/** How one person is doing in a rule challenge, from the days their phone has sent. */
import { APP_PACKAGES } from './packages.ts';
import { averaged, type Kind, type Rule } from './catalog.ts';

export type Record_ = { date: string; apps: Record<string, number>; sessions?: { app: string; at: number; secs: number }[]; receivedAt: Date };
export type Progress = {
  /** going: still on track. waiting: time is up, the phone has not reported since. nodata: days are missing. untracked: that app is not one they limit. */
  state: 'going' | 'done' | 'failed' | 'waiting' | 'nodata' | 'untracked';
  used: number; max: number;
  /** When a 3-hour style window closes (epoch ms) */
  until?: number;
};

const DAY_MS = 86_400_000;
const key = (ms: number) => new Date(ms).toISOString().slice(0, 10);

export function progress(c: { kind: Kind; rule: Rule; startsOn: string; endsOn: string }, days: Record_[], joinedAt: Date, now: Date): Progress {
  const { rule, kind } = c;
  const packages = rule.app === 'all' ? null : APP_PACKAGES[rule.app];
  const mine = (app: string) => !packages || packages.includes(app);
  const max = rule.type === 'avoid' ? 0 : rule.n;
  const tracked = (d: Record_) => !packages || packages.some((p) => p in d.apps);
  if (days.length && !days.some(tracked)) return { state: 'untracked', used: 0, max };
  const sessions = days.flatMap((d) => d.sessions ?? []).filter((s) => mine(s.app));

  if (kind === 'hourly') {
    const start = joinedAt.getTime(), until = start + (rule.hours ?? 3) * 3_600_000;
    // The part of each visit that falls inside the window
    const inside = sessions.map((s) => (Math.min(until, s.at + s.secs * 1000) - Math.max(start, s.at)) / 1000).filter((secs) => secs > 0);
    const used = rule.type === 'opens' ? sessions.filter((s) => s.at >= start && s.at < until).length
      : Math.ceil((rule.type === 'longest' ? Math.max(0, ...inside) : inside.reduce((a, b) => a + b, 0)) / 60);
    if (used > max) return { state: 'failed', used, max, until };
    if (now.getTime() < until) return { state: 'going', used, max, until };
    return { state: days.some((d) => d.receivedAt.getTime() >= until) ? 'done' : 'waiting', used, max, until };
  }

  const today = key(now.getTime());
  const last = c.endsOn < today ? c.endsOn : today;
  const inPeriod = days.filter((d) => d.date >= c.startsOn && d.date <= last);
  const perDay = inPeriod.map((d) => {
    const own = (d.sessions ?? []).filter((s) => mine(s.app));
    if (rule.type === 'opens') return own.length;
    if (rule.type === 'longest') return Math.ceil(Math.max(0, ...own.map((s) => s.secs)) / 60);
    return Object.entries(d.apps).reduce((n, [app, m]) => n + (mine(app) ? m : 0), 0);
  });
  const average = averaged(kind) && rule.type !== 'longest';
  const used = !perDay.length ? 0 : average ? Math.round(perDay.reduce((a, b) => a + b, 0) / perDay.length) : Math.max(...perDay);
  const over = today > c.endsOn;
  // An average can still come back down, so it only fails once the period is over
  if (used > max && (!average || over)) return { state: 'failed', used, max };
  if (!over) return { state: 'going', used, max };
  const needed = Math.round((Date.parse(c.endsOn) - Date.parse(c.startsOn)) / DAY_MS) + 1;
  return { state: inPeriod.length >= needed ? 'done' : 'nodata', used, max };
}

/** How many people are going, done and out, from each person's progress. Not-yet-reported ("waiting") counts as still going. */
export function tally(all: Progress[]) {
  const n = (...s: Progress['state'][]) => all.filter((p) => s.includes(p.state)).length;
  return { inside: all.length, going: n('going', 'waiting'), done: n('done'), failed: n('failed'), unknown: n('nodata', 'untracked') };
}

const WEIGHT: Record<Progress['state'], number> = { done: 0, going: 1, waiting: 1, nodata: 2, untracked: 3, failed: 4 };
/** Best first: finished, then still going, then out; inside each, the least time (or fewest opens) used. */
export const standingOrder = <T extends { state: Progress['state']; used: number }>(rows: T[]) =>
  [...rows].sort((a, b) => WEIGHT[a.state] - WEIGHT[b.state] || a.used - b.used);
