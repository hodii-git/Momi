import assert from 'node:assert/strict';
import { test } from 'node:test';
import { standingOrder, tally, type Progress } from '../src/progress.ts';

const p = (state: Progress['state'], used = 0): Progress => ({ state, used, max: 30 });

test('counts: going, done, out, and nobody is counted twice', () => {
  assert.deepEqual(tally([p('going'), p('waiting'), p('done'), p('failed'), p('failed'), p('nodata')]), { inside: 6, going: 2, done: 1, failed: 2, unknown: 1 });
  assert.deepEqual(tally([]), { inside: 0, going: 0, done: 0, failed: 0, unknown: 0 });
});

test('order: finished, then going, then out; least used first', () => {
  const rows = standingOrder([{ n: 'a', ...p('failed', 5) }, { n: 'b', ...p('going', 20) }, { n: 'c', ...p('done', 25) }, { n: 'd', ...p('going', 4) }]);
  assert.deepEqual(rows.map((r) => r.n), ['c', 'd', 'b', 'a']);
});
