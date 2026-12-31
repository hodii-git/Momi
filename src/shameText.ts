/** The fixed words around a person's numbers on the wall (BUILD_PLAN.md P4-26). Every figure comes from their phone. */
type Stats = { date: string; minutes: number; vsWeek: number | null; vsWeeks: number | null; daysAYear: number; averageMinutes: number };

const time = (m: number) => (m < 60 ? `${m}m` : `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m`);
const when = (date: string, today: string) => (date === today ? 'today' : `on ${new Date(`${date}T12:00:00Z`).toLocaleDateString('en', { month: 'short', day: 'numeric', timeZone: 'UTC' })}`);

export const theirs = (me: boolean, gender: string) => (me ? 'Your' : gender === 'Man' ? 'His' : gender === 'Woman' ? 'Her' : 'Their');

const change = (percent: number, than: string) => (percent === 0 ? `the same as ${than}` : `${Math.abs(percent)}% ${percent > 0 ? 'more' : 'less'} than ${than}`);

export function headline(name: string, me: boolean, s: Stats, today: string) {
  const compared = [s.vsWeek !== null && change(s.vsWeek, 'the past week'), s.vsWeeks !== null && change(s.vsWeeks, 'the weeks before')].filter(Boolean);
  return `Hey, ${name} scrolled for ${time(s.minutes)} ${when(s.date, today)}.${compared.length ? ` That’s ${compared.join(', and ')}.` : ''}`;
}

export function pace(me: boolean, gender: string, s: Stats) {
  const who = me ? 'you are' : gender === 'Man' ? 'he is' : gender === 'Woman' ? 'she is' : 'they are';
  const whose = theirs(me, gender).toLowerCase();
  const span = s.daysAYear >= 1 ? `${s.daysAYear} whole ${s.daysAYear === 1 ? 'day' : 'days'}` : `${Math.round((s.averageMinutes * 365) / 60)} hours`;
  return `At this rate ${who} set to spend ${span} of ${whose} year scrolling.`;
}

/** For someone whose phone has gone quiet. */
export function quiet(name: string, since: string, improved: boolean) {
  const from = new Date(`${since}T12:00:00Z`).toLocaleDateString('en', { month: 'short', day: 'numeric', timeZone: 'UTC' });
  return `${name} stopped reporting on ${from}.${improved ? ' They had been cutting down. Hope they’re doing well.' : ''}`;
}

/** How long one visit lasts. */
export const visit = (secs: number) => (secs < 60 ? `${secs}s` : secs < 3600 ? `${Math.round(secs / 60)}m` : time(Math.round(secs / 60)));
