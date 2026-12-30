/** Opens the current and next daily, weekly and yearly challenges (BUILD_PLAN.md P4-13, P4-14). */
import type { Db } from 'mongodb';
import { collection, type Challenge } from '../models.ts';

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
