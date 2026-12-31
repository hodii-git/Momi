/**
 * Leaderboards for the last closed day, week and year (BUILD_PLAN.md P4-08, section 7).
 * A period closes 48 hours late, then its board never changes, except that people who opt out leave it.
 */
import type { Db, ObjectId } from 'mongodb';
import { collection, type Board, type Metric } from '../models.ts';
import { BASELINE_DAYS, leastTime, mostImproved, streak, type Days } from '../score.ts';

const DAY_MS = 86_400_000;
const key = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const METRICS = { leastTime, mostImproved, streak };
type Period = { period: string; from: string; to: string };

/** The newest day, week (Monday to Sunday) and year that ended at least 48 hours ago, everywhere on earth. */
export function closedPeriods(now: Date): Period[] {
  // 12 hours more, for the time zones that are furthest behind
  const last = Date.parse(`${key(now.getTime() - 2.5 * DAY_MS)}T00:00:00Z`) - DAY_MS;
  const sunday = last - new Date(last).getUTCDay() * DAY_MS;
  const year = new Date(last + DAY_MS).getUTCFullYear() - 1;
  return [
    { period: `day:${key(last)}`, from: key(last), to: key(last) },
    { period: `week:${key(sunday - 6 * DAY_MS)}`, from: key(sunday - 6 * DAY_MS), to: key(sunday) },
    { period: `year:${year}`, from: `${year}-01-01`, to: `${year}-12-31` },
  ];
}

/** Ties share a rank. Only a streak is better when higher, along with time saved. */
export function rank(rows: { userId: ObjectId; value: number }[], metric: Metric): Board['rows'] {
  const sorted = [...rows].sort((a, b) => (metric === 'leastTime' ? a.value - b.value : b.value - a.value) || String(a.userId).localeCompare(String(b.userId)));
  return sorted.map(({ userId, value }) => ({ userId, value, rank: 1 + sorted.findIndex((r) => r.value === value) }));
}

/** Who has leaderboards (or the wall) switched on: the newest consent record of each person decides. */
export async function optedIn(db: Db, what: 'boards' | 'wall' = 'boards'): Promise<ObjectId[]> {
  const all = await collection(db, 'consents').find({}).sort({ at: 1, _id: 1 }).toArray();
  const last = new Map(all.map((c) => [String(c.userId), c]));
  // Never anyone the owner removed, whatever they have switched on since
  const removed = new Set((await collection(db, 'users').find({ removed: true }).toArray()).map((u) => String(u._id)));
  return [...last.values()].filter((c) => c[what] && !removed.has(String(c.userId))).map((c) => c.userId);
}

/** Builds each board that does not exist yet. Safe to run often: the same input gives the same board. */
export async function buildBoards(db: Db, now = new Date()): Promise<number> {
  let built = 0;
  let people: { id: ObjectId; country: string; region: string; days: Days }[] | undefined;
  for (const { period, from, to } of closedPeriods(now)) {
    if (await collection(db, 'boards').findOne({ scope: 'world', place: '', period, metric: 'leastTime' })) continue;
    if (!people) {
      people = [];
      for (const id of await optedIn(db)) {
        const user = await collection(db, 'users').findOne({ _id: id });
        if (!user) continue;
        // Enough history for the year board, its 14-day baseline and long streaks
        const rows = await collection(db, 'days').find({ userId: id, date: { $gte: key(now.getTime() - 800 * DAY_MS) } }, { projection: { sessions: 0 } }).toArray();
        const country = (user.country ?? '').trim().toLowerCase(), region = (user.region ?? '').trim().toLowerCase();
        people.push({ id, country, region, days: Object.fromEntries(rows.map((d) => [d.date, d])) });
      }
    }
    // The world board for leastTime is written last: it marks the period as done
    for (const metric of ['streak', 'mostImproved', 'leastTime'] as const) {
      const boards = new Map<string, { scope: Board['scope']; place: string; rows: { userId: ObjectId; value: number }[] }>();
      boards.set('world:', { scope: 'world', place: '', rows: [] });
      for (const p of people) {
        const value = METRICS[metric](p.days, from, to);
        if (value === null) continue;
        const places: [Board['scope'], string][] = [['world', '']];
        if (p.country) places.push(['country', p.country]);
        if (p.country && p.region) places.push(['region', `${p.country}/${p.region}`]);
        for (const [scope, place] of places) {
          const board = boards.get(`${scope}:${place}`) ?? { scope, place, rows: [] };
          board.rows.push({ userId: p.id, value });
          boards.set(`${scope}:${place}`, board);
        }
      }
      // World last, for the same reason
      for (const { scope, place, rows } of [...boards.values()].reverse()) {
        await collection(db, 'boards').updateOne({ scope, place, period, metric },
          { $set: { rows: rank(rows, metric), closed: true, builtAt: now } }, { upsert: true });
        built++;
      }
    }
  }
  return built;
}

/** Takes one person off every board at once (opting out, or deleting the account). */
export async function removeFromBoards(db: Db, userId: ObjectId) {
  const boards = await collection(db, 'boards').find({ 'rows.userId': userId }).toArray();
  for (const b of boards) {
    const rows = b.rows.filter((r) => String(r.userId) !== String(userId));
    await collection(db, 'boards').updateOne({ _id: (b as { _id?: ObjectId })._id }, { $set: { rows: rank(rows, b.metric) } });
  }
}
