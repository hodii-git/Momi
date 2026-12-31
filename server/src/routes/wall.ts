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
import { appKey, LABELS } from '../packages.ts';
import { personStats } from '../person.ts';
import { BASELINE_DAYS, leastTime, mostImproved, type Days } from '../score.ts';
import { blockedFor } from './moderation.ts';
import { consentOf } from './consent.ts';

export const TOP = 500;
const DAY_MS = 86_400_000;
type Person = { userId: string; name: string; avatar: string; days: Days };
type Row = { userId: string; name: string; avatar: string; value: number };

const top = (rows: Row[]) => rows.sort((a, b) => b.value - a.value || a.userId.localeCompare(b.userId)).slice(0, TOP);

/** Days without a report before the wall says so, and after how long it stops saying it. */
const SILENT_AFTER = 3, FORGET_AFTER = 30;

/**
 * Whether someone has stopped reporting, going by when their phone last sent anything. "Stopped reporting" is all
 * that can be known: it may be a flat battery, so it never says they deleted the app.
 */
export function gone(days: { date: string; apps: Record<string, number>; receivedAt: Date }[], now: number) {
  if (!days.length) return null;
  const last = Math.max(...days.map((d) => d.receivedAt.getTime()));
  const quiet = (now - last) / DAY_MS;
  if (quiet < SILENT_AFTER || quiet > FORGET_AFTER) return null;
  const sorted = [...days].sort((a, b) => b.date.localeCompare(a.date));
  const average = (list: typeof days) => list.reduce((n, d) => n + Object.values(d.apps).reduce((a, b) => a + b, 0), 0) / list.length;
  const before = sorted.slice(7, 21);
  // Kind to someone who had cut down: their last week against the two before
  return { since: new Date(last).toISOString().slice(0, 10), improved: before.length >= 7 && average(sorted.slice(0, 7)) < average(before) };
}

async function silent(d: Db, hidden: Set<string>, now: number) {
  const out: { userId: string; name: string; avatar: string; since: string; improved: boolean }[] = [];
  for (const id of await optedIn(d, 'wall')) {
    // Only a yes to the wording that mentions this (version 3) covers it
    if (hidden.has(String(id)) || Number((await consentOf(d, id)).textVersion) < 3) continue;
    const days = await collection(d, 'days').find({ userId: id }, { projection: { sessions: 0 } }).sort({ date: -1 }).limit(21).toArray();
    const left = gone(days, now);
    const user = left && await collection(d, 'users').findOne({ _id: id });
    if (left && user?.displayName) out.push({ userId: String(id), name: user.displayName, avatar: user.avatar ?? '', ...left });
  }
  return out;
}

const Id = z.object({ userId: z.string().regex(/^[a-f0-9]{24}$/) });

/** The lists for one week. Someone with a missing day is left out, never counted as zero. */
export function wallLists(people: Person[], from: string, to: string) {
  const time: Row[] = [], worse: Row[] = [];
  // One list for every app anyone here has time on. Its name is ours if we know the app, otherwise the one most phones report
  const apps = new Map<string, { names: Map<string, number>; rows: Row[] }>();
  for (const { days, ...who } of people) {
    const average = leastTime(days, from, to);
    if (average === null) continue;
    if (average > 0) time.push({ ...who, value: average });
    const saved = mostImproved(days, from, to);
    if (saved !== null && saved < 0) worse.push({ ...who, value: -saved });
    const week = Object.entries(days).filter(([date]) => date >= from && date <= to).map(([, day]) => day);
    const mine = new Map<string, { minutes: number; name?: string }>();
    for (const day of week) for (const [pkg, minutes] of Object.entries(day.apps)) {
      const id = appKey(pkg);
      const app = mine.get(id) ?? { minutes: 0 };
      app.minutes += minutes;
      app.name = LABELS[id] ?? (day as { names?: Record<string, string> }).names?.[pkg] ?? app.name;
      mine.set(id, app);
    }
    for (const [id, { minutes, name }] of mine) {
      if (!name || minutes <= 0) continue;
      const list = apps.get(id) ?? { names: new Map<string, number>(), rows: [] };
      list.names.set(name, (list.names.get(name) ?? 0) + 1);
      list.rows.push({ ...who, value: minutes / week.length });
      apps.set(id, list);
    }
  }
  // Apps the most people are on come first
  const lists = [...apps.values()]
    .map(({ names, rows }) => ({ app: [...names].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0][0], rows: top(rows) }))
    .sort((a, b) => b.rows.length - a.rows.length || a.app.localeCompare(b.app));
  return { most: top(time), worse: top(worse), apps: lists };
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
    const hidden = await blockedFor(d, viewer);
    const everyone = (await sharers(d, from, to)).filter((p) => !hidden.has(p.userId));
    const lists = wallLists(everyone, from, to);
    const mark = (rows: Row[]) => rows.map((r) => ({ ...r, me: r.userId === String(viewer) }));
    const left = await silent(d, new Set([...hidden, String(viewer)]), Date.now());
    return c.json({ from, to, left, people: everyone.length, most: mark(lists.most), worse: mark(lists.worse), apps: lists.apps.map((a) => ({ app: a.app, rows: mark(a.rows) })) });
  });

  // One person on the wall. Same rule both ways: I share, and they share now.
  app.get('/wall/:userId', async (c) => {
    const d = await db(), viewer = await userOf(d, c);
    if (!(await consentOf(d, viewer)).wall) throw new ApiError(403, 'not_sharing', 'Share your own stats to see the wall.');
    const id = new ObjectId(parse(Id, c.req.param()).userId);
    const user = (await consentOf(d, id)).wall && !(await blockedFor(d, viewer)).has(String(id)) ? await collection(d, 'users').findOne({ _id: id }) : null;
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
