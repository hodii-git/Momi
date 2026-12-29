// Plan and rules: BUILD_PLAN.md at the repository root (D-13). Read it before changing this file.
/**
 * When a referee hears about a person. Pure functions only, so they run the same inside a Netlify function
 * (right after the phone uploads its days, or in the hourly scheduled one) and in tests.
 * The owner's rule (D-13): never a push for every change; one or two summaries a day (evening by default),
 * and an alert only when the person is clearly out of order or really wasting time.
 */

/** The numbers behind "really bad". Change them here and nowhere else. */
export const RULES = {
  /** Total time at or past this share of the day's limit: "over" */
  over: 1,
  /** Total time at or past this many times the limit: "bad" */
  badTimes: 2,
  /** Or this many minutes in one day, whatever the limit */
  badMinutes: 360,
  /** Or this many minutes in a single app */
  badApp: 180,
  /** Default summary hour in the referee's own time (20 = 8 pm); a referee may choose two, for example [8, 20] */
  summaryHours: [20],
  /** A summary that missed its hour (a late run) still goes out within this many hours, never at night */
  summaryWindow: 3,
};

export type Level = 'over' | 'bad';
export type DayInput = { apps: Record<string, number>; limit: number; off?: boolean };
export type Verdict = { level: Level | null; total: number; limit: number; worst: { app: string; minutes: number } | null };

const sum = (apps: Record<string, number>) => Object.values(apps).reduce((a, b) => a + (b > 0 ? b : 0), 0);

/** How the day is going. A day off, or a day with no limit, is never "over". */
export function judge(day: DayInput): Verdict {
  const total = sum(day.apps);
  let worst: Verdict['worst'] = null;
  for (const [app, minutes] of Object.entries(day.apps)) if (minutes > (worst?.minutes ?? 0)) worst = { app, minutes };
  const base = { total, limit: day.limit, worst };
  if (day.off) return { ...base, level: null };
  const bad = total >= RULES.badMinutes || (day.limit > 0 && total >= day.limit * RULES.badTimes) || (worst !== null && worst.minutes >= RULES.badApp);
  if (bad) return { ...base, level: 'bad' };
  if (day.limit > 0 && total >= day.limit * RULES.over) return { ...base, level: 'over' };
  return { ...base, level: null };
}

/** Each kind goes once a day. "bad" still goes after "over"; "over" never goes after "bad". */
export function alertToSend(level: Level | null, sentToday: readonly string[]): Level | null {
  if (!level || sentToday.includes(level)) return null;
  if (level === 'over' && sentToday.includes('bad')) return null;
  return level;
}

export const clock = (minutes: number) => {
  const m = Math.max(0, Math.round(minutes));
  return m >= 60 ? (m % 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${Math.floor(m / 60)}h`) : `${m}m`;
};

/** `label` turns a package name into the app's name; unknown ones read as "an app". */
export function alertText(name: string, v: Verdict, label: (app: string) => string = () => 'an app') {
  const who = name || 'Your person';
  const of = v.limit > 0 ? ` of ${clock(v.limit)}` : '';
  const worst = v.worst && v.worst.minutes >= 30 ? ` Most of it: ${label(v.worst.app)}, ${clock(v.worst.minutes)}.` : '';
  return v.level === 'bad'
    ? { title: `${who} is way over today`, body: `${clock(v.total)}${of} so far.${worst}` }
    : { title: `${who} went over the limit`, body: `${clock(v.total)}${of} today.${worst}` };
}

/** The hour and the date in a time zone; falls back to UTC for a name this server does not know. */
export function localTime(now: Date, timeZone?: string) {
  try {
    const p = new Intl.DateTimeFormat('en-CA', { timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit' }).formatToParts(now);
    const get = (t: string) => p.find((x) => x.type === t)?.value ?? '00';
    return { date: `${get('year')}-${get('month')}-${get('day')}`, hour: Number(get('hour')) };
  } catch {
    return localTime(now, 'UTC');
  }
}

/** The summary slot that is due right now for a referee, for example "2026-12-30@20", or null. Run hourly; `sent` is what was already sent. */
export function summaryDue(now: Date, timeZone: string | undefined, hours: readonly number[], sent: readonly string[]): string | null {
  const t = localTime(now, timeZone);
  for (const h of [...hours].sort((a, b) => b - a)) {
    const key = `${t.date}@${h}`;
    if (t.hour >= h && t.hour < h + RULES.summaryWindow && !sent.includes(key)) return key;
  }
  return null;
}

export function summaryText(name: string, v: Verdict) {
  const who = name || 'Your person';
  const of = v.limit > 0 ? ` of ${clock(v.limit)}` : '';
  if (v.level === 'bad') return { title: `${who}: a rough day`, body: `${clock(v.total)}${of} today, well past the limit.` };
  if (v.level === 'over') return { title: `${who}: over the limit`, body: `${clock(v.total)}${of} today.` };
  return { title: `${who}: a good day`, body: v.limit > 0 ? `${clock(v.total)}${of}, under the limit.` : `${clock(v.total)} today.` };
}
