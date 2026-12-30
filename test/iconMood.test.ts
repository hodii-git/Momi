import assert from 'node:assert/strict';
import { test } from 'node:test';
import { iconMood } from '../src/iconMood.ts';

test('icon: happy under 80%, surprised up to the limit, crying over it', () => {
  assert.deepEqual([0, 95, 96, 120, 121].map((used) => iconMood(used, 120)), ['good', 'good', 'close', 'close', 'over']);
  assert.equal(iconMood(50, 0), 'good');
});
