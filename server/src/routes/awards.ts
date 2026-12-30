/** Stars and badges: what a person has won, for me and for a public profile (BUILD_PLAN.md P4-20). */
import type { App, GetDb } from '../app.ts';
import { ObjectId, type Db } from 'mongodb';
import { z } from 'zod';
import { userOf } from '../auth.ts';
import { ApiError, parse } from '../http.ts';
import { collection } from '../models.ts';
import { consentOf } from './consent.ts';

const Id = z.object({ userId: z.string().regex(/^[a-f0-9]{24}$/) });

async function awardsOf(d: Db, userId: ObjectId) {
  const rows = await collection(d, 'awards').find({ userId }).sort({ earnedAt: -1, _id: -1 }).limit(200).toArray();
  const counted = await collection(d, 'awards').aggregate<{ _id: 1 | 2 | 3; n: number }>([{ $match: { userId } }, { $group: { _id: '$rank', n: { $sum: 1 } } }]).toArray();
  const count = (rank: number) => counted.find((x) => x._id === rank)?.n ?? 0;
  return {
    stars: count(1) + count(2) + count(3), first: count(1), second: count(2), third: count(3),
    awards: rows.map(({ _id, source, title, period, rank, stats, earnedAt }) => ({ id: _id, source, title, period, rank, stats, earnedAt })),
  };
}

export function awardRoutes(app: App, db: GetDb) {
  app.get('/awards', async (c) => { const d = await db(); return c.json(await awardsOf(d, await userOf(d, c))); });
  // Someone else's awards, only if they chose to share (leaderboards or the wall)
  app.get('/awards/:userId', async (c) => {
    const d = await db();
    await userOf(d, c);
    const target = new ObjectId(parse(Id, c.req.param()).userId);
    const shared = await consentOf(d, target);
    if (!shared.boards && !shared.wall) throw new ApiError(404, 'not_found', 'There is nothing to show here.');
    return c.json(await awardsOf(d, target));
  });
}
