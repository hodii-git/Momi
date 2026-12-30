/** Opens the current and next daily, weekly and yearly challenges (BUILD_PLAN.md P4-13, P4-14). */
import type { Db, ObjectId, WithId } from 'mongodb';
import { collection, type Challenge } from '../models.ts';
import { consentOf } from '../routes/consent.ts';
import { showing } from '../catalog.ts';
import { BASELINE_DAYS, leastTime, mostImproved, streak, type Days } from '../score.ts';

const DAY_MS = 86_400_000;
const key = (ms: number) => new Date(ms).toISOString().slice(0, 10);
type Wanted = Omit<Challenge, '_id' | 'closed'>;

/** The one running on `now` and the one after it, for each kind. Weeks run Monday to Sunday. */
export function schedule(now: Date): Wanted[] {
  const today = Date.parse(`${key(now.getTime())}T00:00:00Z`);
  const monday = today - ((new Date(today).getUTCDay() + 6) % 7) * DAY_MS;
  const year = new Date(today).getUTCFullYear();
  return [0, 1].flatMap((n): Wanted[] => [
    { kind: 'daily', title: 'Daily focus', metric: 'leastTime', startsOn: key(today + n * DAY_MS), endsOn: key(today + n * DAY_MS) },
    { kind: 'weekly', title: '7-Day Focus', metric: 'streak', startsOn: key(monday + n * 7 * DAY_MS), endsOn: key(monday + (n * 7 + 6) * DAY_MS) },
    { kind: 'annual', title: 'Year of less', metric: 'mostImproved', startsOn: `${year + n}-01-01`, endsOn: `${year + n}-12-31` },
  ]);
}

/** Safe to run often: a challenge is only written if it is missing. Ones that ended 48 hours ago are closed. */
export async function openChallenges(db: Db, now = new Date()) {
  const challenges = collection(db, 'challenges');
  for (const c of schedule(now))
    await challenges.updateOne({ kind: c.kind, startsOn: c.startsOn, title: c.title }, { $setOnInsert: { ...c, closed: false } }, { upsert: true });
  const over = await challenges.find({ closed: false, endsOn: { $lt: key(now.getTime() - 2 * DAY_MS) } }).toArray();
  for (const c of over) await challenges.updateOne({ _id: c._id }, { $set: { closed: true } });
}

/** Makes sure the catalogue challenges on show right now exist, and returns their ids. */
export async function openRotating(db: Db, now = new Date()) {
  const challenges = collection(db, 'challenges');
  const wanted = showing(now);
  // One read for what is already there, so opening the list stays quick from a phone
  const find = () => challenges.find({ startsOn: { $in: [...new Set(wanted.map((w) => w.startsOn))] } }).toArray();
  const key = (c: { kind: string; startsOn: string; title: string }) => `${c.kind}|${c.startsOn}|${c.title}`;
  let have = new Map((await find()).map((c) => [key(c), c._id]));
  const missing = wanted.filter((w) => !have.has(key(w)));
  if (missing.length) {
    await Promise.all(missing.map(({ kind, title, rule, startsOn, endsOn }) =>
      challenges.updateOne({ kind, startsOn, title }, { $setOnInsert: { kind, title, rule, metric: 'leastTime', startsOn, endsOn, closed: false } }, { upsert: true })));
    have = new Map((await find()).map((c) => [key(c), c._id]));
  }
  return wanted.map((w) => have.get(key(w))!);
}

const SCORES = { leastTime, mostImproved, streak };

/** Everyone who joined and still shares, with their score over the finished days up to `to` (used by the ranking and by awards). */
export async function challengeScores(db: Db, challenge: WithId<Challenge>, to: string) {
  const { _id, metric, startsOn } = challenge;
  const scores: { userId: ObjectId; value: number; name: string; avatar: string }[] = [];
  if (to < startsOn) return scores;
  const from = new Date(Date.parse(`${startsOn}T00:00:00Z`) - (metric === 'mostImproved' ? BASELINE_DAYS * DAY_MS : 0)).toISOString().slice(0, 10);
  for (const entry of await collection(db, 'entries').find({ challengeId: _id }).toArray()) {
    if (!(await consentOf(db, entry.userId)).boards) continue;
    const user = await collection(db, 'users').findOne({ _id: entry.userId });
    if (!user?.displayName) continue;
    const days = await collection(db, 'days').find({ userId: entry.userId, date: { $gte: from, $lte: to } }, { projection: { sessions: 0 } }).toArray();
    const value = SCORES[metric](Object.fromEntries(days.map((x) => [x.date, x])) as Days, startsOn, to);
    if (value !== null) scores.push({ userId: entry.userId, value, name: user.displayName, avatar: user.avatar ?? '' });
  }
  return scores;
}
