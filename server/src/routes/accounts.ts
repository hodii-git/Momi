import type { App, GetDb } from '../app.ts';
import { ObjectId, type Db } from 'mongodb';
import { z } from 'zod';
import { hash, newToken, userOf } from '../auth.ts';
import { ApiError, parse, readBody } from '../http.ts';
import { limit } from '../limit.ts';
import { collection } from '../models.ts';
import { removeFromBoards } from '../jobs/boards.ts';
import { DisplayName, Place } from '../names.ts';
import { consentOf } from './consent.ts';

const Profile = z.object({
  name: z.string().trim().max(30), displayName: DisplayName, avatar: z.string().max(40), role: z.enum(['user', 'referee']), timeZone: z.string().max(60), country: Place, region: Place, gender: z.string().max(20),
}).partial().strict();

// No phone code on the web preview, where there is nothing to reinstall
const Trial = z.object({ startedAt: z.number().int().positive(), device: z.string().max(64) }).strict();

const Id = z.object({ id: z.string().regex(/^[a-f0-9]{24}$/) });

/** Removes a person and everything about them. Add every new collection here. */
export async function erase(d: Db, userId: ObjectId) {
  await collection(d, 'links').deleteMany({ $or: [{ fromUserId: userId }, { toUserId: userId }] });
  await collection(d, 'days').deleteMany({ userId });
  await removeFromBoards(d, userId);
  await collection(d, 'consents').deleteMany({ userId });
  await collection(d, 'entries').deleteMany({ userId });
  await collection(d, 'awards').deleteMany({ userId });
  await collection(d, 'messages').deleteMany({ userId });
  await collection(d, 'blocks').deleteMany({ $or: [{ userId }, { blockedUserId: userId }] });
  await collection(d, 'reports').deleteMany({ $or: [{ fromUserId: userId }, { aboutUserId: userId }] });
  await collection(d, 'feedback').deleteMany({ userId });
  await collection(d, 'sessions').deleteMany({ userId });
  await collection(d, 'users').deleteOne({ _id: userId });
}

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

  // The earliest date wins, so a reinstall or a new account on the same phone does not start a new trial
  app.post('/me/trial', async (c) => {
    const d = await db(), userId = await userOf(d, c);
    const { startedAt, device } = parse(Trial, await readBody(c));
    let first = new Date(Math.min(startedAt, Date.now()));
    const user = await collection(d, 'users').findOne({ _id: userId });
    if (user?.trialStartedAt && user.trialStartedAt < first) first = user.trialStartedAt;
    if (device) {
      const kept = await collection(d, 'trials').findOneAndUpdate({ _id: hash(`device:${device}`) }, { $min: { startedAt: first } }, { upsert: true, returnDocument: 'after' });
      if (kept) first = kept.startedAt;
    }
    await collection(d, 'users').updateOne({ _id: userId }, { $set: { trialStartedAt: first } });
    return c.json({ startedAt: first.getTime() });
  });

  // What others may see: the display name and avatar, never the real name or anything else.
  // Only for the person, someone linked to them, or anyone once they have opted in.
  app.get('/profiles/:id', async (c) => {
    const d = await db(), viewer = await userOf(d, c);
    const { id } = parse(Id, c.req.param());
    const _id = new ObjectId(id);
    const user = await collection(d, 'users').findOne({ _id });
    let allowed = !!user && viewer.equals(_id);
    if (user && !allowed) {
      const shared = await consentOf(d, _id);
      allowed = shared.wall || shared.boards || !!(await collection(d, 'links').findOne({
        status: 'accepted', $or: [{ fromUserId: viewer, toUserId: _id }, { fromUserId: _id, toUserId: viewer }],
      }));
    }
    if (!allowed) throw new ApiError(404, 'not_found', 'No such person.');
    return c.json({ userId: _id, displayName: user!.displayName ?? '', avatar: user!.avatar ?? '' });
  });

  // Add every new collection here, so deleting an account leaves nothing behind
  app.delete('/me', async (c) => {
    const d = await db();
    await erase(d, await userOf(d, c));
    return c.body(null, 204);
  });
}
