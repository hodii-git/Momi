// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
export type ScreenId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17;
export type ModeId = 'own' | 'together' | 'referee';
export type AppId = 'tiktok' | 'instagram' | 'youtube';
export type RelationshipType = 'Friend' | 'Parent' | 'Partner' | 'Other';

export interface CrewMember {
  id: string;
  name: string;
  rarity: string;
  unlocked: boolean;
}

export interface AppState {
  screen: ScreenId;
  history: { screen: ScreenId; question: number; page: string }[];
  selectedMode: ModeId;
  selectedApps: Record<AppId, boolean>;
  dailyLimitMinutes: number;
  refereeEmail: string;
  relationship: RelationshipType;
  featuredCrewId: string;
  answers: Record<string, any>;
  question: number;
  /** The app whose own progress page is open; empty for all apps */
  focus: string;
  said: Record<string, { text: string; char: import('./components/CharacterAvatar').CharacterType }>;
  apps: { pkg: string; label: string; icon?: string }[];
  onboarded: boolean;
  trialStart: number;
  lastSeen: number;
  appLimits: Record<string, number>;
  log: import('./history').Log;
  page: string;
  pausedUntil: number;
  offDays: number[];
  bedtime: { on: boolean; start: number; end: number };
  reminder: { on: boolean; time: number };
  plan: 'Yearly' | 'Monthly';
}
