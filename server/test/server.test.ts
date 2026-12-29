import assert from 'node:assert/strict';
import { test } from 'node:test';
import { z } from 'zod';
import { buildApp } from '../src/app.ts';
import { readEnv } from '../src/env.ts';
import { parse } from '../src/http.ts';

test('a missing setting is named', () => {
  assert.throws(() => readEnv({}), /MONGODB_URI/);
  assert.deepEqual(readEnv({ MONGODB_URI: 'mongodb://x' }), { port: 3000, mongoUri: 'mongodb://x', mongoDb: 'momi' });
  assert.throws(() => readEnv({ MONGODB_URI: 'mongodb://x', PORT: 'abc' }), /PORT/);
});

test('health says when there is no database', async () => {
  const res = await buildApp().inject('/health');
  assert.equal(res.statusCode, 503);
  assert.deepEqual(res.json(), { ok: false, database: 'down' });
});

test('every error has the same shape', async () => {
  const app = buildApp();
  app.post('/echo', async (request) => parse(z.object({ name: z.string().min(2) }), request.body));
  app.get('/boom', async () => { throw new Error('secret detail'); });
  const bad = await app.inject({ method: 'POST', url: '/echo', payload: { name: 'a' } });
  assert.equal(bad.statusCode, 400);
  assert.equal(bad.json().error.code, 'invalid_input');
  assert.match(bad.json().error.message, /^name:/);
  const broken = await app.inject({ method: 'POST', url: '/echo', payload: '{', headers: { 'content-type': 'application/json' } });
  assert.equal(broken.statusCode, 400);
  const boom = await app.inject('/boom');
  assert.equal(boom.statusCode, 500);
  assert.ok(!boom.body.includes('secret'));
  assert.equal((await app.inject('/nowhere')).json().error.code, 'not_found');
});
