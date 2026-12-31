// Plan and rules: BUILD_PLAN.md at the repository root (P5-03). The pure rule for when to ask for a rating (kept apart so tests need no phone libraries).
import { stats } from './history';
import type { Log } from './history';

/** A good moment: this many days in a row within the limit */
export const GOOD_STREAK = 7;
/** Wait at least this long between two asks; the store also limits how often the box can appear */
export const GAP_DAYS = 120;
/** Never ask more often than this in total */
export const MAX_ASKS = 3;

export type Asked = { times: number; last: number };

/** Pure rule: is it time to ask? */
export function timeToAsk(log: Log, asked: Asked, now = Date.now()): boolean {
  if (asked.times >= MAX_ASKS) return false;
  if (asked.times > 0 && now - asked.last < GAP_DAYS * 86400000) return false;
  return stats(log, null).streak >= GOOD_STREAK;
}
