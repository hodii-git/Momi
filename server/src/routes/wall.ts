/**
 * The Wall of Shame (BUILD_PLAN.md P4-24). Give and get: only someone who has the wall switched on can read it,
 * and only people who have it on now are on it. Worked out when asked for, so opting out removes a person at once.
 */
import type { App, GetDb } from '../app.ts';
import { ObjectId, type Db } from 'mongodb';
import { z } from 'zod';
import { userOf } from '../auth.ts';
import { ApiError, parse } from '../http.ts';
import { closedPeriods, optedIn } from '../jobs/boards.ts';
import { collection } from '../models.ts';
import { personStats } from '../person.ts';
import { BASELINE_DAYS, leastTime, mostImproved, type Days } from '../score.ts';
import { consentOf } from './consent.ts';

export const TOP = 500;
const DAY_MS = 86_400_000;
/** The same names as src/apps.ts in the app. Other apps have no name the server can show, so they get no list. */
const APPS: Record<string, string[]> = {
  TikTok: ['com.zhiliaoapp.musically', 'com.ss.android.ugc.trill'],
  Instagram: ['com.instagram.android'],
  YouTube: ['com.google.android.youtube'],
};

type Person = { userId: string; name: string; avatar: string; days: Days };
type Row = { userId: string; name: string; avatar: string; value: number };

const top = (rows: Row[]) => rows.sort((a, b) => b.value - a.value || a.userId.localeCompare(b.userId)).slice(0, TOP);

const Id = z.object({ userId: z.string().regex(/^[a-f0-9]{24}$/) });

/** The lists for one week. Someone with a missing day is left out, never counted as zero. */
export function wallLists(people: Person[], from: string, to: string) {
  const time: Row[] = [], worse: Row[] = [];
  const apps = Object.keys(APPS).map((app) => ({ app, rows: [] as Row[] }));
  for (const { days, ...who } of people) {
    const average = leastTime(days, from, to);
    if (average === null) continue;
    if (average > 0) time.push({ ...who, value: average });
    const saved = mostImproved(days, from, to);
    if (saved !== null && saved < 0) worse.push({ ...who, value: -saved });
    const week = Object.entries(days).filter(([date]) => date >= from && date <= to).map(([, day]) => day);
    for (const { app, rows } of apps) {
      const minutes = week.reduce((n, day) => n + APPS[app].reduce((m, pkg) => m + (day.apps[pkg] ?? 0), 0), 0) / week.length;
      if (minutes > 0) rows.push({ ...who, value: minutes });
    }
  }
  return { most: top(time), worse: top(worse), apps: apps.map(({ app, rows }) => ({ app, rows: top(rows) })).filter((a) => a.rows.length) };
}

async function sharers(d: Db, from: string, to: string) {
  const since = new Date(Date.parse(`${from}T00:00:00Z`) - BASELINE_DAYS * DAY_MS).toISOString().slice(0, 10);
  const people: Person[] = [];
  for (const id of await optedIn(d, 'wall')) {
    const user = await collection(d, 'users').findOne({ _id: id as ObjectId });
    if (!user?.displayName) continue;
    const days = await collection(d, 'days').find({ userId: id, date: { $gte: since, $lte: to } }, { projection: { sessions: 0 } }).toArray();
    people.push({ userId: String(id), name: user.displayName, avatar: user.avatar ?? '', days: Object.fromEntries(days.map((x) => [x.date, x])) as Days });
  }
  return people;
}

export function wallRoutes(app: App, db: GetDb) {
  app.get('/wall', async (c) => {
    const d = await db(), viewer = await userOf(d, c);
    if (!(await consentOf(d, viewer)).wall) throw new ApiError(403, 'not_sharing', 'Share your own stats to see the wall.');
    const { from, to } = closedPeriods(new Date()).find((p) => p.period.startsWith('week'))!;
    const everyone = await sharers(d, from, to);
    const lists = wallLists(everyone, from, to);
    const mark = (rows: Row[]) => rows.map((r) => ({ ...r, me: r.userId === String(viewer) }));
    return c.json({ from, to, people: everyone.length, most: mark(lists.most), worse: mark(lists.worse), apps: lists.apps.map((a) => ({ app: a.app, rows: mark(a.rows) })) });
  });

  // One person on the wall. Same rule both ways: I share, and they share now.
  app.get('/wall/:userId', async (c) => {
    const d = await db(), viewer = await userOf(d, c);
    if (!(await consentOf(d, viewer)).wall) throw new ApiError(403, 'not_sharing', 'Share your own stats to see the wall.');
    const id = new ObjectId(parse(Id, c.req.param()).userId);
    const user = (await consentOf(d, id)).wall ? await collection(d, 'users').findOne({ _id: id }) : null;
    if (!user?.displayName) throw new ApiError(404, 'not_found', 'This person is not on the wall.');
    const now = Date.now();
    const since = new Date(now - 45 * DAY_MS).toISOString().slice(0, 10);
    const days = await collection(d, 'days').find({ userId: id, date: { $gte: since } }).toArray();
    return c.json({
      userId: String(id), name: user.displayName, avatar: user.avatar ?? '', gender: user.gender ?? '', me: String(id) === String(viewer),
      stats: personStats(days, new Date(now).toISOString().slice(0, 10)),
    });
  });
}
