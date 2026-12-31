/** What a person agrees to show others (BUILD_PLAN.md P4-01). Both are off until they say yes. */
import type { App, GetDb } from '../app.ts';
import type { Db, ObjectId } from 'mongodb';
import { z } from 'zod';
import { userOf } from '../auth.ts';
import { parse, readBody } from '../http.ts';
import { collection } from '../models.ts';
import { removeFromBoards } from '../jobs/boards.ts';

const Choice = z.object({ wall: z.boolean(), boards: z.boolean(), textVersion: z.string().min(1).max(20) }).strict();

/** The newest record is the one in force. Records are only ever added, so every change is kept. */
export async function consentOf(db: Db, userId: ObjectId) {
  const [last] = await collection(db, 'consents').find({ userId }).sort({ at: -1, _id: -1 }).limit(1).toArray();
  // Someone the owner removed shares nothing, whatever they switch on
  const removed = !!(await collection(db, 'users').findOne({ _id: userId }))?.removed;
  // The wall shows more since version 2 of the wording, so an older yes does not cover it
  return { wall: !removed && (last?.wall ?? false) && Number(last?.textVersion) >= 2, boards: !removed && (last?.boards ?? false), textVersion: last?.textVersion ?? '', at: last?.at ?? null };
}

export function consentRoutes(app: App, db: GetDb) {
  app.get('/me/consent', async (c) => { const d = await db(); return c.json(await consentOf(d, await userOf(d, c))); });
  app.put('/me/consent', async (c) => {
    const d = await db(), userId = await userOf(d, c);
    const choice = parse(Choice, await readBody(c));
    await collection(d, 'consents').insertOne({ userId, ...choice, at: new Date() });
    if (!choice.boards) await removeFromBoards(d, userId);
    return c.json(await consentOf(d, userId));
  });
}
