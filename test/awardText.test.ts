import assert from 'node:assert/strict';
import { test } from 'node:test';
import { metricOf, periodText } from '../src/awardText.ts';

test('the metric comes from the board title or the challenge kind', () => {
  assert.equal(metricOf({ source: 'board', title: 'World: Longest streak', period: 'week:2026-12-21' }), 'streak');
  assert.equal(metricOf({ source: 'board', title: 'Kenya: Most improved', period: 'year:2025' }), 'mostImproved');
  assert.equal(metricOf({ source: 'board', title: 'World: Least time', period: 'day:2026-12-27' }), 'leastTime');
  assert.equal(metricOf({ source: 'challenge', title: '7-Day Focus', period: 'weekly:2026-12-21' }), 'streak');
  assert.equal(metricOf({ source: 'challenge', title: 'Year of less', period: 'annual:2026-01-01' }), 'mostImproved');
  assert.equal(metricOf({ source: 'challenge', title: 'Daily focus', period: 'daily:2026-12-27' }), 'leastTime');
});

test('periods read as dates', () => {
  assert.equal(periodText('day:2026-12-27'), 'Dec 27, 2026');
  assert.equal(periodText('daily:2026-12-27'), 'Dec 27, 2026');
  assert.equal(periodText('week:2026-12-21'), 'Week of Dec 21, 2026');
  assert.equal(periodText('weekly:2026-12-21'), 'Week of Dec 21, 2026');
  assert.equal(periodText('year:2025'), 'The year 2025');
  assert.equal(periodText('annual:2026-01-01'), 'The year 2026');
});
