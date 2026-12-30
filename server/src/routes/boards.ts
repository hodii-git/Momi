/** Leaderboards (BUILD_PLAN.md P4-09). Only people who have leaderboards on now are ever listed. */
import type { App, GetDb } from '../app.ts';
import type { Db, ObjectId } from 'mongodb';
import { z } from 'zod';
import { userOf } from '../auth.ts';
import { parse } from '../http.ts';
import { closedPeriods, rank } from '../jobs/boards.ts';
import { collection, type Metric, type User } from '../models.ts';
import { leastTime, type Days } from '../score.ts';
import { blockedFor } from './moderation.ts';
import { consentOf } from './consent.ts';

export const PAGE = 500;
const Query = z.object({
  scope: z.enum(['friends', 'region', 'country', 'world']),
  period: z.enum(['day', 'week', 'year']),
  page: z.coerce.number().int().min(0).max(1000).default(0),
});

export function boardRoutes(app: App, db: GetDb) {
  app.get('/boards', async (c) => {
    const d = await db(), userId = await userOf(d, c);
    const { scope, period, page } = parse(Query, c.req.query());
    const wanted = closedPeriods(new Date()).find((p) => p.period.startsWith(period))!;
    const me = await collection(d, 'users').findOne({ _id: userId });
    const sharing = (await consentOf(d, userId)).boards;
    const metric: Metric = 'leastTime';
    let rows: { userId: ObjectId; value: number; rank: number }[] = [];

    if (scope === 'friends') {
      // Friends are few, so their ranking is worked out when asked for
      const links = await collection(d, 'links').find({ type: { $in: ['friend', 'partner'] }, status: 'accepted', $or: [{ fromUserId: userId }, { toUserId: userId }] }).toArray();
      const ids = [userId, ...links.map((l) => (String(l.fromUserId) === String(userId) ? l.toUserId! : l.fromUserId))];
      const scores: { userId: ObjectId; value: number }[] = [];
      for (const id of ids) {
        const days = await collection(d, 'days').find({ userId: id, date: { $gte: wanted.from, $lte: wanted.to } }, { projection: { sessions: 0 } }).toArray();
        const value = leastTime(Object.fromEntries(days.map((x) => [x.date, x])) as Days, wanted.from, wanted.to);
        if (value !== null) scores.push({ userId: id, value });
      }
      rows = rank(scores, metric);
    } else {
      const country = (me?.country ?? '').trim().toLowerCase(), region = (me?.region ?? '').trim().toLowerCase();
      const place = scope === 'world' ? '' : scope === 'country' ? country : country && region ? `${country}/${region}` : '';
      if (scope !== 'world' && !place) return c.json({ rows: [], mine: null, total: 0, sharing, needsPlace: true });
      rows = (await collection(d, 'boards').findOne({ scope, place, period: wanted.period, metric }))?.rows ?? [];
    }

    const shown: { userId: ObjectId; value: number; user: User }[] = [];
    const blocked = await blockedFor(d, userId);
    for (const row of rows) {
      if (blocked.has(String(row.userId))) continue;
      if (!(await consentOf(d, row.userId)).boards) continue;
      const user = await collection(d, 'users').findOne({ _id: row.userId });
      if (user?.displayName) shown.push({ userId: row.userId, value: row.value, user });
    }
    const list = rank(shown, metric).map((r) => {
      const { user } = shown.find((s) => String(s.userId) === String(r.userId))!;
      return { userId: String(r.userId), rank: r.rank, value: r.value, name: user.displayName!, avatar: user.avatar ?? '', me: String(r.userId) === String(userId) };
    });
    return c.json({ rows: list.slice(page * PAGE, (page + 1) * PAGE), mine: list.find((r) => r.me) ?? null, total: list.length, sharing, needsPlace: false });
  });
}
