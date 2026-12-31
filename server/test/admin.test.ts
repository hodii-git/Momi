import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { mountAdmin } from '../src/admin.ts';
import { buildApp } from '../src/app.ts';
import { connect, ensureIndexes } from '../src/db.ts';

const uri = process.env.MONGODB_URI;
const PASSWORD = 'a-long-admin-password';

test('the app itself has no admin page, and a short password makes none', async () => {
  const app = buildApp(async () => { throw new Error('unused'); });
  assert.equal((await app.request('/admin')).status, 404);
  mountAdmin(app, async () => { throw new Error('unused'); }, 'short');
  assert.equal((await app.request('/admin')).status, 404);
});

test('admin', { skip: !uri && 'set MONGODB_URI to run' }, async (t) => {
  const { client, db } = await connect(uri!, `momi_test_${randomUUID().slice(0, 8)}`);
  t.after(async () => { await db.dropDatabase(); await client.close(); });
  await ensureIndexes(db);
  const app = buildApp(async () => db);
  mountAdmin(app, async () => db, PASSWORD);
  const send = async (method: string, url: string, token?: string, body?: object, ip = '9.9.9.9') => {
    const res = await app.request(url, { method, headers: token ? { authorization: `Bearer ${token}` } : {}, body: body && JSON.stringify(body) }, { ip });
    const text = await res.text();
    return { status: res.status, headers: res.headers, json: text.startsWith('{') ? JSON.parse(text) : null, text };
  };
  const person = async (displayName: string) => (await send('POST', '/accounts', undefined, { displayName }, randomUUID())).json as { token: string; userId: string };
  const ann = await person('Annie'), bo = await person('Bo');
  const posted = (await send('POST', '/chat', ann.token, { text: 'hello <img src=x onerror=alert(1)>' })).json;
  await send('POST', `/chat/${posted.id}/report`, bo.token, { reason: 'Spam' });
  await send('POST', `/blocks/${ann.userId}`, bo.token);

  const page = await send('GET', '/admin');
  assert.equal(page.status, 200);
  assert.match(page.headers.get('content-security-policy')!, /script-src 'sha256-/);
  for (const bad of [undefined, ann.token, '9999999999999.abc']) {
    assert.equal((await send('GET', '/admin/api/overview', bad)).status, 401);
    assert.equal((await send('POST', '/admin/act', bad, { action: 'erase', id: ann.userId })).status, 401);
  }
  assert.equal((await send('POST', '/admin/login', undefined, { password: 'wrong' })).status, 401);
  const { token } = (await send('POST', '/admin/login', undefined, { password: PASSWORD })).json;
  for (let i = 0; i < 4; i++) await send('POST', '/admin/login', undefined, { password: 'wrong' });
  assert.equal((await send('POST', '/admin/login', undefined, { password: PASSWORD })).status, 429);

  for (const view of ['overview', 'people', 'reports', 'chat', 'feedback', 'blocks', 'activity', 'log', `person?q=${ann.userId}`]) {
    const got = await send('GET', `/admin/api/${view}`, token);
    assert.equal(got.status, 200, view);
    assert.equal(/tokenHash|pushToken/.test(got.text), false, view);
  }
  assert.equal((await send('GET', '/admin/api/people?q=.*', token)).json.sections[0].rows.length, 0);
  const act = (action: string, id: string, text?: string) => send('POST', '/admin/act', token, { action, id, ...(text && { text }) });
  assert.equal((await act('reply', ann.userId, 'Thanks')).status, 200);
  assert.equal((await act('remove', ann.userId)).status, 200);
  assert.equal((await send('POST', '/chat', ann.token, { text: 'still here' })).status, 403);
  assert.equal((await act('restore', ann.userId)).status, 200);
  assert.equal((await act('deleteMessage', posted.id)).status, 200);
  assert.equal((await act('erase', ann.userId)).status, 200);
  assert.equal(await db.collection('users').countDocuments({}), 1);
  assert.equal(await db.collection('audit').countDocuments({}), 5);
});
