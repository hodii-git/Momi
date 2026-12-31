import assert from 'node:assert/strict';
import { test } from 'node:test';
import { iconMood } from '../src/iconMood.ts';

test('icon: happy under 80%, surprised up to the limit, crying over it', () => {
  assert.deepEqual([0, 95, 96, 120, 121].map((used) => iconMood(used, 120)), ['good', 'good', 'close', 'close', 'over']);
  assert.equal(iconMood(50, 0), 'good');
});

test('icon: green only for a really good day, and only in the evening', () => {
  assert.equal(iconMood(40, 120, 19), 'great');
  assert.equal(iconMood(60, 120, 18), 'great');
  assert.equal(iconMood(61, 120, 20), 'good');
  assert.equal(iconMood(40, 120, 10), 'good');
  assert.equal(iconMood(110, 120, 22), 'close');
  assert.equal(iconMood(0, 0, 22), 'good');
});
