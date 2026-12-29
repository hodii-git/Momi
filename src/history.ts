// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
export type Day = { apps: Record<string, number>; limit: number; limits: Record<string, number>; off: boolean };
export type Log = Record<string, Day>;

const at = (ago: number) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - ago); return d; };
export const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const keyAgo = (ago: number) => dayKey(at(ago));

/** true = stayed within the limit, false = went over, null = no record. app = null means all apps together. */
export function won(day: Day | undefined, app: string | null): boolean | null {
  if (!day) return null;
  if (day.off) return true;
  const total = Object.values(day.apps).reduce((a, b) => a + b, 0);
  if (app === null) return total <= day.limit && Object.entries(day.limits).every(([k, l]) => (day.apps[k] || 0) <= l);
  return app in day.apps ? day.apps[app] <= (day.limits[app] ?? day.limit) : null;
}

export function stats(log: Log, app: string | null) {
  const keys = Object.keys(log).sort();
  let best = 0, run = 0, wins = 0, previous = '';
  for (const k of keys) {
    if (k === keyAgo(0)) continue; // today is still being played
    const d = new Date(`${k}T12:00:00`); d.setDate(d.getDate() - 1);
    if (dayKey(d) !== previous) run = 0;
    previous = k;
    if (won(log[k], app)) { wins++; run++; best = Math.max(best, run); } else run = 0;
  }
  let streak = 0;
  while (won(log[keyAgo(streak + 1)], app)) streak++;
  const xp = wins * 20 + best * 5;
  return { streak, best, wins, xp, level: Math.floor(xp / 100) + 1 };
}
