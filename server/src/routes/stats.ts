import type { App, GetDb } from '../app.ts';
import { z } from 'zod';
import { userOf } from '../auth.ts';
import { ApiError, parse, readBody } from '../http.ts';
import { collection } from '../models.ts';

const DAY_MS = 86_400_000;
const App_ = z.string().min(1).max(120);
const Mins = z.number().min(0).max(1440); // no one can spend more than a day in one app in a day

/** One time an app was on screen: when it came to the front (epoch ms) and for how many seconds. */
const Session = z.object({ app: App_, at: z.number().int().positive(), secs: z.number().int().min(1).max(86_400) }).strict();

const Day = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  apps: z.record(App_, Mins),
  limit: Mins,
  limits: z.record(App_, Mins).default({}),
  off: z.boolean().default(false),
  names: z.record(App_, z.string().max(60)).optional(),
  sessions: z.array(Session).max(3000).default([]),
}).strict();
const Days = z.object({ days: z.array(Day).min(1).max(31) }).strict();

/** Refuse dates that cannot exist or have not happened yet (a day ahead is allowed for time zones). */
function checkDay(day: z.infer<typeof Day>, now: number) {
  const start = Date.parse(`${day.date}T00:00:00Z`);
  if (Number.isNaN(start) || new Date(start).toISOString().slice(0, 10) !== day.date)
    throw new ApiError(400, 'invalid_input', `${day.date} is not a real date.`);
  if (start > now + DAY_MS) throw new ApiError(400, 'invalid_input', `${day.date} has not happened yet.`);
  if (start < Date.UTC(2020, 0, 1)) throw new ApiError(400, 'invalid_input', `${day.date} is too long ago.`);
  // A session starts within a day either side of its date (the phone's time zone is not known here)
  for (const s of day.sessions)
    if (s.at < start - DAY_MS || s.at > start + 2 * DAY_MS)
      throw new ApiError(400, 'invalid_input', `A session on ${day.date} starts at the wrong time.`);
}

export function statsRoutes(app: App, db: GetDb) {
  // Safe to repeat: a day is replaced, never added twice (unique user + date). Days are kept for good.
  app.put('/stats/days', async (c) => {
    const d = await db(), userId = await userOf(d, c);
    const { days } = parse(Days, await readBody(c));
    const receivedAt = new Date(); // server time, not the phone's
    const latest = new Map(days.map((day) => [day.date, day])); // the last copy of a date wins
    for (const day of latest.values()) checkDay(day, receivedAt.getTime());
    await collection(d, 'days').bulkWrite(
      [...latest.values()].map((day) => ({
        replaceOne: { filter: { userId, date: day.date }, replacement: { userId, ...day, receivedAt }, upsert: true },
      })),
    );
    return c.json({ saved: latest.size });
  });

  // Any stretch of saved days, up to a year at a time, oldest first
  app.get('/stats/days', async (c) => {
    const d = await db(), userId = await userOf(d, c);
    const { from, to } = parse(z.object({ from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) }), c.req.query());
    if (from > to || Date.parse(to) - Date.parse(from) > 366 * DAY_MS) throw new ApiError(400, 'invalid_input', 'Ask for at most a year at a time.');
    const rows = await collection(d, 'days').find({ userId, date: { $gte: from, $lte: to } }, { projection: { _id: 0, userId: 0 } }).sort({ date: 1 }).toArray();
    return c.json({ days: rows });
  });
}
