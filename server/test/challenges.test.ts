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
  assert.equal(list.current.length, 3);
  assert.equal(list.next.length, 3);
  assert.ok(await db.collection('challenges').findOne({ startsOn: '2026-12-20', closed: true }));
});
