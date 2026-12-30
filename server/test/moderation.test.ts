import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { buildApp } from '../src/app.ts';
import { connect, ensureIndexes } from '../src/db.ts';

const uri = process.env.MONGODB_URI;

test('a block hides both ways and can be undone; reports are not duplicated', { skip: !uri && 'set MONGODB_URI to run' }, async (t) => {
  const { client, db } = await connect(uri!, `momi_test_${randomUUID().slice(0, 8)}`);
  t.after(async () => { await db.dropDatabase(); await client.close(); });
  await ensureIndexes(db);
  const app = buildApp(async () => db);
  const person = async (name: string, ip: string) => {
    const made = await app.request('/accounts', { method: 'POST', body: JSON.stringify({ displayName: name }) }, { ip });
    const { token } = (await made.json()) as { token: string };
    const send = async (method: string, url: string, body?: object) => {
      const res = await app.request(url, { method, headers: { authorization: `Bearer ${token}` }, body: body && JSON.stringify(body) });
      return { status: res.status, json: (await res.json()) as any };
    };
    await send('PUT', '/me/consent', { wall: true, boards: true, textVersion: '2' });
    return { send, id: String((await db.collection('users').findOne({ displayName: name }))!._id) };
  };
  const a = await person('Ann', '3.3.3.3'), b = await person('Ben', '4.4.4.4');
  assert.equal((await a.send('GET', `/wall/${b.id}`)).status, 200);
  await a.send('POST', '/reports', { userId: b.id, reason: 'Harassment' });
  await a.send('POST', '/reports', { userId: b.id, reason: 'Harassment' });
  assert.equal(await db.collection('reports').countDocuments({}), 1);
  await a.send('POST', `/blocks/${b.id}`);
  assert.equal((await a.send('GET', `/wall/${b.id}`)).status, 404);
  assert.equal((await b.send('GET', `/wall/${a.id}`)).status, 404);
  assert.deepEqual((await a.send('GET', '/blocks')).json.map((x: { name: string }) => x.name), ['Ben']);
  assert.deepEqual((await b.send('GET', '/blocks')).json, []);
  await a.send('DELETE', `/blocks/${b.id}`);
  assert.equal((await b.send('GET', `/wall/${a.id}`)).status, 200);
});
