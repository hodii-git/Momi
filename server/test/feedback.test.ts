import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { buildApp } from '../src/app.ts';
import { connect, ensureIndexes } from '../src/db.ts';
import { reply, waiting } from '../src/inbox.ts';
import { clean } from '../src/routes/feedback.ts';

test('messages lose hidden characters and walls of empty lines', () => {
  assert.equal(clean('  hi\u0000\u202E there\n\n\n\nbye  '), 'hi there\n\nbye');
});

const uri = process.env.MONGODB_URI;

test('feedback goes to the owner, the reply comes back, and only to that person', { skip: !uri && 'set MONGODB_URI to run' }, async (t) => {
  const { client, db } = await connect(uri!, `momi_test_${randomUUID().slice(0, 8)}`);
  t.after(async () => { await db.dropDatabase(); await client.close(); });
  await ensureIndexes(db);
  const app = buildApp(async () => db);
  const join = async (name: string, ip: string) => {
    const made = await app.request('/accounts', { method: 'POST', body: JSON.stringify({ displayName: name }) }, { ip });
    const { token } = (await made.json()) as { token: string };
    return async (method: string, path: string, body?: object) => {
      const res = await app.request(path, { method, body: body && JSON.stringify(body), headers: { authorization: `Bearer ${token}` } });
      return { status: res.status, json: res.status === 204 ? null : ((await res.json()) as any) };
    };
  };
  const nia = await join('Nia', '1.1.1.1'), sam = await join('Sam', '2.2.2.2');
  assert.equal((await nia('POST', '/feedback', { text: '  ' })).status, 400);
  assert.equal((await nia('POST', '/feedback', { text: 'Add a dark mode' })).status, 200);
  assert.equal((await nia('POST', '/feedback', { text: 'Add a dark mode' })).status, 409);
  assert.equal((await nia('POST', '/feedback', { text: 'And another thing' })).status, 429);
  assert.equal((await nia('POST', '/feedback', { text: 'x'.repeat(1001) })).status, 400);
  const [first] = await waiting(db);
  assert.deepEqual([first.name, first.message], ['Nia', 'Add a dark mode']);
  await reply(db, first.id, 'On the list');
  assert.deepEqual(await waiting(db), []);
  assert.deepEqual((await nia('GET', '/feedback')).json.map((m: any) => [m.from, m.text]), [['user', 'Add a dark mode'], ['owner', 'On the list']]);
  assert.deepEqual((await sam('GET', '/feedback')).json, []);
  // Twenty in a day, then no more
  const id = (await db.collection('users').findOne({ displayName: 'Sam' }))!._id;
  await db.collection('feedback').insertMany(Array.from({ length: 20 }, (_, i) => ({ userId: id, from: 'user', text: `n${i}`, createdAt: new Date(Date.now() - 60_000 - i) })));
  assert.equal((await sam('POST', '/feedback', { text: 'one more' })).status, 429);
  await db.collection('feedback').deleteMany({ userId: id });
  await nia('DELETE', '/me');
  assert.equal(await db.collection('feedback').countDocuments({}), 0);
});
