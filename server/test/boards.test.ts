import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { ObjectId } from 'mongodb';
import { buildApp } from '../src/app.ts';
import { connect, ensureIndexes } from '../src/db.ts';
import { buildBoards, closedPeriods, rank, removeFromBoards } from '../src/jobs/boards.ts';

test('periods close 48 hours late', () => {
  assert.deepEqual(closedPeriods(new Date('2026-12-30T12:00:00Z')).map((p) => p.period), ['day:2026-12-27', 'week:2026-12-21', 'year:2025']);
  assert.equal(closedPeriods(new Date('2027-01-04T12:00:00Z'))[2].period, 'year:2026');
});

test('ties share a rank; less time wins, longer streak wins', () => {
  const [a, b, c] = [new ObjectId(), new ObjectId(), new ObjectId()];
  const rows = [{ userId: a, value: 50 }, { userId: b, value: 10 }, { userId: c, value: 10 }];
  assert.deepEqual(rank(rows, 'leastTime').map((r) => r.rank), [1, 1, 3]);
  assert.equal(rank(rows, 'streak')[0].userId, a);
});

const uri = process.env.MONGODB_URI;

test('boards hold only opted-in people, and opting out removes them', { skip: !uri && 'set MONGODB_URI to run' }, async (t) => {
  const { client, db } = await connect(uri!, `momi_test_${randomUUID().slice(0, 8)}`);
  t.after(async () => { await db.dropDatabase(); await client.close(); });
  await ensureIndexes(db);
  const add = async (boards: boolean, minutes: number) => {
    const _id = new ObjectId();
    await db.collection('users').insertOne({ _id, country: 'Kenya', role: 'user', createdAt: new Date() });
    await db.collection('consents').insertOne({ userId: _id, wall: false, boards, textVersion: '1', at: new Date() });
    await db.collection('days').insertOne({ userId: _id, date: '2026-12-27', apps: { a: minutes }, limit: 60, limits: {}, off: false });
    return _id;
  };
  const low = await add(true, 10), high = await add(true, 90);
  await add(false, 1);
  const now = new Date('2026-12-30T12:00:00Z');
  await buildBoards(db, now);
  const board = () => db.collection('boards').findOne({ scope: 'country', place: 'kenya', period: 'day:2026-12-27', metric: 'leastTime' });
  assert.deepEqual((await board())!.rows.map((r: { userId: ObjectId }) => String(r.userId)), [String(low), String(high)]);
  const count = await db.collection('boards').countDocuments({});
  await buildBoards(db, now);
  assert.equal(await db.collection('boards').countDocuments({}), count);
  // The API: display names only, my own rank, and nobody who has since opted out
  const app = buildApp(async () => db);
  const made = await app.request('/accounts', { method: 'POST', body: JSON.stringify({ displayName: 'Viewer' }) }, { ip: '9.9.9.9' });
  const { token } = (await made.json()) as { token: string };
  await db.collection('users').updateOne({ _id: low }, { $set: { displayName: 'Low' } });
  const read = async () => (await (await app.request('/boards?scope=world&period=day', { headers: { authorization: `Bearer ${token}` } })).json()) as { rows: { name: string }[]; mine: unknown; total: number };
  const live = closedPeriods(new Date())[0].period;
  // Upsert: on some real dates this is a period already built above
  await db.collection('boards').updateOne({ scope: 'world', place: '', period: live, metric: 'leastTime' }, { $set: { rows: [{ userId: low, value: 10, rank: 1 }, { userId: high, value: 90, rank: 2 }] } }, { upsert: true });
  assert.deepEqual((await read()).rows.map((r) => r.name), ['Low']);
  assert.equal((await read()).mine, null);
  await db.collection('consents').insertOne({ userId: low, wall: false, boards: false, textVersion: '1', at: new Date() });
  assert.equal((await read()).total, 0);
  await removeFromBoards(db, low);
  assert.deepEqual((await board())!.rows.map((r: { userId: ObjectId; rank: number }) => [String(r.userId), r.rank]), [[String(high), 1]]);
});
