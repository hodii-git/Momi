/** The challenges running today and the ones coming next (BUILD_PLAN.md P4-13). */
import type { App, GetDb } from '../app.ts';
import { ObjectId, type Db } from 'mongodb';
import { z } from 'zod';
import { userOf } from '../auth.ts';
import { ApiError, parse } from '../http.ts';
import { rank } from '../jobs/boards.ts';
import { BASELINE_DAYS, leastTime, mostImproved, streak, type Days } from '../score.ts';
import { consentOf } from './consent.ts';
import { openChallenges } from '../jobs/challenges.ts';
import { collection } from '../models.ts';

export function challengeRoutes(app: App, db: GetDb) {
  app.get('/challenges', async (c) => {
    const d = await db();
    const userId = await userOf(d, c);
    const now = new Date();
    // Opened here too, so the list is never empty where no daily job runs (direct mode)
    await openChallenges(d, now);
    const today = now.toISOString().slice(0, 10);
    const found = await collection(d, 'challenges').find({ endsOn: { $gte: today } }).sort({ startsOn: 1 }).toArray();
    const mine = new Set((await collection(d, 'entries').find({ userId }).toArray()).map((e) => String(e.challengeId)));
    const list = found.map(({ _id, closed, ...rest }) => ({ id: _id, ...rest, joined: mine.has(String(_id)) }));
    return c.json({ current: list.filter((x) => x.startsOn <= today), next: list.filter((x) => x.startsOn > today) });
  });
}

const Id = z.object({ id: z.string().regex(/^[a-f0-9]{24}$/) });
const DAY_MS = 86_400_000;
const SCORES = { leastTime, mostImproved, streak };

/** Joining, leaving and the ranking inside one challenge (P4-15, P4-16). */
export function entryRoutes(app: App, db: GetDb) {
  const find = async (d: Db, id: string) => {
    const challenge = await collection(d, 'challenges').findOne({ _id: new ObjectId(id) });
    if (!challenge) throw new ApiError(404, 'not_found', 'No such challenge.');
    return challenge;
  };

  app.post('/challenges/:id/join', async (c) => {
    const d = await db(), userId = await userOf(d, c);
    const challenge = await find(d, parse(Id, c.req.param()).id);
    if (challenge.closed || challenge.endsOn < new Date().toISOString().slice(0, 10)) throw new ApiError(409, 'over', 'This challenge has ended.');
    // Others see you in the ranking, so it takes the same yes as the leaderboards
    const me = await collection(d, 'users').findOne({ _id: userId });
    if (!(await consentOf(d, userId)).boards || !me?.displayName) throw new ApiError(409, 'not_sharing', 'Switch leaderboards on to join.');
    await collection(d, 'entries').updateOne({ challengeId: challenge._id!, userId }, { $setOnInsert: { challengeId: challenge._id!, userId, joinedAt: new Date() } }, { upsert: true });
    return c.json({ joined: true });
  });

  app.delete('/challenges/:id/join', async (c) => {
    const d = await db(), userId = await userOf(d, c);
    const challengeId = new ObjectId(parse(Id, c.req.param()).id);
    await collection(d, 'entries').deleteOne({ challengeId, userId });
    return c.json({ joined: false });
  });

  app.get('/challenges/:id', async (c) => {
    const d = await db(), userId = await userOf(d, c);
    const challenge = await find(d, parse(Id, c.req.param()).id);
    const { _id, closed, kind, title, metric, startsOn, endsOn } = challenge;
    // Only finished days are scored, so nobody leads by not having used their phone yet today
    const yesterday = new Date(Date.now() - DAY_MS).toISOString().slice(0, 10);
    const to = endsOn < yesterday ? endsOn : yesterday;
    const from = new Date(Date.parse(`${startsOn}T00:00:00Z`) - (metric === 'mostImproved' ? BASELINE_DAYS * DAY_MS : 0)).toISOString().slice(0, 10);
    const entries = await collection(d, 'entries').find({ challengeId: _id! }).toArray();
    const scores: { userId: ObjectId; value: number; name: string; avatar: string }[] = [];
    for (const entry of entries) {
      if (to < startsOn || !(await consentOf(d, entry.userId)).boards) continue;
      const user = await collection(d, 'users').findOne({ _id: entry.userId });
      if (!user?.displayName) continue;
      const days = await collection(d, 'days').find({ userId: entry.userId, date: { $gte: from, $lte: to } }, { projection: { sessions: 0 } }).toArray();
      const value = SCORES[metric](Object.fromEntries(days.map((x) => [x.date, x])) as Days, startsOn, to);
      if (value !== null) scores.push({ userId: entry.userId, value, name: user.displayName, avatar: user.avatar ?? '' });
    }
    const rows = rank(scores, metric).map((r) => {
      const s = scores.find((x) => String(x.userId) === String(r.userId))!;
      return { rank: r.rank, value: r.value, name: s.name, avatar: s.avatar, me: String(r.userId) === String(userId) };
    });
    const day = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / DAY_MS) + 1;
    return c.json({
      id: _id, kind, title, metric, startsOn, endsOn, closed,
      joined: entries.some((e) => String(e.userId) === String(userId)),
      daysDone: to < startsOn ? 0 : day(startsOn, to), daysTotal: day(startsOn, endsOn),
      rows: rows.slice(0, 50), mine: rows.find((r) => r.me) ?? null, total: rows.length,
    });
  });
}
