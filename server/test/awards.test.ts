import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { ObjectId } from 'mongodb';
import { buildApp } from '../src/app.ts';
import { connect, ensureIndexes } from '../src/db.ts';
import { awardClosed, boardTitle, topThree } from '../src/jobs/awards.ts';

test('titles say where and what', () => {
  assert.equal(boardTitle({ scope: 'world', place: '', metric: 'leastTime' }), 'World: Least time');
  assert.equal(boardTitle({ scope: 'country', place: 'kenya', metric: 'streak' }), 'Kenya: Longest streak');
  assert.equal(boardTitle({ scope: 'region', place: 'kenya/nairobi county', metric: 'mostImproved' }), 'Nairobi County: Most improved');
});

test('ranks 1 to 3 count, and a tie at third place keeps everyone in it', () => {
  const rows = [1, 2, 3, 3, 5, 6].map((rank) => ({ rank }));
  assert.deepEqual(topThree(rows).map((r) => r.rank), [1, 2, 3, 3]);
});

const uri = process.env.MONGODB_URI;

test('awards: top three only, saved once, never changed, shown to others only if shared', { skip: !uri && 'set MONGODB_URI to run' }, async (t) => {
  const { client, db } = await connect(uri!, `momi_test_${randomUUID().slice(0, 8)}`);
  t.after(async () => { await db.dropDatabase(); await client.close(); });
  await ensureIndexes(db);
  const app = buildApp(async () => db);
  const ids = [0, 1, 2, 3].map(() => new ObjectId());
  const now = new Date('2026-12-30T12:00:00Z');
  await db.collection('boards').insertOne({
    scope: 'world', place: '', period: 'week:2026-12-21', metric: 'leastTime', closed: true, builtAt: now,
    rows: ids.map((userId, i) => ({ userId, value: 30 + i * 10, rank: i + 1 })),
  });
  assert.equal(await awardClosed(db, now), 3);
  assert.equal(await awardClosed(db, now), 0); // again: nothing new
  // The board changing later does not change what was saved
  await db.collection('boards').updateOne({}, { $set: { 'rows.0.value': 999 } });
  await awardClosed(db, now);
  const first = await db.collection('awards').findOne({ userId: ids[0] });
  assert.deepEqual([first!.rank, first!.stats.value, first!.title], [1, 30, 'World: Least time']);
  assert.equal(await db.collection('awards').countDocuments({ userId: ids[3] }), 0);

  // Two people with accounts: the winner and someone looking
  const made = async (ip: string) => ((await (await app.request('/accounts', { method: 'POST', body: '{}' }, { ip })).json()) as { token: string });
  const me = await made('3.3.3.3'), other = await made('4.4.4.4');
  const mine = (await db.collection('users').find({}).sort({ _id: 1 }).toArray())[0]._id;
  await db.collection('awards').insertOne({ userId: mine, source: 'challenge', sourceId: new ObjectId(), title: 'Daily', period: 'daily:2026-12-20', rank: 2, stats: { value: 12, ranked: 5 }, earnedAt: now });
  const get = async (url: string, token: string) => { const res = await app.request(url, { headers: { authorization: `Bearer ${token}` } }); return { status: res.status, json: (await res.json()) as any }; };
  const own = await get('/awards', me.token);
  assert.deepEqual([own.status, own.json.stars, own.json.second], [200, 1, 1]);
  assert.equal((await get(`/awards/${mine}`, other.token)).status, 404); // not shared
  await db.collection('consents').insertOne({ userId: mine, wall: false, boards: true, textVersion: '1', at: now });
  const seen = await get(`/awards/${mine}`, other.token);
  assert.deepEqual([seen.status, seen.json.awards[0].title, seen.json.awards[0].stats.value], [200, 'Daily', 12]);
});
