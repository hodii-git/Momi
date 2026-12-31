/** Feedback as a chat with the owner (BUILD_PLAN.md P5-01). The owner replies with scripts/feedback.ts. */
import { z } from 'zod';
import type { App, GetDb } from '../app.ts';
import { userOf } from '../auth.ts';
import { ApiError, parse, readBody } from '../http.ts';
import { collection } from '../models.ts';

/** Without control or direction-changing characters, and without walls of empty lines. */
export const clean = (text: string) => text.replace(/[\u0000-\u0009\u000B-\u001F\u007F\u200B\u202A-\u202E\u2066-\u2069]/g, '').replace(/\n{3,}/g, '\n\n').trim();
export const MAX = 1000;
const Message = z.object({ text: z.string().max(MAX * 2).transform(clean).pipe(z.string().min(1).max(MAX)) });
/** Seconds between two messages from one person. */
const GAP = 10;
/** One person's messages in a day. */
const A_DAY = 20;

export function feedbackRoutes(app: App, db: GetDb) {
  app.get('/feedback', async (c) => {
    const d = await db(), userId = await userOf(d, c);
    const rows = await collection(d, 'feedback').find({ userId }).sort({ createdAt: -1 }).limit(200).toArray();
    return c.json(rows.reverse().map((m) => ({ from: m.from, text: m.text, at: m.createdAt.toISOString() })));
  });

  app.post('/feedback', async (c) => {
    const d = await db(), userId = await userOf(d, c);
    const { text } = parse(Message, await readBody(c));
    const since = new Date(Date.now() - 86_400_000);
    const [last] = await collection(d, 'feedback').find({ userId, from: 'user', createdAt: { $gte: since } }).sort({ createdAt: -1 }).limit(1).toArray();
    if (last?.text === text) throw new ApiError(409, 'repeated', 'You already sent that.');
    if (last && Date.now() - last.createdAt.getTime() < GAP * 1000) throw new ApiError(429, 'too_fast', 'Give it a few seconds before the next one.');
    if (await collection(d, 'feedback').countDocuments({ userId, from: 'user', createdAt: { $gte: since } }) >= A_DAY)
      throw new ApiError(429, 'too_many', 'That is a lot for one day. Please try again tomorrow.');
    await collection(d, 'feedback').insertOne({ userId, from: 'user', text, createdAt: new Date() });
    return c.json({ sent: true });
  });
}
