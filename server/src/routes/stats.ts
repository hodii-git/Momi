import type { App, GetDb } from '../app.ts';
import { z } from 'zod';
import { userOf } from '../auth.ts';
import { parse, readBody } from '../http.ts';
import { collection } from '../models.ts';

const Day = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  apps: z.record(z.string().max(120), z.number().min(0)),
  limit: z.number().min(0),
  limits: z.record(z.string().max(120), z.number().min(0)).default({}),
  off: z.boolean().default(false),
}).strict();
const Days = z.object({ days: z.array(Day).min(1).max(31) }).strict();

export function statsRoutes(app: App, db: GetDb) {
  // Safe to repeat: a day is replaced, never added twice (unique user + date)
  app.put('/stats/days', async (c) => {
    const d = await db(), userId = await userOf(d, c);
    const { days } = parse(Days, await readBody(c));
    const latest = new Map(days.map((day) => [day.date, day])); // the last copy of a date wins
    const receivedAt = new Date();
    await collection(d, 'days').bulkWrite(
      [...latest.values()].map((day) => ({
        replaceOne: { filter: { userId, date: day.date }, replacement: { userId, ...day, receivedAt }, upsert: true },
      })),
    );
    return c.json({ saved: latest.size });
  });
}
