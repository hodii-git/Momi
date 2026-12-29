import assert from 'node:assert/strict';
import { test } from 'node:test';
import { between, bucketOf, buckets, daysIn, rangeFor, step } from '../src/ranges.ts';

const d = (y: number, m: number, day: number) => new Date(y, m - 1, day);

test('a week runs Monday to Sunday, over a month and year end', () => {
  assert.deepEqual(rangeFor('week', d(2026, 12, 30)), { from: '2026-12-28', to: '2027-01-03', mode: 'week' });
  assert.deepEqual(rangeFor('week', d(2026, 12, 28)), { from: '2026-12-28', to: '2027-01-03', mode: 'week' });
  assert.equal(rangeFor('week', d(2027, 1, 3)).from, '2026-12-28'); // a Sunday belongs to the week before it
});

test('day, month (leap February) and year', () => {
  assert.deepEqual(rangeFor('day', d(2026, 12, 29)), { from: '2026-12-29', to: '2026-12-29', mode: 'day' });
  assert.deepEqual(rangeFor('month', d(2028, 2, 10)), { from: '2028-02-01', to: '2028-02-29', mode: 'month' });
  assert.deepEqual(rangeFor('year', d(2026, 6, 1)), { from: '2026-01-01', to: '2026-12-31', mode: 'year' });
});

test('custom ranges take two taps in either order', () => {
  assert.deepEqual(between('2026-12-10', '2026-12-03'), { from: '2026-12-03', to: '2026-12-10', mode: 'custom' });
  assert.equal(daysIn(between('2026-12-30', '2027-01-02')).join(), '2026-12-30,2026-12-31,2027-01-01,2027-01-02');
});

test('arrows move by the same kind of range', () => {
  assert.equal(step(rangeFor('week', d(2026, 12, 29)), -1).from, '2026-12-21');
  assert.equal(step(rangeFor('month', d(2026, 1, 15)), -1).from, '2025-12-01');
  assert.equal(step(rangeFor('year', d(2026, 5, 5)), 1).from, '2027-01-01');
  assert.deepEqual(step(between('2026-12-01', '2026-12-10'), 1), { from: '2026-12-11', to: '2026-12-20', mode: 'custom' });
});

test('bars: days for a week and a month, weeks for a quarter, months for a year', () => {
  assert.equal(buckets(rangeFor('week', d(2026, 12, 29))).length, 7);
  assert.equal(bucketOf(rangeFor('month', d(2026, 12, 1))), 'day');
  assert.equal(bucketOf(between('2026-10-01', '2026-12-31')), 'week');
  const year = buckets(rangeFor('year', d(2026, 1, 1)));
  assert.equal(year.length, 12);
  assert.equal(year.reduce((n, b) => n + b.days.length, 0), 365);
});
