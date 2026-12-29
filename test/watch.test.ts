import assert from 'node:assert/strict';
import { test } from 'node:test';
import { openPerson, silentSince } from '../src/watch.ts';
import { targetOf } from '../src/links.ts';

test('silent means nothing for 3 days or more', () => {
  assert.equal(silentSince(['2026-12-28'], '2026-12-30'), null);
  assert.equal(silentSince(['2026-12-27'], '2026-12-30'), '2026-12-27');
  assert.equal(silentSince(['2026-12-20', '2026-12-29'], '2026-12-30'), null);
  assert.equal(silentSince(['2026-12-30', '2027-01-01'], '2027-01-04'), '2027-01-01');
  assert.equal(silentSince([], '2026-12-30'), null);
});

test('tapping an alert opens that person, whatever their name holds', () => {
  for (const name of ['Sam', 'Ana & Bo?', 'Zoë #1', '']) {
    assert.deepEqual(targetOf(openPerson('abc123', name)), { go: 21, watch: { userId: 'abc123', name } });
  }
});
