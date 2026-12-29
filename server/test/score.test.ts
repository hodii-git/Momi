import assert from 'node:assert/strict';
import { test } from 'node:test';
import { leastTime, mostImproved, streak, type Days } from '../src/score.ts';

const day = (mins: number, extra = {}) => ({ apps: { tiktok: mins }, limit: 60, ...extra });
const run = (first: number, count: number, mins: number): Days =>
  Object.fromEntries(Array.from({ length: count }, (_, i) => [new Date(Date.UTC(2026, 11, first + i)).toISOString().slice(0, 10), day(mins)]));

test('least time averages a complete period, across a new year too', () => {
  assert.equal(leastTime({ '2026-12-31': day(30), '2027-01-01': day(50) }, '2026-12-31', '2027-01-01'), 40);
});

test('a missing day leaves the person out instead of counting as zero', () => {
  const days = { '2026-12-01': day(30), '2026-12-03': day(30) };
  for (const score of [leastTime, mostImproved, streak]) assert.equal(score(days, '2026-12-01', '2026-12-03'), null);
  assert.equal(leastTime({}, '2026-12-02', '2026-12-01'), null);
});

test('most improved compares with the 14 days before', () => {
  const days = { ...run(1, 14, 100), ...run(15, 7, 40) };
  assert.equal(mostImproved(days, '2026-12-15', '2026-12-21'), 60);
  assert.equal(mostImproved({ ...run(9, 6, 100), ...run(15, 7, 40) }, '2026-12-15', '2026-12-21'), null); // 6 days is too few
  assert.equal(mostImproved({ ...run(8, 7, 100), ...run(15, 7, 40) }, '2026-12-15', '2026-12-21'), 60);
});

test('a streak counts back past the period until a lost or missing day', () => {
  const days = { ...run(1, 10, 30), '2026-12-03': day(90) };
  assert.equal(streak(days, '2026-12-08', '2026-12-10'), 7);
  assert.equal(streak({ ...days, '2026-12-10': day(30, { limits: { tiktok: 10 } }) }, '2026-12-08', '2026-12-10'), 0);
  assert.equal(streak({ ...days, '2026-12-10': day(500, { off: true }) }, '2026-12-08', '2026-12-10'), 7);
});
