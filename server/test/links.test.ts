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
  const at = Date.parse('2026-12-28T09:30:00Z');
  const rich = { ...day, sessions: [{ app: 'com.tiktok', at, secs: 600 }, { app: 'com.tiktok', at: at + 3_600_000, secs: 45 }] };
  assert.equal((await alex('PUT', '/stats/days', { days: [{ ...rich, apps: { 'com.tiktok': 90 } }] })).statusCode, 200);
  assert.equal((await alex('PUT', '/stats/days', { days: [{ ...day, apps: { 'com.tiktok': 1441 } }] })).statusCode, 400);
  assert.equal((await alex('PUT', '/stats/days', { days: [{ ...day, date: '2999-01-01' }] })).statusCode, 400);
  assert.equal((await alex('PUT', '/stats/days', { days: [{ ...day, date: '2026-02-31' }] })).statusCode, 400);
  assert.equal((await alex('PUT', '/stats/days', { days: [{ ...rich, sessions: [{ app: 'x', at: 5, secs: 9 }] }] })).statusCode, 400);
  const back = (await alex('GET', '/stats/days?from=2026-12-01&to=2026-12-31')).json().days;
  assert.equal(back.length, 1);
  assert.equal(back[0].sessions.length, 2);
  assert.equal((await alex('GET', '/stats/days?from=2020-01-01&to=2026-12-31')).statusCode, 400);
  assert.equal((await james('GET', '/stats/days?from=2026-12-01&to=2026-12-31')).json().days.length, 0);
  const saved = await db.collection('days').find({}).toArray();
  assert.equal(saved.length, 1);
  assert.equal(saved[0].apps['com.tiktok'], 90);

  // A referee sees the totals of the person who invited them, and never the sessions
  const alexId = (await alex('GET', '/me')).json().userId;
  const seen = await james('GET', `/people/${alexId}/days?from=2026-12-01&to=2026-12-31`);
  assert.equal(seen.statusCode, 200);
  assert.equal(seen.json().name, 'Alex');
  assert.equal(seen.json().days.length, 1);
  assert.equal(seen.json().days[0].apps['com.tiktok'], 90);
  assert.equal('sessions' in seen.json().days[0], false);
  assert.equal((await sam('GET', `/people/${alexId}/days?from=2026-12-01&to=2026-12-31`)).statusCode, 404); // no link
  assert.equal((await alex('GET', `/people/${alexId}/days?from=2026-12-01&to=2026-12-31`)).statusCode, 404); // not yourself
  const jamesId = (await james('GET', '/me')).json().userId;
  assert.equal((await alex('GET', `/people/${jamesId}/days?from=2026-12-01&to=2026-12-31`)).statusCode, 404); // a referee shares nothing
  assert.equal((await send('GET', `/people/${alexId}/days?from=2026-12-01&to=2026-12-31`)).statusCode, 401);
  assert.equal((await james('GET', `/people/${alexId}/days?from=2020-01-01&to=2026-12-31`)).statusCode, 400);

  // Friends: listed apart from referees, work both ways, and see no usage
  const invite = async (who: typeof alex) => (await who('POST', '/invites', { type: 'friend' })).json().token;
  assert.equal((await sam('POST', `/invites/${await invite(alex)}/accept`)).statusCode, 200);
  assert.equal((await alex('POST', `/invites/${await invite(sam)}/accept`)).statusCode, 409);
  const samId = (await sam('GET', '/me')).json().userId;
  const [friend] = (await alex('GET', '/friends')).json();
  assert.equal(friend.userId, samId);
  assert.equal('name' in friend, false);
  assert.equal((await sam('GET', '/friends')).json()[0].userId, alexId);
  assert.equal((await alex('GET', '/links')).json().length, 1);
  assert.deepEqual((await sam('GET', '/links')).json(), []);
  assert.equal((await sam('GET', `/people/${alexId}/days?from=2026-12-01&to=2026-12-31`)).statusCode, 404);
  assert.equal((await sam('DELETE', `/links/${friend.id}`)).statusCode, 204);
  assert.deepEqual((await alex('GET', '/friends')).json(), []);

  assert.equal((await james('DELETE', '/me')).statusCode, 204);
  assert.equal((await james('GET', '/me')).statusCode, 401);
  assert.deepEqual((await alex('GET', '/links')).json(), []);

  // The limit is counted in the database, so it holds across functions
  let last = 0;
  for (let i = 0; i < 61; i++) last = (await send('GET', `/invites/${token}`)).statusCode;
  assert.equal(last, 429);
});
