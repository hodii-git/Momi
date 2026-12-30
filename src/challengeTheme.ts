/** One look for each kind of challenge, so a daily, a weekly and a yearly one are easy to tell apart (BUILD_PLAN.md P4-17, P4-18). */
export const THEMES = {
  hourly: { label: 'Right now', bg: '#FFF0D6', dot: '#F59E0B', ink: '#B45309', icon: 'flash' },
  monthly: { label: 'Monthly', bg: '#DCF5E6', dot: '#22B36B', ink: '#15803D', icon: 'ribbon' },
  daily: { label: 'Daily', bg: '#FFE6E1', dot: '#FF6B5E', ink: '#C23A2C', icon: 'sunny' },
  weekly: { label: 'Weekly', bg: '#D8F4F6', dot: '#01B7C2', ink: '#00808A', icon: 'calendar' },
  annual: { label: 'Yearly', bg: '#EFE6FF', dot: '#8B63E8', ink: '#6C4FD8', icon: 'trophy' },
} as const;
export type ChallengeKind = keyof typeof THEMES;
