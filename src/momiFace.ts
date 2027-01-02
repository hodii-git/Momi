import type { Mood } from './components/Momi';

/** Momi's face follows the day: pleased early on, side-eye near the limit, cross once past it. */
export const momiFace = (used: number, limit: number, paused: boolean): Mood =>
  paused ? 'wink' : used >= limit ? 'toomuch' : used > limit * 0.75 ? 'bored' : used < limit * 0.35 ? 'welcome' : 'idle';
