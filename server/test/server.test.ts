import assert from 'node:assert/strict';
import { test } from 'node:test';
import { z } from 'zod';
import { buildApp } from '../src/app.ts';
import { readEnv } from '../src/env.ts';
import { parse, readBody } from '../src/http.ts';

const noDb = () => Promise.reject(new Error('secret detail'));

test('a missing setting is named', () => {
  assert.throws(() => readEnv({}), /MONGODB_URI/);
  assert.deepEqual(readEnv({ MONGODB_URI: 'mongodb://x' }), { mongoUri: 'mongodb://x', mongoDb: 'momi' });
});

test('health says when there is no database', async () => {
  const res = await buildApp(noDb).request('/health');
  assert.equal(res.status, 503);
  assert.deepEqual(await res.json(), { ok: false, database: 'down' });
});

test('every error has the same shape', async () => {
  const app = buildApp(noDb);
  app.post('/echo', async (c) => c.json(parse(z.object({ name: z.string().min(2) }), await readBody(c))));
  const bad = await app.request('/echo', { method: 'POST', body: JSON.stringify({ name: 'a' }) });
  assert.equal(bad.status, 400);
  assert.match((await bad.json()).error.message, /^name:/);
  assert.equal((await app.request('/echo', { method: 'POST', body: '{' })).status, 400);
  const boom = await app.request('/me');
  assert.equal(boom.status, 500);
  assert.ok(!(await boom.text()).includes('secret'));
  assert.equal((await (await app.request('/nowhere')).json()).error.code, 'not_found');
});
