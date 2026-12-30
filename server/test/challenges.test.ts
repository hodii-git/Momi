import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { buildApp } from '../src/app.ts';
import { connect, ensureIndexes } from '../src/db.ts';
import { openChallenges, schedule } from '../src/jobs/challenges.ts';

test('current and next of each kind; weeks start on Monday', () => {
  const s = schedule(new Date('2026-12-30T12:00:00Z'));
  assert.equal(s.length, 6);
  assert.deepEqual(s.filter((c) => c.kind === 'weekly').map((c) => [c.startsOn, c.endsOn]), [['2026-12-28', '2027-01-03'], ['2027-01-04', '2027-01-10']]);
  assert.equal(schedule(new Date('2027-01-03T23:00:00Z'))[1].startsOn, '2026-12-28'); // Sunday
});

const uri = process.env.MONGODB_URI;

test('running twice makes no duplicates, and old ones close', { skip: !uri && 'set MONGODB_URI to run' }, async (t) => {
  const { client, db } = await connect(uri!, `momi_test_${randomUUID().slice(0, 8)}`);
  t.after(async () => { await db.dropDatabase(); await client.close(); });
  await ensureIndexes(db);
  await openChallenges(db, new Date('2026-12-20T12:00:00Z'));
  await openChallenges(db, new Date('2026-12-20T12:00:00Z'));
  assert.equal(await db.collection('challenges').countDocuments({}), 6);
  const app = buildApp(async () => db);
  const made = await app.request('/accounts', { method: 'POST', body: '{}' }, { ip: '1.1.1.1' });
  const { token } = (await made.json()) as { token: string };
  const list = (await (await app.request('/challenges', { headers: { authorization: `Bearer ${token}` } })).json()) as { current: unknown[]; next: unknown[] };
  // The three ranked ones, plus the goals on show from the catalogue
  assert.equal(list.current.filter((x: any) => !x.about).length, 3);
  assert.equal(list.next.length, 3);
  assert.ok(await db.collection('challenges').findOne({ startsOn: '2026-12-20', closed: true }));
});

test('join needs opting in; ranking lists who joined; leaving removes', { skip: !uri && 'set MONGODB_URI to run' }, async (t) => {
  const { client, db } = await connect(uri!, `momi_test_${randomUUID().slice(0, 8)}`);
  t.after(async () => { await db.dropDatabase(); await client.close(); });
  await ensureIndexes(db);
  const app = buildApp(async () => db);
  const made = await app.request('/accounts', { method: 'POST', body: JSON.stringify({ displayName: 'Low' }) }, { ip: '2.2.2.2' });
  const { token } = (await made.json()) as { token: string };
  const send = async (method: string, url: string, body?: object) => {
    const res = await app.request(url, { method, headers: { authorization: `Bearer ${token}` }, body: body && JSON.stringify(body) });
    return { status: res.status, json: (await res.json()) as any };
  };
  const weekly = (await send('GET', '/challenges')).json.current.find((c: { kind: string; about?: string }) => c.kind === 'weekly' && !c.about);
  const url = `/challenges/${weekly.id}`;
  assert.equal((await send('POST', `${url}/join`)).status, 409);
  await send('PUT', '/me/consent', { wall: false, boards: true, textVersion: '1' });
  await send('POST', `${url}/join`);
  await send('POST', `${url}/join`);
  assert.equal(await db.collection('entries').countDocuments({}), 1);
  // The list says which ones are mine
  const listed = (await send('GET', '/challenges')).json.current as { id: string; joined: boolean }[];
  assert.deepEqual(listed.filter((c) => c.joined).map((c) => c.id), [weekly.id]);
  // A finished week with a day recorded for every date
  const { ObjectId } = await import('mongodb');
  await db.collection('challenges').updateOne({ _id: new ObjectId(weekly.id) }, { $set: { startsOn: '2026-01-05', endsOn: '2026-01-11' } });
  const userId = (await db.collection('users').findOne({}))!._id;
  for (let n = 5; n <= 11; n++) await db.collection('days').insertOne({ userId, date: `2026-01-${String(n).padStart(2, '0')}`, apps: { a: 10 }, limit: 60, limits: {}, off: false });
  const seen = (await send('GET', url)).json;
  assert.deepEqual([seen.joined, seen.daysDone, seen.mine.rank, seen.mine.value], [true, 7, 1, 7]);
  await send('DELETE', `${url}/join`);
  assert.equal((await send('GET', url)).json.total, 0);
});
