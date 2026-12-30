/** Words for an award, worked out from what was saved with it (BUILD_PLAN.md P4-21, P4-22). */
export type Metric = 'leastTime' | 'mostImproved' | 'streak';
type Saved = { source: 'board' | 'challenge'; title: string; period: string };

export const PLACES = { 1: '1st place', 2: '2nd place', 3: '3rd place' } as const;

/** A board says its metric in the title; a challenge's kind (the start of its period) decides it. */
export function metricOf(a: Saved): Metric {
  if (a.source === 'challenge') return a.period.startsWith('weekly:') ? 'streak' : a.period.startsWith('annual:') ? 'mostImproved' : 'leastTime';
  return a.title.endsWith('Longest streak') ? 'streak' : a.title.endsWith('Most improved') ? 'mostImproved' : 'leastTime';
}

const date = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString('en', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

/** "week:2026-12-21" is "Week of Dec 21, 2026"; "year:2026" is "The year 2026". */
export function periodText(period: string) {
  const [kind, from = ''] = period.split(':');
  if (/^\d{4}$/.test(from)) return `The year ${from}`;
  if (kind === 'week' || kind === 'weekly') return `Week of ${date(from)}`;
  if (kind === 'annual') return `The year ${from.slice(0, 4)}`;
  return date(from);
}

export const sourceText = (a: Saved) => (a.source === 'board' ? 'Leaderboard' : 'Challenge');
