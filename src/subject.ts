// Plan and rules: BUILD_PLAN.md at the repository root (P2-18). Turns what the server says about another person into the week a screen draws.
// (The plan names src/api/subject.ts; src/api.ts is a file, so this sits beside it.)
import { KNOWN, appKey } from './apps';

export type PersonDay = { date: string; apps: Record<string, number>; limit: number; limits: Record<string, number>; off: boolean };
export type PersonResponse = { name: string; avatar: string; days: PersonDay[] };
/** The same shape as `Subject` in Progress.tsx, with the avatar still a name (the screen turns it into a picture). */
export type SubjectData = { name: string; avatar: string; limit: number; apps: { pkg: string; label: string; days: number[] }[] };

const NAMES: Record<string, string> = { tiktok: 'TikTok', instagram: 'Instagram', youtube: 'YouTube' };
const labelOf = (key: string) => NAMES[key] ?? (key.split('.').pop() || key).replace(/^./, (c) => c.toUpperCase());
const pad = (n: number) => String(n).padStart(2, '0');
/** The date key of `ago` days before `today` (a 'YYYY-MM-DD' key). */
export function keyBefore(today: string, ago: number) {
  const [y, m, d] = today.split('-').map(Number);
  const x = new Date(y, m - 1, d - ago, 12);
  return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`;
}

/** The given days, in that order. A day with no record counts as 0 minutes and is not guessed. */
export function subjectOver(r: PersonResponse, keys: string[]): SubjectData {
  const byDate = new Map(r.days.map((d) => [d.date, d]));
  const found = new Set<string>();
  for (const k of keys) for (const pkg of Object.keys(byDate.get(k)?.apps ?? {})) found.add(appKey(pkg));
  const apps = [...found].sort().map((key) => {
    const pkgs = KNOWN[key] ?? [key];
    return { pkg: pkgs[0], label: labelOf(key), days: keys.map((k) => pkgs.reduce((n, p) => n + (byDate.get(k)?.apps[p] ?? 0), 0)) };
  });
  const limit = byDate.get(keys[0])?.limit ?? [...r.days].reverse()[0]?.limit ?? 0;
  return { name: r.name, avatar: r.avatar, limit, apps };
}

/** Seven days, the one `end` days ago first (like the phone's own week). */
export const subjectFrom = (r: PersonResponse, end: number, today: string) => subjectOver(r, [0, 1, 2, 3, 4, 5, 6].map((i) => keyBefore(today, end + i)));
