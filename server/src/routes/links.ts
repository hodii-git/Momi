/** Invites are links the person shares themselves. Each link works for one other person, once. */
import type { App, GetDb } from '../app.ts';
import { ObjectId, type Db } from 'mongodb';
import { z } from 'zod';
import { hash, newToken, userOf } from '../auth.ts';
import { ApiError, parse, readBody } from '../http.ts';
import { limit } from '../limit.ts';
import { collection, type Link } from '../models.ts';
import { blockedFor } from './moderation.ts';

const WEEK = 7 * 86_400_000;
const Token = z.object({ token: z.string().regex(/^[\w-]{20,64}$/) });
const Invite = z.object({ type: z.enum(['referee', 'partner', 'friend']) }).strict();
const Id = z.object({ id: z.string().regex(/^[a-f0-9]{24}$/) });

export function linkRoutes(app: App, db: GetDb) {
  const nameOf = async (d: Db, id?: ObjectId) => (id && (await collection(d, 'users').findOne({ _id: id }))?.name) || '';

  const open = async (d: Db, token: string): Promise<Link> => {
    const link = await collection(d, 'links').findOne({ tokenHash: hash(token) });
    if (!link || (link.status === 'pending' && link.expiresAt! < new Date())) throw new ApiError(404, 'no_invite', 'This invite link has expired. Ask for a new one.');
    if (link.status === 'accepted') throw new ApiError(409, 'used', 'This invite link has already been used.');
    return link;
  };

  app.post('/invites', async (c) => {
    const d = await db(), fromUserId = await userOf(d, c), links = collection(d, 'links');
    const { type } = parse(Invite, await readBody(c));
    if ((await links.countDocuments({ fromUserId, status: 'pending' })) >= 20) throw new ApiError(429, 'too_many', 'You have too many unused invites.');
    const token = newToken(), createdAt = new Date();
    await links.insertOne({ fromUserId, tokenHash: hash(token), type, status: 'pending', createdAt, expiresAt: new Date(createdAt.getTime() + WEEK) });
    return c.json({ token, url: `${new URL(c.req.url).origin}/i/${token}` }, 201);
  });

  app.get('/invites/:token', async (c) => {
    await limit(db, c, 'invite', 60);
    const d = await db(), link = await open(d, parse(Token, c.req.param()).token);
    return c.json({ type: link.type, from: await nameOf(d, link.fromUserId) });
  });

  app.post('/invites/:token/accept', async (c) => {
    await limit(db, c, 'invite', 60);
    const d = await db(), toUserId = await userOf(d, c), links = collection(d, 'links');
    const link = await open(d, parse(Token, c.req.param()).token);
    if (link.fromUserId.equals(toUserId)) throw new ApiError(400, 'own_invite', 'This is your own invite. Send it to someone else.');
    if ((await blockedFor(d, toUserId)).has(String(link.fromUserId))) throw new ApiError(404, 'not_found', 'This invite link no longer works.');
    // A friendship works both ways, so it counts whichever of the two sent it
    const pair = { fromUserId: link.fromUserId, toUserId, type: link.type };
    if (await links.findOne(link.type === 'friend' ? { type: 'friend', $or: [pair, { fromUserId: toUserId, toUserId: link.fromUserId }] } : pair)) throw new ApiError(409, 'already', 'You are already connected.');
    // The filter on status means two people tapping at once cannot both get it
    const won = await links.updateOne({ _id: link._id, status: 'pending' }, { $set: { status: 'accepted', toUserId }, $unset: { expiresAt: '' } });
    if (!won.modifiedCount) throw new ApiError(409, 'used', 'This invite link has already been used.');
    return c.json({ id: link._id, type: link.type, from: await nameOf(d, link.fromUserId) });
  });

  app.get('/links', async (c) => {
    const d = await db(), userId = await userOf(d, c);
    const found = await collection(d, 'links').find({ status: 'accepted', type: { $in: ['referee', 'partner'] }, $or: [{ fromUserId: userId }, { toUserId: userId }] }).toArray();
    return c.json(await Promise.all(found.map(async (l) => {
      const mine = l.fromUserId.equals(userId);
      const other = mine ? l.toUserId! : l.fromUserId;
      // watching = I see their stats; watcher = they see mine
      return { id: l._id, type: l.type, side: mine ? 'watcher' : 'watching', userId: other, name: await nameOf(d, other) };
    })));
  });

  // Friends are listed apart: they compare scores and never see each other's usage
  app.get('/friends', async (c) => {
    const d = await db(), userId = await userOf(d, c);
    const found = await collection(d, 'links').find({ status: 'accepted', type: 'friend', $or: [{ fromUserId: userId }, { toUserId: userId }] }).toArray();
    return c.json(await Promise.all(found.map(async (l) => {
      const other = l.fromUserId.equals(userId) ? l.toUserId! : l.fromUserId;
      const user = await collection(d, 'users').findOne({ _id: other });
      return { id: l._id, userId: other, displayName: user?.displayName ?? '', avatar: user?.avatar ?? '' };
    })));
  });

  app.delete('/links/:id', async (c) => {
    const d = await db(), userId = await userOf(d, c);
    const _id = new ObjectId(parse(Id, c.req.param()).id);
    const gone = await collection(d, 'links').deleteOne({ _id, $or: [{ fromUserId: userId }, { toUserId: userId }] });
    if (!gone.deletedCount) throw new ApiError(404, 'not_found', 'No such connection.');
    return c.body(null, 204);
  });

  // What opens when the shared link is tapped in a chat app
  app.get('/i/:token', (c) => {
    const { token } = parse(Token, c.req.param());
    return c.html(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Momi invite</title><style>body{font-family:system-ui;text-align:center;padding:48px 24px;color:#0C1A4B}a{display:inline-block;background:#05BFC9;color:#fff;padding:16px 32px;border-radius:99px;font-weight:800;text-decoration:none}</style>
<h1>You have a Momi invite</h1><p><a href="momi://invite/${token}">Open in Momi</a></p><p>No Momi yet? Install it first, then tap your link again.</p>`);
  });
}
