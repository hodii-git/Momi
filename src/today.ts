import { useMomi } from './context/MomiContext';
import { useUsage, minutesOf } from './usage';

/** Today on this phone: each app's minutes, the total, the daily limit and what is left of it. */
export function useToday() {
  const { state } = useMomi();
  const days = useUsage();
  const rows = state.apps.map((a) => ({ ...a, minutes: minutesOf(days[0], a.pkg) }));
  const used = rows.reduce((n, r) => n + r.minutes, 0);
  return { rows, used, limit: state.dailyLimitMinutes, left: state.dailyLimitMinutes - used };
}

export type TodayMood = 'wink' | 'toomuch' | 'bored' | 'welcome' | 'idle';
/** Momi's face for the day: the same on the Screen time tab and on Home. */
export const todayMood = (used: number, limit: number, paused: boolean): TodayMood =>
  paused ? 'wink' : used >= limit ? 'toomuch' : used > limit * 0.75 ? 'bored' : used < limit * 0.35 ? 'welcome' : 'idle';
