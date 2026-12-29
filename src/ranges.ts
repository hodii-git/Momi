// Plan and rules: BUILD_PLAN.md at the repository root (P1-35). A chosen stretch of days, and how to name and slice it.
export type Mode = 'day' | 'week' | 'month' | 'year' | 'custom';
/** First and last day, 'YYYY-MM-DD' in the phone's time zone, both included. */
export type Range = { from: string; to: string; mode: Mode };

const pad = (n: number) => String(n).padStart(2, '0');
export const keyOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const dateOf = (key: string) => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d, 12); };
const shift = (d: Date, days: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + days, 12);

/** The range a tap on `anchor` gives for a mode. Weeks run Monday to Sunday. */
export function rangeFor(mode: Exclude<Mode, 'custom'>, anchor: Date): Range {
  const d = new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate(), 12);
  if (mode === 'day') return { from: keyOf(d), to: keyOf(d), mode };
  if (mode === 'week') { const monday = shift(d, -((d.getDay() + 6) % 7)); return { from: keyOf(monday), to: keyOf(shift(monday, 6)), mode }; }
  if (mode === 'month') return { from: keyOf(new Date(d.getFullYear(), d.getMonth(), 1, 12)), to: keyOf(new Date(d.getFullYear(), d.getMonth() + 1, 0, 12)), mode };
  return { from: `${d.getFullYear()}-01-01`, to: `${d.getFullYear()}-12-31`, mode };
}

/** Two taps in any order make a custom range. */
export const between = (a: string, b: string): Range => ({ from: a <= b ? a : b, to: a <= b ? b : a, mode: 'custom' });

/** Every day key in the range. */
export function daysIn(r: Range): string[] {
  const out: string[] = [];
  for (let d = dateOf(r.from); keyOf(d) <= r.to; d = shift(d, 1)) out.push(keyOf(d));
  return out;
}

/** The range of the same kind just before (-1) or after (+1), for the arrows. A custom range moves by its own length. */
export function step(r: Range, by: -1 | 1): Range {
  if (r.mode === 'custom' || r.mode === 'day' || r.mode === 'week') {
    const n = r.mode === 'day' ? 1 : r.mode === 'week' ? 7 : daysIn(r).length;
    const from = shift(dateOf(r.from), by * n), to = shift(dateOf(r.to), by * n);
    return { from: keyOf(from), to: keyOf(to), mode: r.mode };
  }
  const d = dateOf(r.from);
  return rangeFor(r.mode, r.mode === 'month' ? new Date(d.getFullYear(), d.getMonth() + by, 1) : new Date(d.getFullYear() + by, 0, 1));
}

/** One bar per day, per week, or per month, whichever keeps the chart readable. */
export const bucketOf = (r: Range): 'day' | 'week' | 'month' => {
  const n = daysIn(r).length;
  return n <= 31 ? 'day' : n <= 120 ? 'week' : 'month';
};

/** The bars of a range: a label and the day keys each bar adds up. */
export function buckets(r: Range): { label: string; days: string[] }[] {
  const days = daysIn(r), kind = bucketOf(r);
  if (kind === 'day') return days.map((k) => ({ label: days.length <= 7 ? dateOf(k).toLocaleDateString('en', { weekday: 'short' }) : String(dateOf(k).getDate()), days: [k] }));
  const groups = new Map<string, string[]>();
  for (const k of days) {
    const d = dateOf(k);
    const g = kind === 'week' ? rangeFor('week', d).from : k.slice(0, 7);
    groups.set(g, [...(groups.get(g) ?? []), k]);
  }
  return [...groups].map(([g, list]) => ({ label: kind === 'week' ? dateOf(g).toLocaleDateString('en', { month: 'short', day: 'numeric' }) : dateOf(`${g}-01`).toLocaleDateString('en', { month: 'short' }), days: list }));
}

/** 'Mon, Dec 29 – Sun, Jan 4' style text. */
export function label(r: Range): string {
  const a = dateOf(r.from), b = dateOf(r.to);
  if (r.mode === 'year') return String(a.getFullYear());
  if (r.mode === 'month') return a.toLocaleDateString('en', { month: 'long', year: 'numeric' });
  const full = (d: Date) => d.toLocaleDateString('en', { weekday: 'short', month: 'short', day: 'numeric' });
  return r.from === r.to ? full(a) : `${full(a)} – ${full(b)}`;
}
