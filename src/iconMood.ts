/** Which launcher icon today has earned. Pure, so it is tested without a phone. */
export type IconMood = 'good' | 'close' | 'over';

export const iconMood = (used: number, limit: number): IconMood => (limit > 0 && used > limit ? 'over' : limit > 0 && used >= limit * 0.8 ? 'close' : 'good');
