/** One person's numbers for their wall page. Everything comes from the days their phone sent. */
import { appKey, LABELS } from './packages.ts';

export type PersonDay = { date: string; apps: Record<string, number>; names?: Record<string, string>; sessions?: { app: string; at: number; secs: number }[] };

const DAY_MS = 86_400_000;
const shift = (date: string, by: number) => new Date(Date.parse(`${date}T00:00:00Z`) + by * DAY_MS).toISOString().slice(0, 10);
const total = (d: PersonDay) => Object.values(d.apps).reduce((a, b) => a + b, 0);
const average = (days: PersonDay[]) => (days.length ? days.reduce((n, d) => n + total(d), 0) / days.length : null);
const percent = (now: number, then: number | null) => (then ? Math.round(((now - then) / then) * 100) : null);

/** null when their phone has sent nothing for the last few days. */
export function personStats(days: PersonDay[], today: string) {
  const sorted = [...days].filter((d) => d.date <= shift(today, 1)).sort((a, b) => a.date.localeCompare(b.date));
  const latest = sorted[sorted.length - 1];
  if (!latest || latest.date < shift(today, -3)) return null;
  const within = (from: number, to: number) => sorted.filter((d) => d.date >= shift(latest.date, -from) && d.date <= shift(latest.date, -to));
  const minutes = total(latest);
  const week = within(7, 1), weeks = within(35, 8), recent = within(6, 0);
  // Today is still running, so the pace uses the days before it when there are any
  const pace = average(week) ?? minutes;

  const apps = new Map<string, { app: string; name: string; minutes: number; opens: number; secs: number; longest: number }>();
  for (const d of recent) {
    const row = (pkg: string) => {
      const id = appKey(pkg);
      let a = apps.get(id);
      if (!a) apps.set(id, (a = { app: id, name: LABELS[id] ?? d.names?.[pkg] ?? 'Another app', minutes: 0, opens: 0, secs: 0, longest: 0 }));
      return a;
    };
    for (const [pkg, m] of Object.entries(d.apps)) row(pkg).minutes += m;
    for (const s of d.sessions ?? []) { const a = row(s.app); a.opens++; a.secs += s.secs; a.longest = Math.max(a.longest, s.secs); }
  }
  return {
    date: latest.date, minutes,
    vsWeek: percent(minutes, average(week)), vsWeeks: percent(minutes, average(weeks)),
    daysAYear: Math.floor((pace * 365) / 1440), averageMinutes: Math.round(pace),
    days: recent.length,
    apps: [...apps.values()].filter((a) => a.minutes > 0 || a.opens > 0).sort((a, b) => b.minutes - a.minutes).slice(0, 3)
      .map(({ secs, ...a }) => ({ ...a, averageSecs: a.opens ? Math.round(secs / a.opens) : 0 })),
  };
}
