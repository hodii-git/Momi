/** What a referee or partner may see about the person they watch: totals per app per day, never the sessions (owner decision D-11). */
import type { App, GetDb } from '../app.ts';
import { ObjectId } from 'mongodb';
import { z } from 'zod';
import { userOf } from '../auth.ts';
import { ApiError, parse } from '../http.ts';
import { collection } from '../models.ts';

const DAY_MS = 86_400_000;
const Day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const Params = z.object({ id: z.string().regex(/^[a-f0-9]{24}$/) });
const Query = z.object({ from: Day, to: Day });

export function peopleRoutes(app: App, db: GetDb) {
  app.get('/people/:id/days', async (c) => {
    const d = await db(), viewer = await userOf(d, c);
    const target = new ObjectId(parse(Params, c.req.param()).id);
    const { from, to } = parse(Query, c.req.query());
    if (from > to || Date.parse(to) - Date.parse(from) > 366 * DAY_MS) throw new ApiError(400, 'invalid_input', 'Ask for at most a year at a time.');

    // A referee link shows the inviter to whoever accepted it. A partner link shows both ways.
    const links = await collection(d, 'links').find({
      status: 'accepted',
      $or: [
        { type: 'referee', fromUserId: target, toUserId: viewer },
        { type: 'partner', fromUserId: target, toUserId: viewer },
        { type: 'partner', fromUserId: viewer, toUserId: target },
      ],
    }).limit(1).toArray();
    const person = links.length ? await collection(d, 'users').findOne({ _id: target }) : null;
    // The same answer for "no such person" and "not allowed", so nothing leaks about who has an account
    if (!person) throw new ApiError(404, 'not_found', 'You cannot see this person.');

    const days = await collection(d, 'days')
      .find({ userId: target, date: { $gte: from, $lte: to } }, { projection: { _id: 0, userId: 0, sessions: 0, receivedAt: 0 } })
      .sort({ date: 1 }).toArray();
    return c.json({ name: person.name ?? '', avatar: person.avatar ?? '', days });
  });
}
