/** The shape of every MongoDB collection (BUILD_PLAN.md section 6). Dates are stored as Date, days as 'YYYY-MM-DD'. */
import type { Collection, Db, ObjectId } from 'mongodb';

export type Role = 'user' | 'referee';
export type LocalDate = string;

export type User = {
  _id?: ObjectId; name?: string;
  /** Taken off the wall and every ranking by the owner; they cannot switch sharing back on */
  removed?: boolean; displayName?: string; avatar?: string; role: Role;
  timeZone?: string; country?: string; region?: string; answers?: Record<string, unknown>;
  trialStartedAt?: Date; createdAt: Date; gender?: string;
};
export type Session = { tokenHash: string; userId: ObjectId; createdAt: Date };
export type Link = {
  _id?: ObjectId; fromUserId: ObjectId; toUserId?: ObjectId; tokenHash: string;
  type: 'referee' | 'partner' | 'friend'; status: 'pending' | 'accepted'; createdAt: Date;
  /** Only while pending: an unused invite is deleted after this */
  expiresAt?: Date;
};
export type DayStats = {
  userId: ObjectId; date: LocalDate; apps: Record<string, number>; limit: number;
  limits: Record<string, number>; off: boolean; receivedAt: Date;
  /** What the phone calls each app */
  names?: Record<string, string>;
  /** Every time an app was on screen: start (epoch ms) and seconds. Opens, longest and shortest, time of day all come from this. */
  sessions?: { app: string; at: number; secs: number }[];
};
export type Device = { userId: ObjectId; pushToken: string; updatedAt: Date };
export type Consent = { userId: ObjectId; wall: boolean; boards: boolean; textVersion: string; at: Date };
export type Metric = 'leastTime' | 'mostImproved' | 'streak';
export type Board = {
  scope: 'friends' | 'region' | 'country' | 'world'; place: string; period: string; metric: Metric;
  rows: { userId: ObjectId; value: number; rank: number }[]; closed: boolean; builtAt: Date;
};
export type Challenge = {
  _id?: ObjectId; kind: 'hourly' | 'daily' | 'weekly' | 'monthly' | 'annual'; title: string; metric: Metric;
  /** A personal goal from the catalogue. Without one, the challenge ranks everyone by `metric`. */
  rule?: import('./catalog.ts').Rule;
  startsOn: LocalDate; endsOn: LocalDate; closed: boolean; left?: number;
};
export type Entry = { challengeId: ObjectId; userId: ObjectId; joinedAt: Date };
export type Award = {
  userId: ObjectId; source: 'board' | 'challenge'; sourceId: ObjectId; title: string; period: string;
  rank: 1 | 2 | 3; stats: Record<string, number>; earnedAt: Date;
};
export type Report = { messageId?: ObjectId; text?: string; fromUserId: ObjectId; aboutUserId: ObjectId; reason: string; status: 'open' | 'closed'; createdAt: Date };
export type Block = { userId: ObjectId; blockedUserId: ObjectId; createdAt: Date };
export type Message = {
  _id?: ObjectId; userId: ObjectId; text: string; createdAt: Date;
  /** The text without case, spaces or punctuation, to catch repeats */
  key?: string;
  /** Taken down after enough reports */
  hidden?: boolean;
};
export type Feedback = { userId: ObjectId; from: 'user' | 'owner'; text: string; createdAt: Date };
export type Subscription = { userId: ObjectId; plan: 'Monthly' | 'Yearly'; state: 'trial' | 'active' | 'expired'; expiresAt: Date; updatedAt: Date };

/** When the free trial first started, by account or by phone (a hashed Android id). Outlives the account on purpose. */
export type Trial = { _id: string; startedAt: Date };

/** Values the owner sets by hand, e.g. _id 'storeRating' with the real average and count from Play Console. */
export type Setting = { _id: string; average?: number; count?: number };

/** Request counts, shared by all functions. Deleted when the window ends. */
export type Rate = { key: string; count: number; expiresAt: Date };

/** One thing the owner did on the admin screen. */
export type Audit = { action: string; target: string; ip: string; at: Date };

export type Collections = {
  users: User; sessions: Session; links: Link; days: DayStats; devices: Device;
  consents: Consent; boards: Board; challenges: Challenge; entries: Entry; awards: Award;
  reports: Report; blocks: Block; messages: Message; feedback: Feedback; subscriptions: Subscription; rates: Rate; trials: Trial; settings: Setting; audit: Audit;
};

export const collection = <K extends keyof Collections>(db: Db, name: K): Collection<Collections[K]> =>
  db.collection<Collections[K]>(name);
