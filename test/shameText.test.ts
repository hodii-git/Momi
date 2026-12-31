import assert from 'node:assert/strict';
import { test } from 'node:test';
import { headline, pace, quiet, theirs, visit } from '../src/shameText.ts';

const s = { date: '2026-12-30', minutes: 431, vsWeek: 18, vsWeeks: -5, daysAYear: 101, averageMinutes: 400 };

test('the headline says the time, the day and how it compares', () => {
  assert.equal(headline('Scroll King', false, s, '2026-12-30'), 'Hey, Scroll King scrolled for 7h 11m today. That’s 18% more than the past week, and 5% less than the weeks before.');
  assert.equal(headline('Nia', false, { ...s, vsWeek: null, vsWeeks: null }, '2026-12-31'), 'Hey, Nia scrolled for 7h 11m on Dec 30.');
});

test('his, her, their and the year at this pace', () => {
  assert.equal(theirs(false, 'Woman'), 'Her');
  assert.equal(pace(false, 'Man', s), 'At this rate he is set to spend 101 whole days of his year scrolling.');
  assert.equal(pace(false, 'Prefer not to say', { ...s, daysAYear: 0, averageMinutes: 2 }), 'At this rate they are set to spend 12 hours of their year scrolling.');
  assert.equal(visit(45), '45s');
  assert.equal(visit(900), '15m');
});

test('going quiet is only ever called stopped reporting', () => {
  assert.equal(quiet('Nia', '2026-12-27', false), 'Nia stopped reporting on Dec 27.');
  assert.equal(quiet('Nia', '2026-12-27', true), 'Nia stopped reporting on Dec 27. They had been cutting down. Hope they’re doing well.');
});
