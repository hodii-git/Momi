import assert from 'node:assert/strict';
import { test } from 'node:test';
import { byDay, insights, perApp, type Session } from '../src/insights.ts';

const at = (h: number, m = 0, day = 28) => new Date(2026, 11, day, h, m).getTime();
const TT = 'com.zhiliaoapp.musically', TT2 = 'com.ss.android.ugc.trill', IG = 'com.instagram.android';

test('nothing at all', () => {
  const i = insights([]);
  assert.equal(i.opens, 0); assert.equal(i.longest, 0); assert.equal(i.shortest, 0);
  assert.equal(i.busiestHour, null); assert.equal(i.firstOpen, null); assert.equal(i.typicalFirstOpen, null);
  assert.equal(i.perHour.length, 24);
});

test('one session', () => {
  const i = insights([{ app: IG, at: at(9, 30), secs: 600 }]);
  assert.deepEqual([i.opens, i.longest, i.shortest, i.average, i.median, i.longestBreak], [1, 600, 600, 600, 600, 0]);
  assert.equal(i.busiestHour, 9); assert.equal(i.typicalFirstOpen, 570); assert.equal(i.activeDays, 1);
});

test('longest, shortest, median, breaks and busiest hour', () => {
  const s: Session[] = [
    { app: TT, at: at(8), secs: 60 }, { app: TT, at: at(12), secs: 1800 }, { app: IG, at: at(12, 40), secs: 300 },
    { app: TT, at: at(20), secs: 120 },
  ];
  const i = insights(s);
  assert.equal(i.opens, 4); assert.equal(i.longest, 1800); assert.equal(i.shortest, 60);
  assert.equal(i.median, 210); assert.equal(i.secs, 2280);
  assert.equal(i.busiestHour, 12); assert.equal(i.perHour[12], 30 + 5);
  assert.equal(i.longestBreak, 20 * 60 - (12 * 60 + 45)); // 12:45 to 20:00
  assert.equal(i.firstOpen, at(8)); assert.equal(i.lastOpen, at(20));
  assert.equal(insights(s, IG).opens, 1);
});

test("TikTok's two package names are one app", () => {
  const s: Session[] = [{ app: TT, at: at(8), secs: 100 }, { app: TT2, at: at(9), secs: 200 }, { app: IG, at: at(10), secs: 50 }];
  assert.equal(insights(s, TT).opens, 2);
  assert.equal(insights(s, TT2).secs, 300);
  assert.deepEqual(perApp(s).map((a) => a.app), ['tiktok', 'instagram']);
  assert.ok(Math.abs(perApp(s)[0].share - 300 / 350) < 1e-9);
});

test('a session across an hour and across midnight', () => {
  const i = insights([{ app: TT, at: at(10, 50), secs: 1200 }, { app: TT, at: at(23, 50), secs: 1200 }]);
  assert.equal(i.perHour[10], 10); assert.equal(i.perHour[11], 10);
  assert.equal(i.perHour[23], 10); assert.equal(i.perHour[0], 10);
  assert.equal(i.opens, 2);
});

test('days and the first open across several days', () => {
  const s: Session[] = [{ app: TT, at: at(8, 0, 27), secs: 60 }, { app: TT, at: at(10, 0, 28), secs: 60 }, { app: TT, at: at(22, 0, 28), secs: 60 }];
  const i = insights(s);
  assert.equal(i.activeDays, 2); assert.equal(i.typicalFirstOpen, 540);
  assert.equal(i.longestBreak, 12 * 60 - 1);
  assert.deepEqual(Object.keys(byDay(s)), ['2026-12-27', '2026-12-28']);
});
