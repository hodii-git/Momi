import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { buildApp } from '../src/app.ts';
import { connect, ensureIndexes } from '../src/db.ts';

const uri = process.env.MONGODB_URI;

test('the free trial cannot be restarted', { skip: !uri && 'set MONGODB_URI to run' }, async (t) => {
  const { client, db } = await connect(uri!, `momi_test_${randomUUID().slice(0, 8)}`);
  t.after(async () => { await db.dropDatabase(); await client.close(); });
  await ensureIndexes(db);
  const app = buildApp(async () => db);
  const send = async (url: string, body: object, token?: string) =>
    (await app.request(url, { method: 'POST', body: JSON.stringify(body), headers: token ? { authorization: `Bearer ${token}` } : {} }, { ip: '1.2.3.4' })).json() as Promise<any>;
  const account = async () => (await send('/accounts', { name: 'Alex' })).token as string;
  const claim = async (token: string, startedAt: number, device: string) => (await send('/me/trial', { startedAt, device }, token)).startedAt as number;

  const old = Date.now() - 10 * 86_400_000, first = await account();
  assert.equal(await claim(first, old, 'phone-one'), old);
  // Reinstalled: a new account and a fresh date, same phone
  assert.equal(await claim(await account(), Date.now(), 'phone-one'), old);
  // Same account, new phone
  assert.equal(await claim(first, Date.now(), 'phone-two'), old);
  // Somebody else on another phone starts fresh
  const fresh = Date.now() - 1000;
  assert.equal(await claim(await account(), fresh, 'phone-three'), fresh);
});
