/** Invites are links the person shares themselves. Each link works for one other person, once. */
import type { FastifyInstance } from 'fastify';
import { ObjectId, type Db } from 'mongodb';
import { z } from 'zod';
import { hash, newToken, userOf } from '../auth.ts';
import { ApiError, parse } from '../http.ts';
import { limiter } from '../limit.ts';
import { collection, type Link } from '../models.ts';

const WEEK = 7 * 86_400_000;
const Token = z.object({ token: z.string().regex(/^[\w-]{20,64}$/) });
const Invite = z.object({ type: z.enum(['referee', 'partner']) }).strict();
const Id = z.object({ id: z.string().regex(/^[a-f0-9]{24}$/) });

export function linkRoutes(app: FastifyInstance, db: Db) {
  const links = () => collection(db, 'links');
  const nameOf = async (id?: ObjectId) => (id && (await collection(db, 'users').findOne({ _id: id }))?.name) || '';
  const guesses = limiter(60, 3_600_000);

  const open = async (token: string): Promise<Link> => {
    const link = await links().findOne({ tokenHash: hash(token) });
    if (!link || (link.status === 'pending' && link.expiresAt! < new Date())) throw new ApiError(404, 'no_invite', 'This invite link has expired. Ask for a new one.');
    if (link.status === 'accepted') throw new ApiError(409, 'used', 'This invite link has already been used.');
    return link;
  };

  app.post('/invites', async (request, reply) => {
    const fromUserId = await userOf(db, request);
    const { type } = parse(Invite, request.body);
    if ((await links().countDocuments({ fromUserId, status: 'pending' })) >= 20) throw new ApiError(429, 'too_many', 'You have too many unused invites.');
    const token = newToken(), createdAt = new Date();
    await links().insertOne({ fromUserId, tokenHash: hash(token), type, status: 'pending', createdAt, expiresAt: new Date(createdAt.getTime() + WEEK) });
    const base = `${request.protocol}://${request.host}`;
    return reply.status(201).send({ token, url: `${base}/i/${token}` });
  });

  app.get('/invites/:token', { preHandler: guesses }, async (request) => {
    const link = await open(parse(Token, request.params).token);
    return { type: link.type, from: await nameOf(link.fromUserId) };
  });

  app.post('/invites/:token/accept', { preHandler: guesses }, async (request) => {
    const toUserId = await userOf(db, request);
    const link = await open(parse(Token, request.params).token);
    if (link.fromUserId.equals(toUserId)) throw new ApiError(400, 'own_invite', 'This is your own invite. Send it to someone else.');
    if (await links().findOne({ fromUserId: link.fromUserId, toUserId, type: link.type })) throw new ApiError(409, 'already', 'You are already connected.');
    // The filter on status means two people tapping at once cannot both get it
    const won = await links().updateOne({ _id: link._id, status: 'pending' }, { $set: { status: 'accepted', toUserId }, $unset: { expiresAt: '' } });
    if (!won.modifiedCount) throw new ApiError(409, 'used', 'This invite link has already been used.');
    return { id: link._id, type: link.type, from: await nameOf(link.fromUserId) };
  });

  app.get('/links', async (request) => {
    const userId = await userOf(db, request);
    const found = await links().find({ status: 'accepted', $or: [{ fromUserId: userId }, { toUserId: userId }] }).toArray();
    return Promise.all(found.map(async (l) => {
      const mine = l.fromUserId.equals(userId);
      const other = mine ? l.toUserId! : l.fromUserId;
      // watching = I see their stats; watcher = they see mine
      return { id: l._id, type: l.type, side: mine ? 'watcher' : 'watching', userId: other, name: await nameOf(other) };
    }));
  });

  app.delete('/links/:id', async (request, reply) => {
    const userId = await userOf(db, request);
    const _id = new ObjectId(parse(Id, request.params).id);
    const gone = await links().deleteOne({ _id, $or: [{ fromUserId: userId }, { toUserId: userId }] });
    if (!gone.deletedCount) throw new ApiError(404, 'not_found', 'No such connection.');
    return reply.status(204).send();
  });

  // What opens when the shared link is tapped in a chat app
  app.get('/i/:token', async (request, reply) => {
    const { token } = parse(Token, request.params);
    return reply.type('text/html; charset=utf-8').send(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>MOMI invite</title><style>body{font-family:system-ui;text-align:center;padding:48px 24px;color:#0C1A4B}a{display:inline-block;background:#05BFC9;color:#fff;padding:16px 32px;border-radius:99px;font-weight:800;text-decoration:none}</style>
<h1>You have a MOMI invite</h1><p><a href="momi://invite/${token}">Open in MOMI</a></p><p>No MOMI yet? Install it first, then tap your link again.</p>`);
  });
}
