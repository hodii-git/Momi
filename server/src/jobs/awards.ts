/**
 * Stars and badges (BUILD_PLAN.md P4-19): when a board or a challenge has closed, every person in the top three gets one award,
 * saved with their numbers at that moment. An award is written once and never changes, and running the job again adds nothing.
 */
import type { Db } from 'mongodb';
import { collection, type Award, type Board, type Metric } from '../models.ts';
import { rank } from './boards.ts';
import { challengeScores } from './challenges.ts';

const DAY_MS = 86_400_000;
const key = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const WHAT: Record<Metric, string> = { leastTime: 'Least time', mostImproved: 'Most improved', streak: 'Longest streak' };
const cap = (s: string) => s.replace(/\b\w/g, (m) => m.toUpperCase());

/** "World: Least time", "Kenya: Most improved" */
export function boardTitle(b: Pick<Board, 'scope' | 'place' | 'metric'>) {
  const where = b.scope === 'world' ? 'World' : cap(b.scope === 'region' ? (b.place.split('/')[1] ?? b.place) : b.place);
  return `${where}: ${WHAT[b.metric]}`;
}

/** Ties share a rank, so everyone ranked 1 to 3 counts, even if that is more than three people. */
export function topThree<T extends { rank: number }>(rows: T[]) {
  return rows.filter((r) => r.rank >= 1 && r.rank <= 3) as (T & { rank: 1 | 2 | 3 })[];
}

/** Returns how many awards were newly saved. */
export async function awardClosed(db: Db, now = new Date()): Promise<number> {
  const awards = collection(db, 'awards');
  let saved = 0;
  const save = async (a: Omit<Award, 'earnedAt'>) => {
    const done = await awards.updateOne({ userId: a.userId, sourceId: a.sourceId, period: a.period }, { $setOnInsert: { ...a, earnedAt: now } }, { upsert: true });
    if (done.upsertedCount) saved++;
  };
  // Boards built in the last week (a board is built once, after its period closed)
  for (const b of await collection(db, 'boards').find({ closed: true, builtAt: { $gte: new Date(now.getTime() - 7 * DAY_MS) } }).toArray())
    for (const r of topThree(b.rows))
      await save({ userId: r.userId, source: 'board', sourceId: b._id, title: boardTitle(b), period: b.period, rank: r.rank, stats: { value: r.value, ranked: b.rows.length } });
  // Challenges that closed in the last 60 days and have no awards yet
  for (const c of await collection(db, 'challenges').find({ closed: true, endsOn: { $gte: key(now.getTime() - 60 * DAY_MS) } }).toArray()) {
    // Personal goals have no ranking, so no top three
    if (c.rule || await awards.findOne({ source: 'challenge', sourceId: c._id })) continue;
    const rows = rank(await challengeScores(db, c, c.endsOn), c.metric);
    for (const r of topThree(rows))
      await save({ userId: r.userId, source: 'challenge', sourceId: c._id, title: c.title, period: `${c.kind}:${c.startsOn}`, rank: r.rank, stats: { value: r.value, ranked: rows.length } });
  }
  return saved;
}
