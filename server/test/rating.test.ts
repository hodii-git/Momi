import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { buildApp } from '../src/app.ts';
import { connect, ensureIndexes } from '../src/db.ts';

const uri = process.env.MONGODB_URI;

test('the rating is only shown when a real one is stored', { skip: !uri && 'set MONGODB_URI to run' }, async (t) => {
  const { client, db } = await connect(uri!, `momi_test_${randomUUID().slice(0, 8)}`);
  t.after(async () => { await db.dropDatabase(); await client.close(); });
  await ensureIndexes(db);
  const app = buildApp(async () => db);
  const get = async () => (await app.request('/rating')).json();
  assert.equal(await get(), null);
  await db.collection<{ _id: string }>('settings').insertOne({ _id: 'storeRating', average: 9, count: 3 } as never);
  assert.equal(await get(), null);
  await db.collection<{ _id: string }>('settings').updateOne({ _id: 'storeRating' }, { $set: { average: 4.6, count: 128 } as never });
  assert.deepEqual(await get(), { average: 4.6, count: 128 });
});
