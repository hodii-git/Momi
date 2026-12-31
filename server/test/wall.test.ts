import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { ObjectId } from 'mongodb';
import { buildApp } from '../src/app.ts';
import { connect, ensureIndexes } from '../src/db.ts';
import { closedPeriods } from '../src/jobs/boards.ts';
import { gone, wallLists } from '../src/routes/wall.ts';
import { decide, openReports } from '../src/review.ts';

const day = (offset: number, from: string) => new Date(Date.parse(`${from}T00:00:00Z`) + offset * 86_400_000).toISOString().slice(0, 10);
/** A week of days from `from`, plus 14 before it. */
const history = (from: string, before: number, during: Record<string, number>) =>
  Object.fromEntries(Array.from({ length: 21 }, (_, i) => [day(i - 14, from), { apps: i < 14 ? { 'com.instagram.android': before } : during, limit: 120 }]));

test('wall lists: most time, getting worse, worst per app; a missing day leaves a person out', () => {
  const from = '2026-12-21', to = '2026-12-27';
  const gap = history(from, 10, { 'com.instagram.android': 900 });
  delete gap[day(2, from)];
  const who = (userId: string, days: ReturnType<typeof history>) => ({ userId, name: userId, avatar: '', days });
  const lists = wallLists([
    who('better', history(from, 300, { 'com.instagram.android': 100 })),
    who('worse', history(from, 30, { 'com.zhiliaoapp.musically': 60, 'com.ss.android.ugc.trill': 30 })),
    who('gap', gap),
  ], from, to);
  assert.deepEqual(lists.most.map((r) => [r.userId, r.value]), [['better', 100], ['worse', 90]]);
  assert.deepEqual(lists.worse.map((r) => [r.userId, r.value]), [['worse', 60]]);
  assert.deepEqual(lists.apps.map((a) => [a.app, a.rows[0].userId, a.rows[0].value]), [['Instagram', 'better', 100], ['TikTok', 'worse', 90]]);
});

test('every app anyone has gets a list, named as their phones report it', () => {
  const from = '2026-12-21', to = '2026-12-27';
  const who = (userId: string, apps: Record<string, number>, names: Record<string, string>) =>
    ({ userId, name: userId, avatar: '', days: Object.fromEntries(Array.from({ length: 7 }, (_, i) => [day(i, from), { apps, names, limit: 120 }])) });
  const lists = wallLists([
    who('a', { 'com.facebook.katana': 30, 'com.snapchat.android': 5, 'no.name': 9 }, { 'com.facebook.katana': 'Facebook', 'com.snapchat.android': 'Snapchat' }),
    who('b', { 'com.facebook.katana': 50 }, { 'com.facebook.katana': 'Facebook' }),
  ], from, to);
  assert.deepEqual(lists.apps.map((a) => [a.app, a.rows.map((r) => r.userId)]), [['Facebook', ['b', 'a']], ['Snapchat', ['a']]]);
});

test('stopped reporting after 3 quiet days, kindly if they had cut down, forgotten after 30', () => {
  const days = Array.from({ length: 21 }, (_, i) => ({ date: day(i, '2026-12-01'), apps: { a: i < 14 ? 300 : 100 }, receivedAt: new Date(`${day(i, '2026-12-01')}T20:00:00Z`) }));
  const at = (iso: string) => gone(days, Date.parse(iso));
  assert.equal(at('2026-12-23T12:00:00Z'), null);
  assert.deepEqual(at('2026-12-25T12:00:00Z'), { since: '2026-12-21', improved: true });
  assert.equal(at('2027-01-25T12:00:00Z'), null);
});

const uri = process.env.MONGODB_URI;

test('wall: 403 until you share, and opting out removes you at once', { skip: !uri && 'set MONGODB_URI to run' }, async (t) => {
  const { client, db } = await connect(uri!, `momi_test_${randomUUID().slice(0, 8)}`);
  t.after(async () => { await db.dropDatabase(); await client.close(); });
  await ensureIndexes(db);
  const app = buildApp(async () => db);
  const { from } = closedPeriods(new Date()).find((p) => p.period.startsWith('week'))!;
  const person = async (displayName: string, ip: string) => {
    const made = await app.request('/accounts', { method: 'POST', body: JSON.stringify({ displayName }) }, { ip });
    const { token, userId } = (await made.json()) as { token: string; userId: string };
    await db.collection('days').insertMany(Object.entries(history(from, 30, { 'com.instagram.android': 200 })).map(([date, d]) => ({ userId: new ObjectId(userId), date, ...d })));
    const send = async (method: string, url: string, body?: object) => {
      const res = await app.request(url, { method, headers: { authorization: `Bearer ${token}` }, body: body && JSON.stringify(body) }, { ip });
      return { status: res.status, json: (await res.json()) as any };
    };
    return { send, share: (wall: boolean) => send('PUT', '/me/consent', { wall, boards: false, textVersion: '2' }) };
  };
  const alex = await person('Alex', '5.5.5.5'), sam = await person('Sam', '6.6.6.6');
  await alex.share(true);
  assert.equal((await sam.send('GET', '/wall')).status, 403);
  await sam.share(true);
  const both = (await sam.send('GET', '/wall')).json;
  assert.deepEqual(both.most.map((r: any) => r.name).sort(), ['Alex', 'Sam']);
  assert.equal(both.most.filter((r: any) => r.me).length, 1);
  // Gone quiet: shown only to the wording that mentions it
  await db.collection('days').updateMany({}, { $set: { receivedAt: new Date(Date.now() - 5 * 86_400_000) } });
  assert.deepEqual((await sam.send('GET', '/wall')).json.left, []);
  await alex.send('PUT', '/me/consent', { wall: true, boards: false, textVersion: '3' });
  assert.deepEqual((await sam.send('GET', '/wall')).json.left.map((r: any) => r.name), ['Alex']);
  // The owner reads a report and removes the person, who cannot switch sharing back on
  const alexId = String((await db.collection('users').findOne({ displayName: 'Alex' }))!._id);
  await sam.send('POST', '/reports', { userId: alexId, reason: 'Offensive name' });
  assert.deepEqual((await openReports(db)).map((r) => [r.name, r.from, r.reason]), [['Alex', 'Sam', 'Offensive name']]);
  await decide(db, alexId, 'remove');
  assert.deepEqual(await openReports(db), []);
  await alex.share(true);
  assert.equal((await alex.send('GET', '/wall')).status, 403);
  await alex.share(false);
  assert.deepEqual((await sam.send('GET', '/wall')).json.most.map((r: any) => r.name), ['Sam']);
  assert.equal((await alex.send('GET', '/wall')).status, 403);
});
