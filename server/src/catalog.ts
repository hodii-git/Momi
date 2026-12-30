/**
 * The rotating challenges. Many are designed here; a few of each kind show at a time and change on their own
 * timeline: every 3 hours, day, week, month or year. The pick depends only on the date, so everyone sees the same ones.
 */
export type Kind = 'hourly' | 'daily' | 'weekly' | 'monthly' | 'annual';
export type AppKey = 'all' | 'tiktok' | 'instagram' | 'youtube';
/** avoid: not at all. minutes: at most n. opens: at most n times. longest: no single visit over n minutes. */
export type Rule = { type: 'avoid' | 'minutes' | 'opens' | 'longest'; app: AppKey; n: number; hours?: number };
export type Template = { kind: Kind; title: string; rule: Rule };

export const APP_NAMES: Record<AppKey, string> = { all: 'social apps', tiktok: 'TikTok', instagram: 'Instagram', youtube: 'YouTube' };
const APPS: AppKey[] = ['tiktok', 'instagram', 'youtube'];

const span = (kind: Kind, hours?: number) => ({ hourly: `next ${hours === 1 ? 'hour' : `${hours} hours`}`, daily: 'today', weekly: 'this week', monthly: 'this month', annual: 'this year' })[kind];
const mins = (n: number) => (n < 60 ? `${n} min` : n % 60 ? `${Math.floor(n / 60)}h ${n % 60}m` : `${n / 60}h`);
/** Long stretches are judged on the daily average, short ones on every day. */
export const averaged = (kind: Kind) => kind === 'monthly' || kind === 'annual';

export function title(kind: Kind, { type, app, n, hours }: Rule) {
  const name = APP_NAMES[app];
  const each = kind === 'hourly' ? '' : averaged(kind) ? ' a day on average' : kind === 'weekly' ? ' every day' : '';
  if (type === 'avoid') return `No ${name} ${span(kind, hours)}`;
  if (type === 'minutes') return `Under ${mins(n)} on ${name}${each} ${span(kind, hours)}`;
  if (type === 'opens') return `Open ${name} ${n} times or fewer${each} ${span(kind, hours)}`;
  return `No ${name} visit over ${mins(n)} ${span(kind, hours)}`;
}

export function about(kind: Kind, rule: Rule) {
  const name = rule.app === 'all' ? 'your limited apps' : APP_NAMES[rule.app];
  const when = kind === 'hourly' ? `From the moment you join, for ${rule.hours} hour${rule.hours === 1 ? '' : 's'}`
    : kind === 'daily' ? 'The whole day, from midnight' : averaged(kind) ? `On average over the ${kind === 'annual' ? 'year' : 'month'}` : 'Every day of the week';
  const what = rule.type === 'avoid' ? `do not open ${name}` : rule.type === 'minutes' ? `stay at or under ${mins(rule.n)} on ${name}`
    : rule.type === 'opens' ? `open ${name} no more than ${rule.n} times` : `keep every visit to ${name} at ${mins(rule.n)} or less`;
  return `${when}: ${what}.`;
}

const make = (kind: Kind, type: Rule['type'], app: AppKey, n: number, hours?: number): Template => {
  const rule: Rule = { type, app, n, ...(hours && { hours }) };
  return { kind, rule, title: title(kind, rule) };
};
const each = (apps: AppKey[], fn: (app: AppKey) => Template[]) => apps.flatMap(fn);

export const CATALOG: Template[] = [
  ...each(['all', ...APPS], (a) => [make('hourly', 'avoid', a, 0, 3), make('hourly', 'avoid', a, 0, 1)]),
  make('hourly', 'opens', 'all', 3, 3), make('hourly', 'minutes', 'all', 15, 3), make('hourly', 'longest', 'all', 5, 3),

  ...each(APPS, (a) => [make('daily', 'avoid', a, 0), make('daily', 'minutes', a, 15), make('daily', 'minutes', a, 30), make('daily', 'opens', a, 5), make('daily', 'opens', a, 10), make('daily', 'longest', a, 10)]),
  make('daily', 'avoid', 'all', 0), ...[30, 60, 90].map((n) => make('daily', 'minutes', 'all', n)),
  ...[10, 20, 30].map((n) => make('daily', 'opens', 'all', n)), ...[5, 10, 20].map((n) => make('daily', 'longest', 'all', n)),

  ...each(APPS, (a) => [make('weekly', 'avoid', a, 0), make('weekly', 'minutes', a, 30), make('weekly', 'opens', a, 10)]),
  make('weekly', 'minutes', 'all', 60), make('weekly', 'minutes', 'all', 120), make('weekly', 'opens', 'all', 25), make('weekly', 'longest', 'all', 20),

  ...each(APPS, (a) => [make('monthly', 'minutes', a, 30), make('monthly', 'opens', a, 8)]),
  make('monthly', 'minutes', 'all', 90), make('monthly', 'opens', 'all', 25),

  make('annual', 'minutes', 'all', 60), make('annual', 'minutes', 'all', 120), make('annual', 'opens', 'all', 20),
  ...each(APPS, (a) => [make('annual', 'minutes', a, 30)]),
];

/** How many of each kind show at once. */
export const SHOWN: Record<Kind, number> = { hourly: 3, daily: 6, weekly: 4, monthly: 3, annual: 2 };

const DAY_MS = 86_400_000;
const key = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 13; return Math.imul(h, 1274126177) >>> 0; };

/** The dates of the period each kind is in (UTC, weeks from Monday), and what tells one rotation from the next. */
export function period(kind: Kind, now: Date) {
  const today = Date.parse(`${key(now.getTime())}T00:00:00Z`);
  const y = now.getUTCFullYear(), m = now.getUTCMonth();
  if (kind === 'hourly') return { startsOn: key(today), endsOn: key(today), slot: `${key(today)}/${Math.floor(now.getUTCHours() / 3)}` };
  if (kind === 'daily') return { startsOn: key(today), endsOn: key(today), slot: key(today) };
  if (kind === 'weekly') { const monday = today - ((new Date(today).getUTCDay() + 6) % 7) * DAY_MS; return { startsOn: key(monday), endsOn: key(monday + 6 * DAY_MS), slot: key(monday) }; }
  if (kind === 'monthly') return { startsOn: key(Date.UTC(y, m, 1)), endsOn: key(Date.UTC(y, m + 1, 0)), slot: key(Date.UTC(y, m, 1)) };
  return { startsOn: `${y}-01-01`, endsOn: `${y}-12-31`, slot: `${y}` };
}

/** The ones on show right now. */
export function showing(now: Date) {
  return (Object.keys(SHOWN) as Kind[]).flatMap((kind) => {
    const { startsOn, endsOn, slot } = period(kind, now);
    return CATALOG.filter((t) => t.kind === kind).map((t) => ({ t, order: hash(`${slot}|${t.title}`) }))
      .sort((a, b) => a.order - b.order).slice(0, SHOWN[kind]).map(({ t }) => ({ ...t, startsOn, endsOn }));
  });
}
