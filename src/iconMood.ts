/** Which launcher icon today has earned. Pure, so it is tested without a phone. */
export type IconMood = 'great' | 'good' | 'close' | 'over';

/** Green only for a day that is nearly done and went really well: at most this share of the limit used, from this hour on */
export const GREAT_SHARE = 0.5;
export const GREAT_FROM_HOUR = 18;

export const iconMood = (used: number, limit: number, hour = 0): IconMood =>
  limit > 0 && used > limit ? 'over'
    : limit > 0 && used >= limit * 0.8 ? 'close'
    : limit > 0 && used <= limit * GREAT_SHARE && hour >= GREAT_FROM_HOUR ? 'great'
    : 'good';
