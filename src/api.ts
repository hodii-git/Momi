// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
/** Momi's server. No emails or passwords: the phone makes itself an account and keeps the token. */
import Usage from '../modules/momi-usage';
import { Platform, Share } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { MONGO, directFetch } from './direct';

/** Set when the app is built. Empty until the server is live, and then nothing is sent anywhere. */
export const API = MONGO ? 'direct' : (process.env.EXPO_PUBLIC_API_URL || '').replace(/\/$/, '');

const KEY = 'momi.token';
const web = Platform.OS === 'web';
const readToken = () => (web ? AsyncStorage.getItem(KEY) : SecureStore.getItemAsync(KEY));
const saveToken = (token: string) => (web ? AsyncStorage.setItem(KEY, token) : SecureStore.setItemAsync(KEY, token));
const dropToken = () => (web ? AsyncStorage.removeItem(KEY) : SecureStore.deleteItemAsync(KEY));

export type Role = 'user' | 'referee';
export type InviteType = 'referee' | 'partner' | 'friend';
export type Friend = { id: string; userId: string; displayName: string; avatar: string };
export type Person = { id: string; type: InviteType; side: 'watcher' | 'watching'; userId: string; name: string };

async function call<T>(method: string, path: string, body?: object): Promise<T> {
  if (!API) throw new Error('Momi’s server is not live yet.');
  const token = await readToken();
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), 15000);
  try {
    const init = {
      method, signal: stop.signal, body: body && JSON.stringify(body),
      headers: { ...(body && { 'content-type': 'application/json' }), ...(token && { authorization: `Bearer ${token}` }) },
    };
    const res = await (MONGO ? directFetch(path, init) : fetch(API + path, init)).catch(() => { throw new Error('No connection. Please try again.'); });
    const data = res.status === 204 ? undefined : await res.json().catch(() => undefined);
    if (!res.ok) throw new Error(data?.error?.message || 'Something went wrong. Please try again.');
    return data as T;
  } finally {
    clearTimeout(timer);
  }
}

/** Makes the account the first time; afterwards keeps the name and role up to date. */
/** Name and picture as the people linked to you see them. Nothing is sent until an account exists. */
export async function updateProfile(name: string, avatar: string) {
  if (API && (await readToken())) await call('PATCH', '/me', { avatar, ...(name.trim() && { name: name.trim().slice(0, 30) }) });
}

export async function ensureAccount(name: string, role: Role) {
  const profile = { name: name.trim().slice(0, 30), role };
  if (await readToken()) return void (await call('PATCH', '/me', profile));
  const { token } = await call<{ token: string }>('POST', '/accounts', profile);
  await saveToken(token);
}

/** Tells the database when the trial started and gets back the earliest date it knows for this account or phone. */
export const claimTrial = async (startedAt: number) =>
  (await call<{ startedAt: number }>('POST', '/me/trial', { startedAt, device: Usage.deviceId() })).startedAt;

/** True when the server is live and this phone has an account. */
export const signedIn = async () => !!API && !!(await readToken());
/** Up to 31 days at a time; sending a day again replaces it. */
export async function putDays(days: object[]) {
  for (let i = 0; i < days.length; i += 31) await call('PUT', '/stats/days', { days: days.slice(i, i + 31) });
}

/** This account's own saved days, sessions included. Up to a year at a time. */
export const myDays = (from: string, to: string) =>
  call<{ days: { date: string; apps: Record<string, number>; sessions?: import('./insights').Session[] }[] }>('GET', `/stats/days?from=${from}&to=${to}`);

/** Totals per app per day of someone you watch (never their sessions). Up to a year at a time. */
export const personDays = (userId: string, from: string, to: string) =>
  call<import('./subject').PersonResponse>('GET', `/people/${userId}/days?from=${from}&to=${to}`);

export const readInvite = (token: string) => call<{ type: InviteType; from: string }>('GET', `/invites/${token}`);
export const acceptInvite = (token: string) => call<{ type: InviteType; from: string }>('POST', `/invites/${token}/accept`);
export const people = async () => (API && (await readToken()) ? call<Person[]>('GET', '/links') : []);
export const friends = async () => (API && (await readToken()) ? call<Friend[]>('GET', '/friends') : []);
export const removePerson = (id: string) => call<void>('DELETE', `/links/${id}`);

