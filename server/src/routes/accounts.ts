import type { App, GetDb } from '../app.ts';
import { ObjectId, type Db } from 'mongodb';
import { z } from 'zod';
import { hash, newToken, userOf } from '../auth.ts';
import { ApiError, parse, readBody } from '../http.ts';
import { limit } from '../limit.ts';
import { collection } from '../models.ts';

const Profile = z.object({
  name: z.string().trim().max(30), avatar: z.string().max(40), role: z.enum(['user', 'referee']), timeZone: z.string().max(60),
}).partial().strict();

export function accountRoutes(app: App, db: GetDb) {
  app.post('/accounts', async (c) => {
    await limit(db, c, 'account', 20);
    const profile = parse(Profile, await readBody(c));
    const d = await db(), userId = new ObjectId(), token = newToken(), createdAt = new Date();
    await collection(d, 'users').insertOne({ role: 'user', ...profile, _id: userId, createdAt });
    await collection(d, 'sessions').insertOne({ tokenHash: hash(token), userId, createdAt });
    return c.json({ userId, token }, 201);
  });

  const me = async (d: Db, userId: ObjectId) => {
    const user = await collection(d, 'users').findOne({ _id: userId });
    if (!user) throw new ApiError(404, 'no_account', 'This account no longer exists.');
    const { _id, ...rest } = user;
    return { userId: _id, ...rest };
  };
  app.get('/me', async (c) => { const d = await db(); return c.json(await me(d, await userOf(d, c))); });
  app.patch('/me', async (c) => {
    const d = await db(), userId = await userOf(d, c);
    const profile = parse(Profile, await readBody(c));
    if (Object.keys(profile).length) await collection(d, 'users').updateOne({ _id: userId }, { $set: profile });
    return c.json(await me(d, userId));
  });

  // Add every new collection here, so deleting an account leaves nothing behind
  app.delete('/me', async (c) => {
    const d = await db(), userId = await userOf(d, c);
    await collection(d, 'links').deleteMany({ $or: [{ fromUserId: userId }, { toUserId: userId }] });
    await collection(d, 'days').deleteMany({ userId });
    await collection(d, 'sessions').deleteMany({ userId });
    await collection(d, 'users').deleteOne({ _id: userId });
    return c.body(null, 204);
  });
}
