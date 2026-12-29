import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { buildApp } from '../src/app.ts';
import { connect, ensureIndexes } from '../src/db.ts';

const uri = process.env.MONGODB_URI;

test('accounts and invite links', { skip: !uri && 'set MONGODB_URI to run' }, async (t) => {
  const { client, db } = await connect(uri!, `momi_test_${randomUUID().slice(0, 8)}`);
  t.after(async () => { await db.dropDatabase(); await client.close(); });
  await ensureIndexes(db);
  const app = buildApp(async () => db);
  const send = async (method: string, url: string, payload?: object, headers?: Record<string, string>) => {
    const res = await app.request(url, { method, headers, body: payload && JSON.stringify(payload) }, { ip: '1.2.3.4' });
    const body = await res.text();
    return { statusCode: res.status, body, json: () => JSON.parse(body) };
  };

  const person = async (name: string) => {
    const made = await send('POST', '/accounts', { name });
    assert.equal(made.statusCode, 201);
    const headers = { authorization: `Bearer ${made.json().token}` };
    return (method: string, url: string, payload?: object) => send(method, url, payload, headers);
  };
  const alex = await person('Alex'), james = await person('James'), sam = await person('Sam');

  assert.equal((await send('GET', '/me')).statusCode, 401);
  assert.equal((await alex('GET', '/me')).json().name, 'Alex');
  assert.equal((await alex('PATCH', '/me', { email: 'x@y.z' })).statusCode, 400);

  const { token, url } = (await alex('POST', '/invites', { type: 'referee' })).json();
  assert.ok(url.endsWith(`/i/${token}`));
  assert.match((await send('GET', `/i/${token}`)).body, /momi:\/\/invite\//);
  assert.deepEqual((await send('GET', `/invites/${token}`)).json(), { type: 'referee', from: 'Alex' });
  assert.equal((await alex('POST', `/invites/${token}/accept`)).statusCode, 400);
  assert.equal((await james('POST', `/invites/${token}/accept`)).statusCode, 200);
  assert.equal((await sam('POST', `/invites/${token}/accept`)).statusCode, 409);

  const [mine] = (await alex('GET', '/links')).json();
  assert.equal(mine.name, 'James');
  assert.equal(mine.side, 'watcher');
  assert.equal((await james('GET', '/links')).json()[0].side, 'watching');
  assert.equal((await sam('DELETE', `/links/${mine.id}`)).statusCode, 404);

  // Stats: saving twice makes one document per day, bad input is refused
  const day = { date: '2026-12-28', apps: { 'com.tiktok': 120 }, limit: 60 };
  assert.equal((await send('PUT', '/stats/days', { days: [day] })).statusCode, 401);
  assert.equal((await alex('PUT', '/stats/days', { days: [] })).statusCode, 400);
  assert.equal((await alex('PUT', '/stats/days', { days: [{ ...day, date: 'yesterday' }] })).statusCode, 400);
  assert.equal((await alex('PUT', '/stats/days', { days: [day, { ...day, apps: { 'com.tiktok': 5 } }] })).json().saved, 1);
  assert.equal((await alex('PUT', '/stats/days', { days: [{ ...day, apps: { 'com.tiktok': 90 } }] })).statusCode, 200);
  const saved = await db.collection('days').find({}).toArray();
  assert.equal(saved.length, 1);
  assert.equal(saved[0].apps['com.tiktok'], 90);

  assert.equal((await james('DELETE', '/me')).statusCode, 204);
  assert.equal((await james('GET', '/me')).statusCode, 401);
  assert.deepEqual((await alex('GET', '/links')).json(), []);

  // The limit is counted in the database, so it holds across functions
  let last = 0;
  for (let i = 0; i < 61; i++) last = (await send('GET', `/invites/${token}`)).statusCode;
  assert.equal(last, 429);
});
