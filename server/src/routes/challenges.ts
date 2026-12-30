/** The challenges running today and the ones coming next (BUILD_PLAN.md P4-13). */
import type { App, GetDb } from '../app.ts';
import { ObjectId, type Db } from 'mongodb';
import { z } from 'zod';
import { userOf } from '../auth.ts';
import { ApiError, parse } from '../http.ts';
import { rank } from '../jobs/boards.ts';
import { challengeScores, openChallenges, openRotating } from '../jobs/challenges.ts';
import { about } from '../catalog.ts';
import { progress, standingOrder, tally, type Progress } from '../progress.ts';
import { collection, type Challenge } from '../models.ts';
import { consentOf } from './consent.ts';

/** How `userId` is doing in one rule challenge they joined. */
async function progressOf(d: Db, challenge: Challenge, userId: ObjectId, joinedAt: Date, now: Date) {
  const to = new Date(Date.parse(`${challenge.endsOn}T00:00:00Z`) + DAY_MS).toISOString().slice(0, 10);
  // Recent days only are needed for a short window; long challenges read their whole period
  const days = await collection(d, 'days').find({ userId, date: { $gte: challenge.startsOn, $lte: to } }).toArray();
  return progress({ ...challenge, rule: challenge.rule! }, days, joinedAt, now);
}

export function challengeRoutes(app: App, db: GetDb) {
  app.get('/challenges', async (c) => {
    const d = await db();
    const userId = await userOf(d, c);
    const now = new Date();
    // Opened here too, so the list is never empty where no daily job runs (direct mode)
    await openChallenges(d, now);
    const rotating = new Set((await openRotating(d, now)).map(String));
    const today = now.toISOString().slice(0, 10);
    // From yesterday, so a 3-hour window begun late last night can still be followed
    const yesterday = new Date(now.getTime() - DAY_MS).toISOString().slice(0, 10);
    const found = await collection(d, 'challenges').find({ endsOn: { $gte: yesterday } }).sort({ startsOn: 1 }).toArray();
    const mine = new Map((await collection(d, 'entries').find({ userId }).toArray()).map((e) => [String(e.challengeId), e.joinedAt]));
    // Goals are listed while they are on show, or while I am in them; ranked ones while they run
    const on = found.filter(({ _id, rule, kind, endsOn }) => (rule
      ? rotating.has(String(_id)) || (mine.has(String(_id)) && (endsOn >= today || kind === 'hourly'))
      : endsOn >= today));
    // Asked for together, not one after another: from a phone each question is a round trip
    const items = await Promise.all(on.map(async (challenge) => {
      const { _id, closed, rule, ...rest } = challenge;
      const joinedAt = mine.get(String(_id));
      return {
        id: _id, ...rest, joined: !!joinedAt, people: await collection(d, 'entries').countDocuments({ challengeId: _id }),
        ...(rule && { rule, app: rule.app, about: about(rest.kind, rule) }),
        ...(rule && joinedAt && { progress: await progressOf(d, challenge, userId, joinedAt, now) }),
      };
    }));
    const current = items.filter((x) => x.startsOn <= today), next = items.filter((x) => x.startsOn > today);
    return c.json({ current, next });
  });
}

const Id = z.object({ id: z.string().regex(/^[a-f0-9]{24}$/) });
const DAY_MS = 86_400_000;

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
    // A personal goal shows nobody your name, only how many are in, so it needs no sharing
    if (!challenge.rule && (!(await consentOf(d, userId)).boards || !me?.displayName)) throw new ApiError(409, 'not_sharing', 'Switch leaderboards on to join.');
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
    const entries = await collection(d, 'entries').find({ challengeId: _id! }).toArray();
    const entry = entries.find((e) => String(e.userId) === String(userId));
    if (challenge.rule) {
      const now = new Date();
      // Everyone's standing: counts for all, names only for people who switched leaderboards on
      const all = await Promise.all(entries.slice(0, 500).map(async (e) => ({ e, p: await progressOf(d, challenge, e.userId, e.joinedAt, now) })));
      const named: { name: string; avatar: string; me: boolean; state: Progress['state']; used: number }[] = [];
      for (const { e, p } of all) {
        if (named.length >= 100 || !(await consentOf(d, e.userId)).boards) continue;
        const user = await collection(d, 'users').findOne({ _id: e.userId });
        if (user?.displayName) named.push({ name: user.displayName, avatar: user.avatar ?? '', me: String(e.userId) === String(userId), state: p.state, used: p.used });
      }
      return c.json({
        id: _id, kind, title, metric, startsOn, endsOn, closed, joined: !!entry, people: entries.length,
        rule: challenge.rule, app: challenge.rule.app, about: about(kind, challenge.rule),
        counts: tally(all.map((x) => x.p)), standing: standingOrder(named).slice(0, 50), hidden: entries.length - named.length,
        ...(entry && { progress: all.find((x) => String(x.e.userId) === String(userId))?.p ?? await progressOf(d, challenge, userId, entry.joinedAt, now) }),
      });
    }
    const scores = await challengeScores(d, challenge, to);
    const rows = rank(scores, metric).map((r) => {
      const s = scores.find((x) => String(x.userId) === String(r.userId))!;
      return { rank: r.rank, value: r.value, name: s.name, avatar: s.avatar, me: String(r.userId) === String(userId) };
    });
    const day = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / DAY_MS) + 1;
    return c.json({
      id: _id, kind, title, metric, startsOn, endsOn, closed,
      joined: !!entry, people: entries.length,
      daysDone: to < startsOn ? 0 : day(startsOn, to), daysTotal: day(startsOn, endsOn),
      rows: rows.slice(0, 50), mine: rows.find((r) => r.me) ?? null, total: rows.length,
    });
  });
}
