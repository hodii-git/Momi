/** How a period is scored for the boards (BUILD_PLAN.md section 7). A missing day is never counted as zero. */
export type ScoreDay = { apps: Record<string, number>; limit: number; limits?: Record<string, number>; off?: boolean };
/** Days by local date, 'YYYY-MM-DD'. */
export type Days = Record<string, ScoreDay>;

export const BASELINE_DAYS = 14;
/** Fewer recorded days than this before the period is too little to call anything an improvement. */
export const BASELINE_MIN = 7;

const DAY_MS = 86_400_000;
const shift = (date: string, by: number) => new Date(Date.parse(`${date}T00:00:00Z`) + by * DAY_MS).toISOString().slice(0, 10);
const between = (from: string, to: string) => {
  const dates: string[] = [];
  for (let date = from; date <= to; date = shift(date, 1)) dates.push(date);
  return dates;
};
const total = (day: ScoreDay) => Object.values(day.apps).reduce((a, b) => a + b, 0);
const average = (days: ScoreDay[]) => days.reduce((sum, day) => sum + total(day), 0) / days.length;
/** The same rule as `won` in the app (src/history.ts). */
const won = (day: ScoreDay) =>
  !!day.off || (total(day) <= day.limit && Object.entries(day.limits ?? {}).every(([app, limit]) => (day.apps[app] ?? 0) <= limit));

/** Every day of the period, or null if any is missing: that person is left out of the period's ranking. */
const whole = (days: Days, from: string, to: string) => {
  const found = between(from, to).map((date) => days[date]);
  return found.length && found.every(Boolean) ? found : null;
};

/** Average minutes a day. Lower is better. */
export function leastTime(days: Days, from: string, to: string): number | null {
  const period = whole(days, from, to);
  return period && average(period);
}

/** Minutes a day saved against the person's own 14 days before the period. Higher is better. */
export function mostImproved(days: Days, from: string, to: string): number | null {
  const period = whole(days, from, to);
  const before = between(shift(from, -BASELINE_DAYS), shift(from, -1)).map((date) => days[date]).filter(Boolean);
  return period && before.length >= BASELINE_MIN ? average(before) - average(period) : null;
}

/** Days in a row within the limits, ending on the period's last day. Higher is better. Pass as much history as the streak may reach. */
export function streak(days: Days, from: string, to: string): number | null {
  if (!whole(days, from, to)) return null;
  let run = 0;
  for (let date = to; days[date] && won(days[date]); date = shift(date, -1)) run++;
  return run;
}
