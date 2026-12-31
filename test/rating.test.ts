import test from 'node:test';
import assert from 'node:assert/strict';
import { timeToAsk, GOOD_STREAK, GAP_DAYS, MAX_ASKS } from '../src/ratingRule';
import { keyAgo } from '../src/history';
import type { Log } from '../src/history';

const wonDay = { apps: { a: 10 }, limit: 60, limits: {}, off: false };
const lostDay = { apps: { a: 100 }, limit: 60, limits: {}, off: false };
const run = (n: number, breakAt = -1): Log => Object.fromEntries(Array.from({ length: n }, (_, i) => [keyAgo(i + 1), i === breakAt ? lostDay : wonDay]));
const none = { times: 0, last: 0 };

test('asks after a full streak', () => assert.equal(timeToAsk(run(GOOD_STREAK), none), true));
test('does not ask on a short streak', () => assert.equal(timeToAsk(run(GOOD_STREAK - 1), none), false));
test('a lost day yesterday resets the streak', () => assert.equal(timeToAsk(run(10, 0), none), false));
test('waits between asks and stops after the maximum', () => {
  const now = Date.now();
  assert.equal(timeToAsk(run(10), { times: 1, last: now - (GAP_DAYS - 1) * 86400000 }, now), false);
  assert.equal(timeToAsk(run(10), { times: 1, last: now - (GAP_DAYS + 1) * 86400000 }, now), true);
  assert.equal(timeToAsk(run(10), { times: MAX_ASKS, last: 0 }, now), false);
});
