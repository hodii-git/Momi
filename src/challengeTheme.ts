/** One calm look for every challenge (white card, aqua edge, teal and navy); the app's own icon says what it is about. Kinds differ by their label. */
const look = { bg: '#FFFFFF', dot: '#01B7C2', ink: '#00808A', tint: '#E6F8FA', edge: '#E3F1F4' };
export const THEMES = {
  hourly: { label: 'Right now', ...look, icon: 'flash' },
  monthly: { label: 'Monthly', ...look, icon: 'ribbon' },
  daily: { label: 'Daily', ...look, icon: 'sunny' },
  weekly: { label: 'Weekly', ...look, icon: 'calendar' },
  annual: { label: 'Yearly', ...look, icon: 'trophy' },
} as const;
export type ChallengeKind = keyof typeof THEMES;
