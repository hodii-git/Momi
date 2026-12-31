import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { buildApp } from '../src/app.ts';
import { connect, ensureIndexes } from '../src/db.ts';
import { problem, tidy } from '../src/routes/chat.ts';

const uri = process.env.MONGODB_URI;

test('chat message rules', () => {
  assert.equal(problem(tidy('  Stayed under 2h 30m for 12 days!  ')), null);
  assert.equal(problem(tidy('I scrolled 1,000 videos in 2026.')), null);
  for (const bad of ['', '   \u200B ', 'x'.repeat(501), 'see www.spam.com', 'mail me a@b.co', 'call 0712 345 678', 'call +254712345678', 'a'.repeat(20), 'fuck this'])
    assert.ok(problem(tidy(bad)), JSON.stringify(bad.slice(0, 30)));
  assert.equal(tidy('one\n\n\n\n\ntwo\u202E'), 'one\n\ntwo');
});

test('chat: post, read, spam limits, report, block and delete', { skip: !uri && 'set MONGODB_URI to run' }, async (t) => {
  const { client, db } = await connect(uri!, `momi_test_${randomUUID().slice(0, 8)}`);
  t.after(async () => { await db.dropDatabase(); await client.close(); });
  await ensureIndexes(db);
  const app = buildApp(async () => db);
  let n = 0;
  const person = async (displayName?: string) => {
    const ip = `5.5.5.${n++}`;
    const made = await app.request('/accounts', { method: 'POST', body: JSON.stringify(displayName ? { displayName } : {}) }, { ip });
    const { token } = (await made.json()) as { token: string };
    return async (method: string, url: string, body?: object) => {
      const res = await app.request(url, { method, headers: { authorization: `Bearer ${token}` }, body: body && JSON.stringify(body) }, { ip });
      return { status: res.status, json: (res.status === 204 ? null : await res.json()) as any };
    };
  };
  const ann = await person('Ann'), ben = await person('Ben'), cat = await person('Cat'), dan = await person('Dan'), nobody = await person();

  assert.equal((await app.request('/chat')).status, 401);
  assert.equal((await nobody('POST', '/chat', { text: 'hi' })).status, 403);
  const first = await ann('POST', '/chat', { text: 'Hello all' });
  assert.equal(first.status, 201);
  assert.equal((await ann('POST', '/chat', { text: 'hello ALL!' })).status, 409);
  assert.equal((await ann('POST', '/chat', { text: 'visit spam.com' })).status, 400);

  const seen = (await ben('GET', '/chat')).json;
  assert.deepEqual(seen.messages.map((m: any) => [m.name, m.text, m.mine]), [['Ann', 'Hello all', false]]);
  assert.equal(seen.more, false);
  const { id } = first.json;
  assert.equal((await ben('DELETE', `/chat/${id}`)).status, 404);
  assert.equal((await ann('POST', `/chat/${id}/report`, { reason: 'Spam' })).status, 404);

  // One report hides it from the reporter; three take it down for everyone
  await ben('POST', `/chat/${id}/report`, { reason: 'Spam' });
  await ben('POST', `/chat/${id}/report`, { reason: 'Spam' });
  assert.equal((await ben('GET', '/chat')).json.messages.length, 0);
  assert.equal((await dan('GET', '/chat')).json.messages.length, 1);
  await cat('POST', `/chat/${id}/report`, { reason: 'Harassment' });
  assert.equal((await dan('GET', '/chat')).json.messages.length, 1);
  await dan('POST', `/chat/${id}/report`, { reason: 'Offensive' });
  assert.equal((await ann('GET', '/chat')).json.messages.length, 0);

  // A block hides each from the other
  const two = (await cat('POST', '/chat', { text: 'From Cat' })).json;
  const annId = first.json.userId;
  await cat('POST', `/blocks/${annId}`);
  assert.equal((await ann('GET', '/chat')).json.messages.length, 0);
  assert.equal((await cat('DELETE', `/chat/${two.id}`)).status, 204);

  // Five in quick succession, then stop
  const codes: number[] = [];
  for (let i = 0; i < 11; i++) codes.push((await dan('POST', '/chat', { text: `message ${'abcdefghijk'[i]}` })).status);
  assert.ok(codes.includes(429), codes.join());

  await dan('DELETE', '/me');
  assert.equal(await db.collection('messages').countDocuments({ userId: { $exists: true }, hidden: { $ne: true } }), 0);
});
