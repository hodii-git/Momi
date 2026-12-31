/** Feedback as a chat with the owner (BUILD_PLAN.md P5-01). The owner replies with scripts/feedback.ts. */
import { z } from 'zod';
import type { App, GetDb } from '../app.ts';
import { userOf } from '../auth.ts';
import { ApiError, parse, readBody } from '../http.ts';
import { collection } from '../models.ts';

const Message = z.object({ text: z.string().trim().min(1).max(1000) });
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
    if (await collection(d, 'feedback').countDocuments({ userId, from: 'user', createdAt: { $gte: since } }) >= A_DAY)
      throw new ApiError(429, 'too_many', 'That is a lot for one day. Please try again tomorrow.');
    await collection(d, 'feedback').insertOne({ userId, from: 'user', text, createdAt: new Date() });
    return c.json({ sent: true });
  });
}
