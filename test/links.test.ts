import assert from 'node:assert/strict';
import { test } from 'node:test';
import { targetOf } from '../src/links.ts';

test('links open a screen, with or without a page', () => {
  assert.deepEqual(targetOf('momi://go/9'), { go: 9 });
  assert.deepEqual(targetOf('momi://go/16?page=referee'), { go: 16, page: 'referee' });
  assert.deepEqual(targetOf('momi://go/16?page=a%20b&x=1'), { go: 16, page: 'a b' });
});

test('a link to a watched person opens the referee home on that person', () => {
  assert.deepEqual(targetOf('momi://watch/u123?name=Sam%20K'), { go: 21, watch: { userId: 'u123', name: 'Sam K' } });
  assert.deepEqual(targetOf('momi://watch/u123'), { go: 21, watch: { userId: 'u123', name: '' } });
});

test('notification data is read the same way', () => {
  assert.deepEqual(targetOf({ go: 9 }), { go: 9 });
  assert.deepEqual(targetOf({ go: 16, page: 'plan' }), { go: 16, page: 'plan' });
  assert.deepEqual(targetOf({ url: 'momi://go/17' }), { go: 17 });
  assert.deepEqual(targetOf({ watch: { userId: 'u9', name: 'Ana' } }), { go: 21, watch: { userId: 'u9', name: 'Ana' } });
});

test('nothing odd ever moves the app', () => {
  for (const x of [null, undefined, '', 'https://example.com', 'momi://go/0', 'momi://go/99', 'momi://go/abc', 'momi://nope/1', {}, { go: '9' }, { go: 9.5 }, { watch: { userId: '' } }, 5, true]) {
    assert.equal(targetOf(x), null, JSON.stringify(x));
  }
});
