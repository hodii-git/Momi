import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { ObjectId } from 'mongodb';
import { buildApp } from '../src/app.ts';
import { CATALOG, showing, SHOWN } from '../src/catalog.ts';
import { connect, ensureIndexes } from '../src/db.ts';
import { personStats } from '../src/person.ts';
import { progress, type Record_ } from '../src/progress.ts';

const at = (iso: string) => Date.parse(iso);
const titles = (iso: string, kind: string) => showing(new Date(iso)).filter((c) => c.kind === kind).map((c) => c.title).join('|');

test('many challenges, a few at a time, each on its own timeline', () => {
  assert.ok(CATALOG.length > 60);
  assert.equal(new Set(CATALOG.map((t) => t.title)).size, CATALOG.length, 'titles are unique');
  const now = showing(new Date('2026-12-30T10:00:00Z'));
  for (const [kind, n] of Object.entries(SHOWN)) assert.equal(now.filter((c) => c.kind === kind).length, n);
  assert.equal(titles('2026-12-30T10:00:00Z', 'daily'), titles('2026-12-30T23:00:00Z', 'daily'));
  assert.notEqual(titles('2026-12-30T10:00:00Z', 'daily'), titles('2026-12-31T10:00:00Z', 'daily'));
  assert.notEqual(titles('2026-12-30T10:00:00Z', 'hourly'), titles('2026-12-30T13:00:00Z', 'hourly'));
  assert.equal(titles('2026-12-29T10:00:00Z', 'weekly'), titles('2026-12-31T10:00:00Z', 'weekly'));
});

const day = (date: string, apps: Record<string, number>, sessions: Record_['sessions'] = [], received = `${date}T23:00:00Z`): Record_ => ({ date, apps, sessions, receivedAt: new Date(received) });
const INSTA = 'com.instagram.android';

test('a 3-hour window: opening fails it, staying away passes once the phone reports', () => {
  const c = { kind: 'hourly' as const, rule: { type: 'avoid' as const, app: 'instagram' as const, n: 0, hours: 3 }, startsOn: '2026-12-30', endsOn: '2026-12-30' };
  const joined = new Date('2026-12-30T09:00:00Z');
  const before = { app: INSTA, at: at('2026-12-30T08:00:00Z'), secs: 600 };
  const run = (days: Record_[], now: string) => progress(c, days, joined, new Date(now)).state;
  assert.equal(run([day('2026-12-30', { [INSTA]: 10 }, [before], '2026-12-30T10:00:00Z')], '2026-12-30T10:00:00Z'), 'going');
  assert.equal(run([day('2026-12-30', { [INSTA]: 10 }, [before], '2026-12-30T10:00:00Z')], '2026-12-30T13:00:00Z'), 'waiting');
  assert.equal(run([day('2026-12-30', { [INSTA]: 10 }, [before], '2026-12-30T12:30:00Z')], '2026-12-30T13:00:00Z'), 'done');
  assert.equal(run([day('2026-12-30', { [INSTA]: 12 }, [before, { app: INSTA, at: at('2026-12-30T11:00:00Z'), secs: 30 }])], '2026-12-30T11:05:00Z'), 'failed');
  assert.equal(run([day('2026-12-30', { 'com.google.android.youtube': 5 })], '2026-12-30T10:00:00Z'), 'untracked');
});

test('day and week goals: opens count visits, every day must be there', () => {
  const opens = { kind: 'daily' as const, rule: { type: 'opens' as const, app: 'all' as const, n: 2 }, startsOn: '2026-12-30', endsOn: '2026-12-30' };
  const visits = [1, 2, 3].map((h) => ({ app: INSTA, at: at(`2026-12-30T0${h}:00:00Z`), secs: 60 }));
  const got = progress(opens, [day('2026-12-30', { [INSTA]: 3 }, visits)], new Date(), new Date('2026-12-30T12:00:00Z'));
  assert.deepEqual([got.state, got.used, got.max], ['failed', 3, 2]);
  const week = { kind: 'weekly' as const, rule: { type: 'minutes' as const, app: 'all' as const, n: 60 }, startsOn: '2026-12-21', endsOn: '2026-12-27' };
  const days = [21, 22, 23, 24, 25, 26, 27].map((d) => day(`2026-12-${d}`, { [INSTA]: 50 }));
  const later = new Date('2026-12-29T12:00:00Z');
  assert.equal(progress(week, days, new Date(), later).state, 'done');
  assert.equal(progress(week, days.slice(1), new Date(), later).state, 'nodata');
});

