/** Words for challenges: what each one asks, and how long it has left. */
import { fmtMins } from './context/MomiContext';
import type { Challenge } from './api';

const DAY_MS = 86_400_000;
/** The server dates challenges in UTC. */
const today = () => new Date().toISOString().slice(0, 10);
const days = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS);
const plural = (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`;

export function timeLeft(c: Challenge) {
  if (c.kind === 'hourly') return c.rule?.hours === 1 ? '1 hour from when you join' : `${c.rule?.hours ?? 3} hours from when you join`;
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

export const people = (n: number) => `${n} ${n === 1 ? 'person' : 'people'} in`;

const clock = (ms: number) => { const m = Math.max(0, Math.ceil(ms / 60000)); return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`; };

/** Where I stand in a goal I joined. */
export function standing(c: Pick<Challenge, 'progress' | 'rule'>) {
  const p = c.progress;
  if (!p) return '';
  if (p.state === 'untracked') return 'Add this app to your limited apps to take part';
  if (p.state === 'failed') return 'Missed this one';
  if (p.state === 'done') return 'You did it 🎉';
  if (p.state === 'waiting') return 'Time is up. Checking with your phone';
  if (p.state === 'nodata') return 'Some days are missing';
  const left = p.until ? `${clock(p.until - Date.now())} to go` : 'On track';
  if (!p.max) return left;
  return c.rule?.type === 'opens' ? `${left} · ${p.used} of ${p.max} opens` : `${left} · ${p.used} of ${p.max} min`;
}