export type StoreRating = { average: number; count: number };
export const storeRating = async () => (API ? call<StoreRating | null>('GET', '/rating') : null);

export type FeedbackLine = { from: 'user' | 'owner'; text: string; at: string };
export const myFeedback = async () => (API && (await readToken()) ? call<FeedbackLine[]>('GET', '/feedback') : []);
export const sendFeedback = (text: string) => call<void>('POST', '/feedback', { text });

export type ChatMessage = { id: string; userId: string; name: string; avatar: string; text: string; at: number; mine: boolean };
export const chatPage = (before?: number) => call<{ messages: ChatMessage[]; more: boolean }>('GET', `/chat${before ? `?before=${before}` : ''}`);
export const chatSend = (text: string) => call<ChatMessage>('POST', '/chat', { text });
export const chatDelete = (id: string) => call<void>('DELETE', `/chat/${id}`);
export const chatReport = (id: string, reason: string) => call('POST', `/chat/${id}/report`, { reason });
/** The display name this account chats under, or '' when it has not chosen one. */
export const chatName = async () => ((await readToken()) ? (await call<{ displayName?: string }>('GET', '/me')).displayName ?? '' : '');
export async function joinChat(displayName: string, name: string, role: Role, avatar: string) {
  await ensureAccount(name, role);
  await call('PATCH', '/me', { displayName, avatar });
}

export type Sharing = { wall: boolean; boards: boolean; displayName: string; country: string; region: string };

/** What this account shares now. An account that does not exist yet shares nothing. */
export async function mySharing(): Promise<Sharing> {
  if (!(await readToken())) return { wall: false, boards: false, displayName: '', country: '', region: '' };
  const [me, consent] = await Promise.all([
    call<{ displayName?: string; country?: string; region?: string }>('GET', '/me'),
    call<{ wall: boolean; boards: boolean }>('GET', '/me/consent'),
  ]);
  return { wall: consent.wall, boards: consent.boards, displayName: me.displayName ?? '', country: me.country ?? '', region: me.region ?? '' };
}

export async function saveSharing({ wall, boards, displayName, country, region }: Sharing, who: { name: string; role: Role; avatar: string; gender?: string }) {
  await ensureAccount(who.name, who.role);
  const consent = () => call('PUT', '/me/consent', { wall, boards, textVersion: '3' });
  const profile = () => call('PATCH', '/me', { avatar: who.avatar, country, region, ...(wall && who.gender && { gender: who.gender }), ...(displayName && { displayName }) });
  // Switching off goes first, so it holds even if the rest fails. Switching on goes last, once the name is accepted.
  if (!wall && !boards) { await consent(); await profile(); } else { await profile(); await consent(); }
}

export type BoardScope = 'friends' | 'region' | 'country' | 'world';
export type BoardPeriod = 'day' | 'week' | 'year';
export type BoardRow = { userId: string; rank: number; value: number; name: string; avatar: string; me: boolean };
export type BoardPage = { rows: BoardRow[]; mine: BoardRow | null; total: number; sharing: boolean; needsPlace: boolean };

/** null when this build has no server or the phone has no account yet. */
export const leaderboard = async (scope: BoardScope, period: BoardPeriod, page = 0) =>
  API && (await readToken()) ? call<BoardPage>('GET', `/boards?scope=${scope}&period=${period}&page=${page}`) : null;

export type Progress = { state: 'going' | 'done' | 'failed' | 'waiting' | 'nodata' | 'untracked'; used: number; max: number; until?: number };
export type Challenge = {
  id: string; kind: 'hourly' | 'daily' | 'weekly' | 'monthly' | 'annual'; title: string; metric: 'leastTime' | 'mostImproved' | 'streak';
  startsOn: string; endsOn: string; joined?: boolean; people: number;
  /** Only on personal goals (the rest are ranked) */
  about?: string; app?: 'all' | 'tiktok' | 'instagram' | 'youtube'; rule?: { type: 'avoid' | 'minutes' | 'opens' | 'longest'; hours?: number }; progress?: Progress;
};
export type GoalRow = { name: string; avatar: string; me: boolean; state: Progress['state']; used: number };
export type GoalCounts = { inside: number; going: number; done: number; failed: number; unknown: number };
/** A goal comes with counts and who is named (only people who switched leaderboards on); a ranked challenge with ranked rows. */
export type ChallengeDetail = Challenge & { joined: boolean; daysDone: number; daysTotal: number; rows: Omit<BoardRow, 'userId'>[]; mine: Omit<BoardRow, 'userId'> | null; total: number; counts?: GoalCounts; standing?: GoalRow[]; hidden?: number; left?: number; before?: number };

