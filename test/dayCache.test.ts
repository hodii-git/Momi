import assert from 'node:assert/strict';
import { test } from 'node:test';
import { back, chunks, kept, mergeSessions, wanted } from '../src/dayCache.ts';

const s = (app: string, at: number, secs: number) => ({ app, at, secs });

test('90 days are kept, the 91st is not', () => {
  assert.ok(kept(back('2026-12-30', 89), '2026-12-30'));
  assert.ok(!kept(back('2026-12-30', 90), '2026-12-30'));
});

test('a shorter later reading loses nothing', () => {
  const merged = mergeSessions([s('a', 1, 60), s('a', 2, 30)], [s('a', 2, 45), s('b', 3, 5)]);
  assert.deepEqual(merged, [s('a', 1, 60), s('a', 2, 45), s('b', 3, 5)]);
});

test('only unsaved days older than a week are asked for', () => {
  const keys = ['2026-12-01', '2026-12-02', '2026-12-23', '2026-12-24', '2026-12-30'];
  assert.deepEqual(wanted(keys, { '2026-12-02': [] }, '2026-12-30'), ['2026-12-01', '2026-12-23']);
});

test('long stretches are asked for a year at a time with no gap', () => {
  const list = chunks('2025-01-01', '2026-12-31');
  assert.equal(list[0][0], '2025-01-01');
  assert.equal(list[list.length - 1][1], '2026-12-31');
  list.forEach(([a, b], i) => { assert.ok(Date.parse(b) - Date.parse(a) <= 366 * 86400000); if (i) assert.equal(a, back(list[i - 1][1], -1)); });
  assert.deepEqual(chunks('2026-12-30', '2026-12-30'), [['2026-12-30', '2026-12-30']]);
});
