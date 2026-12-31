/** Report and block a person (BUILD_PLAN.md P4-28). A block hides each from the other everywhere. */
import { ObjectId, type Db } from 'mongodb';
import { z } from 'zod';
import type { App, GetDb } from '../app.ts';
import { userOf } from '../auth.ts';
import { ApiError, parse, readBody } from '../http.ts';
import { collection } from '../models.ts';

const Id = z.object({ userId: z.string().regex(/^[a-f0-9]{24}$/) });
export const REASONS = ['Offensive name', 'Harassment', 'Something else'] as const;
const Report = Id.extend({ reason: z.enum(REASONS) });

/** Everyone this person blocked, and everyone who blocked them. */
export async function blockedFor(d: Db, userId: ObjectId): Promise<Set<string>> {
  const rows = await collection(d, 'blocks').find({ $or: [{ userId }, { blockedUserId: userId }] }).toArray();
  return new Set(rows.map((b) => String(userId.equals(b.userId) ? b.blockedUserId : b.userId)));
}

export function moderationRoutes(app: App, db: GetDb) {
  const other = async (d: Db, me: ObjectId, id: string) => {
    const userId = new ObjectId(id);
    if (me.equals(userId) || !(await collection(d, 'users').findOne({ _id: userId }))) throw new ApiError(404, 'not_found', 'No such person.');
    return userId;
  };

  app.post('/reports', async (c) => {
    const d = await db(), fromUserId = await userOf(d, c);
    const body = parse(Report, await readBody(c));
    const aboutUserId = await other(d, fromUserId, body.userId);
    // One open report for each pair, however often the button is pressed
    await collection(d, 'reports').updateOne({ fromUserId, aboutUserId, status: 'open', messageId: { $exists: false } },
      { $set: { reason: body.reason }, $setOnInsert: { createdAt: new Date() } }, { upsert: true });
    return c.json({ reported: true });
  });

  app.post('/blocks/:userId', async (c) => {
    const d = await db(), me = await userOf(d, c);
    const them = await other(d, me, parse(Id, c.req.param()).userId);
    await collection(d, 'blocks').updateOne({ userId: me, blockedUserId: them }, { $setOnInsert: { createdAt: new Date() } }, { upsert: true });
    await collection(d, 'links').deleteMany({ $or: [{ fromUserId: me, toUserId: them }, { fromUserId: them, toUserId: me }] });
    return c.json({ blocked: true });
  });

  app.delete('/blocks/:userId', async (c) => {
    const d = await db(), userId = await userOf(d, c);
    await collection(d, 'blocks').deleteOne({ userId, blockedUserId: new ObjectId(parse(Id, c.req.param()).userId) });
    return c.json({ blocked: false });
  });

  // Only the ones I blocked: nobody is told who blocked them
  app.get('/blocks', async (c) => {
    const d = await db(), userId = await userOf(d, c);
    const rows = await collection(d, 'blocks').find({ userId }).toArray();
    return c.json(await Promise.all(rows.map(async (b) => ({ userId: String(b.blockedUserId), name: (await collection(d, 'users').findOne({ _id: b.blockedUserId }))?.displayName ?? 'Someone' }))));
  });
}