/** null when this phone has no account yet. */
export const challenges = async () => (API && (await readToken()) ? call<{ current: Challenge[]; next: Challenge[] }>('GET', '/challenges') : null);
export const challengeDetail = (id: string) => call<ChallengeDetail>('GET', `/challenges/${id}`);
export async function joinChallenge(id: string, who: { name: string; role: Role }) {
  await ensureAccount(who.name, who.role);
  await call('POST', `/challenges/${id}/join`);
}
export const leaveChallenge = (id: string) => call('DELETE', `/challenges/${id}/join`);

export type Award = { id: string; source: 'board' | 'challenge'; title: string; period: string; rank: 1 | 2 | 3; stats: { value: number; ranked: number }; earnedAt: string };
export type Awards = { stars: number; first: number; second: number; third: number; awards: Award[] };

/** My stars and badges. null when this phone has no account yet. */
export const myAwards = async () => (API && (await readToken()) ? call<Awards>('GET', '/awards') : null);

export type WallRow = { userId: string; name: string; avatar: string; value: number; me: boolean };
export type WallData = { from: string; to: string; people?: number; left?: { userId: string; name: string; avatar: string; since: string; improved: boolean }[]; most: WallRow[]; worse: WallRow[]; apps: { app: string; rows: WallRow[] }[] };

/** 'locked' until this account shares with the wall; nothing of anyone else is asked for before that. */
export async function wall(): Promise<WallData | 'locked'> {
  if (!(await readToken()) || !(await call<{ wall: boolean }>('GET', '/me/consent')).wall) return 'locked';
  return call<WallData>('GET', '/wall');
}

export type AppStat = { app: string; name: string; minutes: number; opens: number; averageSecs: number; longest: number };
export type WallPerson = {
  userId: string; name: string; avatar: string; gender: string; me: boolean;
  stats: null | { date: string; minutes: number; vsWeek: number | null; vsWeeks: number | null; daysAYear: number; averageMinutes: number; days: number; apps: AppStat[] };
};
export const wallPerson = (userId: string) => call<WallPerson>('GET', `/wall/${userId}`);

export const reportPerson = (userId: string, reason: string) => call('POST', '/reports', { userId, reason });
export const blockPerson = (userId: string) => call('POST', `/blocks/${userId}`);
export const unblockPerson = (userId: string) => call('DELETE', `/blocks/${userId}`);
export const blockedPeople = async () => (API && (await readToken()) ? call<{ userId: string; name: string }[]>('GET', '/blocks') : []);

export async function deleteAccount() {
  if (API && (await readToken())) await call('DELETE', '/me');
  await dropToken();
}

/** momi://invite/<token> */
export const inviteIn = (url: string | null) => /^momi:\/\/invite\/([\w-]{20,64})/.exec(url || '')?.[1] || '';

/** Opens the phone's share sheet (WhatsApp, Signal and the rest) with a one-person invite. */
export async function shareInvite(type: InviteType, name: string) {
  let link = '';
  if (API) {
    await ensureAccount(name, 'user');
    const invite = await call<{ token: string; url: string }>('POST', '/invites', { type });
    link = MONGO ? `momi://invite/${invite.token}` : invite.url;
  }
  const ask = type === 'friend' ? 'Add me on Momi and let’s see who spends less time on their phone.' : type === 'partner' ? 'Join me on Momi so we can keep each other off our phones.' : 'Be my Momi referee and keep me honest about my screen time.';
  const result = await Share.share({ message: link ? `${ask}\n${link}` : ask });
  return result?.action !== Share.dismissedAction;
}
