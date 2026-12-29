import assert from 'node:assert/strict';
import { test } from 'node:test';
import { alertText, alertToSend, clock, judge, summaryDue, summaryText } from '../src/alerts.ts';

const day = (apps: Record<string, number>, limit = 120, off = false) => ({ apps, limit, off });

test('a normal day says nothing, past the limit is "over", far past is "bad"', () => {
  assert.equal(judge(day({ a: 30, b: 40 })).level, null);
  assert.equal(judge(day({ a: 70, b: 55 })).level, 'over');
  assert.equal(judge(day({ a: 100, b: 150 })).level, 'bad'); // twice the limit
});

test('really wasting time: one app for hours, or six hours in a day, is "bad" whatever the limit', () => {
  assert.equal(judge(day({ tiktok: 185 }, 600)).level, 'bad');
  assert.equal(judge(day({ a: 100, b: 100, c: 100, d: 70 }, 900)).level, 'bad');
  assert.equal(judge(day({ a: 100, b: 100 }, 900)).level, null);
});

test('a day off or a day with no limit is never over', () => {
  assert.equal(judge(day({ a: 90 }, 60, true)).level, null);
  assert.equal(judge(day({ a: 90 }, 0)).level, null);
  assert.equal(judge(day({ a: 190 }, 0, true)).level, null); // even long hours on a day off stay quiet
});

test('once a day per kind, and "bad" can follow "over" but not the other way round', () => {
  assert.equal(alertToSend('over', []), 'over');
  assert.equal(alertToSend('over', ['over']), null);
  assert.equal(alertToSend('bad', ['over']), 'bad');
  assert.equal(alertToSend('over', ['bad']), null);
  assert.equal(alertToSend('bad', ['over', 'bad']), null);
  assert.equal(alertToSend(null, []), null);
});

test('the words name the person, the time and the worst app', () => {
  const v = judge(day({ 'com.zhiliaoapp.musically': 200, x: 40 }, 120));
  const t = alertText('Sam', v, (a) => (a.includes('musically') ? 'TikTok' : 'an app'));
  assert.equal(t.title, 'Sam is way over today');
  assert.equal(t.body, '4h of 2h so far. Most of it: TikTok, 3h 20m.');
  assert.equal(alertText('', judge(day({ a: 130 }))).title, 'Your person went over the limit');
  assert.equal(clock(59.6), '1h');
});

test('the evening summary is due once, in the referee\'s own time, never at night', () => {
  const at = (iso: string) => new Date(iso);
  // 20:00 in Nairobi (UTC+3) is 17:00 UTC
  assert.equal(summaryDue(at('2026-12-30T17:10:00Z'), 'Africa/Nairobi', [20], []), '2026-12-30@20');
  assert.equal(summaryDue(at('2026-12-30T17:10:00Z'), 'Africa/Nairobi', [20], ['2026-12-30@20']), null);
  assert.equal(summaryDue(at('2026-12-30T16:50:00Z'), 'Africa/Nairobi', [20], []), null); // 19:50, too early
  assert.equal(summaryDue(at('2026-12-30T21:30:00Z'), 'Africa/Nairobi', [20], []), null); // 00:30, too late
  assert.equal(summaryDue(at('2026-12-30T17:10:00Z'), 'Not/AZone', [20], []), null); // falls back to UTC: 17:10 is before 20
});

test('two summaries a day (morning and evening) are separate', () => {
  const now = new Date('2026-12-30T08:20:00Z');
  assert.equal(summaryDue(now, 'UTC', [8, 20], []), '2026-12-30@8');
  assert.equal(summaryDue(now, 'UTC', [8, 20], ['2026-12-30@8']), null);
  assert.equal(summaryDue(new Date('2026-12-30T20:05:00Z'), 'UTC', [8, 20], ['2026-12-30@8']), '2026-12-30@20');
});

test('the summary is kind on a good day', () => {
  assert.equal(summaryText('Sam', judge(day({ a: 50 }))).title, 'Sam: a good day');
  assert.equal(summaryText('Sam', judge(day({ a: 50 }))).body, '50m of 2h, under the limit.');
  assert.equal(summaryText('Sam', judge(day({ a: 400 }))).title, 'Sam: a rough day');
});
