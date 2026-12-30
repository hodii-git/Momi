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
  // Plain counts: the app's direct driver has no aggregate
  const [first, second, third] = await Promise.all(([1, 2, 3] as const).map((rank) => collection(d, 'awards').countDocuments({ userId, rank })));
  return {
    stars: first + second + third, first, second, third,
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
