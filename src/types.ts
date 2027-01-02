// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
export type ScreenId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 | 20 | 21 | 22 | 23 | 24 | 25 | 26 | 27 | 28 | 29 | 30;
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
  role: 'user' | 'referee';
  /** An invite link has been shared */
  invited: boolean;
  /** The token of an opened invite link, waiting to be accepted */
  pendingInvite: string;
  /** A person to open on the referee home, set by a tapped notification or link */
  watch: { userId: string; name: string } | null;
  refereeDone: boolean;
  /** Someone with their own limits who also referees others: they keep a Referee tab */
  watching: boolean;
  relationship: RelationshipType;
  featuredCrewId: string;
  /** How many times the app has been opened; picks the friend sitting on Home */
  opens: number;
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
  /** Websites to block, as bare host names */
  sites: string[];
  offDays: number[];
  bedtime: { on: boolean; start: number; end: number };
  reminder: { on: boolean; time: number };
  plan: 'Yearly' | 'Monthly';
  /** Has read Alex's note on Home */
  welcomed: boolean;
}
