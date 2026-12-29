import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { buildApp } from '../src/app.ts';
import { connect, ensureIndexes } from '../src/db.ts';
import { DisplayName } from '../src/names.ts';

test('display names', () => {
  for (const good of ['Alex', 'Mama Momi', 'Zoë_7', "O'Neil", 'Scunthorpe', 'Cassandra']) assert.ok(DisplayName.safeParse(good).success, good);
  for (const bad of ['A', 'x'.repeat(21), 'me@mail.com', 'www.site.com', '0712 345 678', 'fuck', 'sh1t head', 'n1gger', 'a\u200bb'])
    assert.ok(!DisplayName.safeParse(bad).success, bad);
});

const uri = process.env.MONGODB_URI;

test('sharing consent and public profiles', { skip: !uri && 'set MONGODB_URI to run' }, async (t) => {
  const { client, db } = await connect(uri!, `momi_test_${randomUUID().slice(0, 8)}`);
  t.after(async () => { await db.dropDatabase(); await client.close(); });
  await ensureIndexes(db);
  const app = buildApp(async () => db);
  const person = async (profile: object) => {
    const made = await app.request('/accounts', { method: 'POST', body: JSON.stringify(profile) }, { ip: '1.2.3.4' });
    const { token, userId } = (await made.json()) as { token: string; userId: string };
    const send = async (method: string, url: string, body?: object) => {
      const res = await app.request(url, { method, headers: { authorization: `Bearer ${token}` }, body: body && JSON.stringify(body) }, { ip: '1.2.3.4' });
      const text = await res.text();
      return { status: res.status, json: text ? JSON.parse(text) : null };
    };
    return { id: userId, send };
  };
  const alex = await person({ name: 'Alex Real', displayName: 'Scroller', avatar: 'panda' });
  const sam = await person({ name: 'Sam' });
  const profile = `/profiles/${alex.id}`;

  assert.equal((await alex.send('GET', '/me/consent')).json.wall, false);
  assert.equal((await sam.send('GET', profile)).status, 404); // nothing shared yet
  assert.equal((await alex.send('PUT', '/me/consent', { wall: true })).status, 400);
  await alex.send('PUT', '/me/consent', { wall: false, boards: true, textVersion: '1' });
  assert.deepEqual((await sam.send('GET', profile)).json, { userId: alex.id, displayName: 'Scroller', avatar: 'panda' });
  const off = await alex.send('PUT', '/me/consent', { wall: false, boards: false, textVersion: '1' });
  assert.equal(off.json.boards, false);
  assert.equal((await sam.send('GET', profile)).status, 404); // opting out closes it again
  assert.equal(await db.collection('consents').countDocuments({}), 2); // both changes kept

  const { token } = (await alex.send('POST', '/invites', { type: 'referee' })).json;
  await sam.send('POST', `/invites/${token}/accept`);
  assert.equal((await sam.send('GET', profile)).status, 200); // linked people may see it
  assert.equal((await alex.send('PATCH', '/me', { displayName: 'fuck' })).status, 400);

  assert.equal((await alex.send('PATCH', '/me', { country: 'Kenya', region: 'Nairobi' })).json.region, 'Nairobi');
  assert.equal((await alex.send('PATCH', '/me', { region: '' })).json.region, '');
  assert.deepEqual(Object.keys((await sam.send('GET', profile)).json), ['userId', 'displayName', 'avatar']);

  await alex.send('DELETE', '/me');
  assert.equal(await db.collection('consents').countDocuments({}), 0);
});
