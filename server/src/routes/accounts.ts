import type { FastifyInstance } from 'fastify';
import { ObjectId, type Db } from 'mongodb';
import { z } from 'zod';
import { hash, newToken, userOf } from '../auth.ts';
import { ApiError, parse } from '../http.ts';
import { limiter } from '../limit.ts';
import { collection } from '../models.ts';

const Profile = z.object({
  name: z.string().trim().max(30), avatar: z.string().max(40), role: z.enum(['user', 'referee']), timeZone: z.string().max(60),
}).partial().strict();

export function accountRoutes(app: FastifyInstance, db: Db) {
  app.post('/accounts', { preHandler: limiter(20, 3_600_000) }, async (request, reply) => {
    const profile = parse(Profile, request.body ?? {});
    const userId = new ObjectId(), token = newToken(), createdAt = new Date();
    await collection(db, 'users').insertOne({ role: 'user', ...profile, _id: userId, createdAt });
    await collection(db, 'sessions').insertOne({ tokenHash: hash(token), userId, createdAt });
    return reply.status(201).send({ userId, token });
  });

  const me = async (userId: ObjectId) => {
    const user = await collection(db, 'users').findOne({ _id: userId });
    if (!user) throw new ApiError(404, 'no_account', 'This account no longer exists.');
    const { _id, ...rest } = user;
    return { userId: _id, ...rest };
  };
  app.get('/me', async (request) => me(await userOf(db, request)));
  app.patch('/me', async (request) => {
    const userId = await userOf(db, request);
    const profile = parse(Profile, request.body);
    if (Object.keys(profile).length) await collection(db, 'users').updateOne({ _id: userId }, { $set: profile });
    return me(userId);
  });

  // Add every new collection here, so deleting an account leaves nothing behind
  app.delete('/me', async (request, reply) => {
    const userId = await userOf(db, request);
    await collection(db, 'links').deleteMany({ $or: [{ fromUserId: userId }, { toUserId: userId }] });
    await collection(db, 'days').deleteMany({ userId });
    await collection(db, 'sessions').deleteMany({ userId });
    await collection(db, 'users').deleteOne({ _id: userId });
    return reply.status(204).send();
  });
}
