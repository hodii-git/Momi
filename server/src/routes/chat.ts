/**
 * Community chat (BUILD_PLAN.md P5-06): one room for everyone who has chosen a display name.
 * Spam protection: length and content rules, limits per account, no repeats, reports that hide a message.
 */
import { ObjectId, type Db } from 'mongodb';
import { z } from 'zod';
import type { App, GetDb } from '../app.ts';
import { userOf } from '../auth.ts';
import { ApiError, parse, readBody } from '../http.ts';
import { limit } from '../limit.ts';
import { collection, type Message } from '../models.ts';
import { rude } from '../names.ts';
import { blockedFor } from './moderation.ts';

export const MAX_LENGTH = 500;
const PAGE = 50;
/** This many different people reporting a message takes it down for everyone. */
export const HIDE_AT = 3;
/** This many taken-down messages in a day, and that person cannot post until the day has passed. */
export const MUTE_AT = 2;

// Control characters and the invisible ones used to disguise words. The joiner emoji need (U+200D) stays.
const INVISIBLE = /[\u0000-\u0009\u000B-\u001F\u007F-\u009F\u00AD\u200B\u200C\u200E\u200F\u202A-\u202E\u2060-\u2064\u2066-\u2069\uFEFF]/g;
const LINK = /(https?:\/\/|www\.|[a-z0-9-]\.(com|net|org|io|co|ke|me|ly|gg|app|xyz|info|link|biz|top)(?![a-z]))/i;
const PHONE = /(\d[\s().-]{0,2}){8,}\d|\+\d{7,}/;

export const tidy = (text: string) => text.replace(INVISIBLE, '').replace(/[ \t]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{3,}/g, '\n\n').trim();

/** Why a message may not be posted, or null when it may. */
export function problem(text: string): string | null {
  if (!text) return 'Write something first.';
  if (text.length > MAX_LENGTH) return `Keep it under ${MAX_LENGTH} characters.`;
  if (LINK.test(text)) return 'Links and email addresses cannot be posted.';
  if (PHONE.test(text)) return 'Phone numbers cannot be posted.';
  if (/(.)\1{14,}/su.test(text) || /\p{M}{5,}/u.test(text)) return 'That looks like spam.';
  if (rude(text)) return 'Keep it friendly. That wording cannot be posted.';
  return null;
}

const Send = z.object({ text: z.string().max(2000) }).strict();
const Id = z.object({ id: z.string().regex(/^[a-f0-9]{24}$/) });
const Before = z.object({ before: z.coerce.number().int().positive().optional() });
export const CHAT_REASONS = ['Spam', 'Harassment', 'Offensive', 'Something else'] as const;
const Why = z.object({ reason: z.enum(CHAT_REASONS) }).strict();

async function authors(d: Db, ids: ObjectId[]) {
  const users = await collection(d, 'users').find({ _id: { $in: ids } }, { projection: { displayName: 1, avatar: 1 } }).toArray();
  return new Map(users.map((u) => [String(u._id), u]));
}

export function chatRoutes(app: App, db: GetDb) {
  // The newest page, oldest first. `before` (the time of the oldest one you have) gives the page before it.
  app.get('/chat', async (c) => {
    const d = await db(), me = await userOf(d, c);
    const { before } = parse(Before, c.req.query());
    const blocked = [...(await blockedFor(d, me))].map((id) => new ObjectId(id));
    const rows = await collection(d, 'messages')
      .find({ hidden: { $ne: true }, userId: { $nin: blocked }, ...(before && { createdAt: { $lt: new Date(before) } }) })
      .sort({ createdAt: -1, _id: -1 }).limit(PAGE).toArray();
    // What I reported, I do not have to look at again
    const reported = new Set((await collection(d, 'reports').find({ fromUserId: me, messageId: { $in: rows.map((r) => r._id!) } }).toArray()).map((r) => String(r.messageId)));
    const who = await authors(d, rows.map((r) => r.userId));
    const messages = rows.filter((r) => !reported.has(String(r._id))).reverse().map((r) => ({
      id: String(r._id), userId: String(r.userId), name: who.get(String(r.userId))?.displayName ?? 'Someone',
      avatar: who.get(String(r.userId))?.avatar ?? '', text: r.text, at: r.createdAt.getTime(), mine: me.equals(r.userId),
    }));
    return c.json({ messages, more: rows.length === PAGE });
  });

  app.post('/chat', async (c) => {
    const d = await db(), userId = await userOf(d, c);
    const text = tidy(parse(Send, await readBody(c)).text);
    const user = await collection(d, 'users').findOne({ _id: userId });
    if (user?.removed) throw new ApiError(403, 'removed', 'You can no longer post in the community.');
    if (!user?.displayName) throw new ApiError(403, 'name_needed', 'Choose a display name before you post.');
    const wrong = problem(text);
    if (wrong) throw new ApiError(400, 'not_allowed', wrong);
    const day = new Date(Date.now() - 86_400_000);
    if ((await collection(d, 'messages').countDocuments({ userId, hidden: true, createdAt: { $gt: day } })) >= MUTE_AT)
      throw new ApiError(403, 'muted', 'People reported your messages. You can post again tomorrow.');
    // Counted by account, not by address
    await limit(db, c, 'chat-burst', 5, 15_000, String(userId));
    await limit(db, c, 'chat-hour', 90, 3_600_000, String(userId));
    const key = text.toLowerCase().replace(/[\s\p{P}]+/gu, '') || text;
    if (await collection(d, 'messages').findOne({ userId, key, createdAt: { $gt: new Date(Date.now() - 600_000) } }))
      throw new ApiError(409, 'repeat', 'You already said that.');
    const message: Message = { _id: new ObjectId(), userId, text, key, createdAt: new Date() };
    await collection(d, 'messages').insertOne(message);
    return c.json({ id: String(message._id), userId: String(userId), name: user.displayName, avatar: user.avatar ?? '', text, at: message.createdAt.getTime(), mine: true }, 201);
  });

  app.delete('/chat/:id', async (c) => {
    const d = await db(), userId = await userOf(d, c);
    const _id = new ObjectId(parse(Id, c.req.param()).id);
    const { deletedCount } = await collection(d, 'messages').deleteOne({ _id, userId });
    if (!deletedCount) throw new ApiError(404, 'not_found', 'No such message.');
    return c.body(null, 204);
  });

  app.post('/chat/:id/report', async (c) => {
    const d = await db(), fromUserId = await userOf(d, c);
    const messageId = new ObjectId(parse(Id, c.req.param()).id);
    const { reason } = parse(Why, await readBody(c));
    const message = await collection(d, 'messages').findOne({ _id: messageId });
    if (!message || fromUserId.equals(message.userId)) throw new ApiError(404, 'not_found', 'No such message.');
    await limit(db, c, 'chat-report', 20, 3_600_000, String(fromUserId));
    // One report per person per message. The words are kept, so it can be reviewed even if deleted.
    await collection(d, 'reports').updateOne({ fromUserId, messageId },
      { $set: { reason }, $setOnInsert: { aboutUserId: message.userId, text: message.text, status: 'open', createdAt: new Date() } }, { upsert: true });
    if ((await collection(d, 'reports').countDocuments({ messageId })) >= HIDE_AT)
      await collection(d, 'messages').updateOne({ _id: messageId }, { $set: { hidden: true } });
    return c.json({ reported: true });
  });
}