test('a person on the wall: today, against the past, a year at this pace, top apps', () => {
  const days = Array.from({ length: 8 }, (_, i) => ({ date: `2026-12-${23 + i}`, apps: { [INSTA]: i === 7 ? 431 : 240 }, names: {}, sessions: [{ app: INSTA, at: at(`2026-12-${23 + i}T08:00:00Z`), secs: 600 }, { app: INSTA, at: at(`2026-12-${23 + i}T09:00:00Z`), secs: 1200 }] }));
  const s = personStats(days, '2026-12-30')!;
  assert.deepEqual([s.date, s.minutes, s.vsWeek, s.vsWeeks, s.daysAYear], ['2026-12-30', 431, 80, null, 60]);
  assert.deepEqual(s.apps, [{ app: 'instagram', name: 'Instagram', minutes: 431 + 6 * 240, opens: 14, longest: 1200, averageSecs: 900 }]);
  assert.equal(personStats(days, '2027-01-20'), null);
});

const uri = process.env.MONGODB_URI;

test('joining a goal needs no sharing; people are counted; a wall page needs a yes from both', { skip: !uri && 'set MONGODB_URI to run' }, async (t) => {
  const { client, db } = await connect(uri!, `momi_test_${randomUUID().slice(0, 8)}`);
  t.after(async () => { await db.dropDatabase(); await client.close(); });
  await ensureIndexes(db);
  const app = buildApp(async () => db);
  const person = async (body: object, ip: string) => {
    const made = await app.request('/accounts', { method: 'POST', body: JSON.stringify(body) }, { ip });
    const { token, userId } = (await made.json()) as { token: string; userId: string };
    return { userId, send: async (method: string, url: string, b?: object) => {
      const res = await app.request(url, { method, headers: { authorization: `Bearer ${token}` }, body: b && JSON.stringify(b) }, { ip });
      return { status: res.status, json: (await res.json()) as any };
    } };
  };
  const a = await person({ displayName: 'Scroll King', gender: 'Man' }, '7.7.7.7'), b = await person({ displayName: 'Nia' }, '8.8.8.8');
  const goal = (await a.send('GET', '/challenges')).json.current.find((c: any) => c.about && c.kind === 'daily');
  for (const p of [a, b]) assert.equal((await p.send('POST', `/challenges/${goal.id}/join`)).status, 200);
  const seen = (await a.send('GET', '/challenges')).json.current.find((c: any) => c.id === goal.id);
  assert.deepEqual([seen.people, seen.joined, seen.progress.state], [2, true, 'going']);
  assert.equal((await a.send('GET', `/challenges/${goal.id}`)).json.people, 2);

  const today = new Date().toISOString().slice(0, 10);
  await db.collection('days').insertOne({ userId: new ObjectId(a.userId), date: today, apps: { [INSTA]: 100 }, limit: 60, limits: {}, off: false, receivedAt: new Date() });
  const share = (p: typeof a, textVersion: string) => p.send('PUT', '/me/consent', { wall: true, boards: false, textVersion });
  await share(b, '2'); await share(a, '1'); // the old wording does not cover the new details
  assert.equal((await b.send('GET', `/wall/${a.userId}`)).status, 404);
  await share(a, '2');
  const page = (await b.send('GET', `/wall/${a.userId}`)).json;
  assert.deepEqual([page.name, page.gender, page.stats.minutes, page.stats.apps[0].name], ['Scroll King', 'Man', 100, 'Instagram']);
});
