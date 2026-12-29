import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { ObjectId } from 'mongodb';
import { buildApp } from '../src/app.ts';
import { connect, ensureIndexes, INDEXES } from '../src/db.ts';
import { collection } from '../src/models.ts';

const uri = process.env.MONGODB_URI;

// Uses a throwaway database with a random name, and drops it afterwards
test('database: health, indexes and unique keys', { skip: !uri && 'set MONGODB_URI to run' }, async (t) => {
  const { client, db } = await connect(uri!, `momi_test_${randomUUID().slice(0, 8)}`);
  t.after(async () => { await db.dropDatabase(); await client.close(); });

  assert.deepEqual(await (await buildApp(async () => db).request('/health')).json(), { ok: true, database: 'up' });

  await ensureIndexes(db);
  await ensureIndexes(db);
  for (const [name, indexes] of Object.entries(INDEXES)) {
    if (indexes.length) assert.equal((await db.collection(name).indexes()).length, indexes.length + 1, name);
  }

  const insertedId = new ObjectId();
  const day = { userId: insertedId, date: '2026-12-29', apps: {}, limit: 120, limits: {}, off: false, receivedAt: new Date() };
  await collection(db, 'days').insertOne({ ...day });
  await assert.rejects(collection(db, 'days').insertOne({ ...day }), /duplicate key/);
});
