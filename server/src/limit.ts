/** A limit per caller. Functions share no memory, so the count lives in MongoDB. */
import type { Context } from 'hono';
import type { GetDb } from './app.ts';
import { ApiError } from './http.ts';
import { collection } from './models.ts';

export async function limit(db: GetDb, c: Context, what: string, max: number, windowMs = 3_600_000, who?: string) {
  const slot = Math.floor(Date.now() / windowMs);
  const key = `${what}:${who ?? c.env?.ip ?? 'unknown'}:${slot}`;
  const hit = await collection(await db(), 'rates').findOneAndUpdate(
    { key }, { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date((slot + 1) * windowMs) } }, { upsert: true, returnDocument: 'after' });
  if (hit!.count > max) throw new ApiError(429, 'too_many', 'Too many tries. Please wait a while.');
}
