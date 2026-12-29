import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildDays, changed, fingerprint, trackedPackages } from '../src/syncDays.ts';

const TT = 'com.zhiliaoapp.musically', TT2 = 'com.ss.android.ugc.trill', IG = 'com.instagram.android', OTHER = 'com.whatsapp';
const log = { '2026-12-29': { apps: { [TT]: 90, [IG]: 20 }, limit: 60, limits: { [TT]: 30 }, off: false } };
const s = (app: string, at: number, secs: number) => ({ app, at, secs });

test('only tracked apps are sent, TikTok under both package names', () => {
  const tracked = trackedPackages([{ pkg: TT }, { pkg: IG }]);
  assert.ok(tracked.has(TT2)); assert.ok(!tracked.has(OTHER));
  const [day] = buildDays(log, ['2026-12-29'], [[s(TT, 1, 60), s(TT2, 2, 30), s(OTHER, 3, 99), s(IG, 4, 0)]], tracked);
  assert.deepEqual(day.sessions.map((x) => x.app), [TT, TT2]);
  assert.equal(day.apps[TT], 90);
});

test('a day with no record is skipped; impossible numbers are held to a day', () => {
  assert.equal(buildDays(log, ['2026-12-28'], [[]], new Set()).length, 0);
  const [d] = buildDays({ '2026-12-29': { apps: { a: 99999 }, limit: -5, limits: {}, off: false } }, ['2026-12-29'], [[]], new Set());
  assert.equal(d.apps.a, 1440); assert.equal(d.limit, 0);
});

test('a day is sent again only when it changed', () => {
  const [day] = buildDays(log, ['2026-12-29'], [[s(TT, 1, 60)]], trackedPackages([{ pkg: TT }]));
  assert.equal(changed([day], {}).length, 1);
  assert.equal(changed([day], { [day.date]: fingerprint(day) }).length, 0);
  assert.equal(changed([{ ...day, apps: { [TT]: 91 } }], { [day.date]: fingerprint(day) }).length, 1);
});
