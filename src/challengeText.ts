/** Words for challenges: what each one asks, and how long it has left. */
import { fmtMins } from './context/MomiContext';
import type { Challenge } from './api';

const DAY_MS = 86_400_000;
/** The server dates challenges in UTC. */
const today = () => new Date().toISOString().slice(0, 10);
const days = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS);
const plural = (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`;

export function timeLeft(c: Challenge) {
  const now = today();
  if (c.startsOn > now) return `Starts in ${plural(days(now, c.startsOn))}`;
  if (c.endsOn < now) return 'Ended';
  const after = days(now, c.endsOn);
  return after ? `${plural(after + 1)} left` : 'Ends today';
}

export const RULES: Record<Challenge['metric'], { short: string; long: string }> = {
  leastTime: { short: 'Least time on your apps wins', long: 'Lowest average time a day on your limited apps wins. Every day of the challenge needs a record.' },
  streak: { short: 'Longest run within your limits wins', long: 'The longest run of days within your limits wins. Every day of the challenge needs a record.' },
  mostImproved: { short: 'Most time saved wins', long: 'Most minutes a day saved against your own 14 days before the start wins. It needs at least 7 earlier days.' },
};

export function score(metric: Challenge['metric'], value: number) {
  const n = Math.round(value);
  if (metric === 'streak') return plural(n);
  if (metric === 'mostImproved') return `${n < 0 ? '+' : '−'}${fmtMins(Math.abs(n))}`;
  return fmtMins(n);
}
