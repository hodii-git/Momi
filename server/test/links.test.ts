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
  const app = buildApp({ db });

  const person = async (name: string) => {
    const made = await app.inject({ method: 'POST', url: '/accounts', payload: { name } });
    assert.equal(made.statusCode, 201);
    const headers = { authorization: `Bearer ${made.json().token}` };
    return (method: 'GET' | 'POST' | 'PATCH' | 'DELETE', url: string, payload?: object) => app.inject({ method, url, headers, payload });
  };
  const alex = await person('Alex'), james = await person('James'), sam = await person('Sam');

  assert.equal((await app.inject('/me')).statusCode, 401);
  assert.equal((await alex('GET', '/me')).json().name, 'Alex');
  assert.equal((await alex('PATCH', '/me', { email: 'x@y.z' })).statusCode, 400);

  const { token, url } = (await alex('POST', '/invites', { type: 'referee' })).json();
  assert.ok(url.endsWith(`/i/${token}`));
  assert.match((await app.inject(`/i/${token}`)).body, /momi:\/\/invite\//);
  assert.deepEqual((await app.inject(`/invites/${token}`)).json(), { type: 'referee', from: 'Alex' });
  assert.equal((await alex('POST', `/invites/${token}/accept`)).statusCode, 400);
  assert.equal((await james('POST', `/invites/${token}/accept`)).statusCode, 200);
  assert.equal((await sam('POST', `/invites/${token}/accept`)).statusCode, 409);

  const [mine] = (await alex('GET', '/links')).json();
  assert.equal(mine.name, 'James');
  assert.equal(mine.side, 'watcher');
  assert.equal((await james('GET', '/links')).json()[0].side, 'watching');
  assert.equal((await sam('DELETE', `/links/${mine.id}`)).statusCode, 404);

  assert.equal((await james('DELETE', '/me')).statusCode, 204);
  assert.equal((await james('GET', '/me')).statusCode, 401);
  assert.deepEqual((await alex('GET', '/links')).json(), []);
});
