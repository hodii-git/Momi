import assert from 'node:assert/strict';
import { test } from 'node:test';
import { keyBefore, subjectFrom } from '../src/subject.ts';

const TT = 'com.zhiliaoapp.musically', TT2 = 'com.ss.android.ugc.trill';
const day = (date: string, apps: Record<string, number>, limit = 120) => ({ date, apps, limit, limits: {}, off: false });

test('seven days, the chosen one first, missing days are zero', () => {
  const r = { name: 'Alex', avatar: 'fox', days: [day('2026-12-29', { [TT]: 100, [TT2]: 20, 'com.instagram.android': 30 }), day('2026-12-27', { [TT]: 50 })] };
  const s = subjectFrom(r, 0, '2026-12-29');
  assert.deepEqual(s.apps.map((a) => a.label), ['Instagram', 'TikTok']);
  const tiktok = s.apps.find((a) => a.label === 'TikTok')!;
  assert.deepEqual(tiktok.days, [120, 0, 50, 0, 0, 0, 0]);
  assert.equal(tiktok.pkg, TT);
  assert.equal(s.limit, 120);
});

test('an earlier week and the days before today', () => {
  assert.equal(keyBefore('2027-01-02', 3), '2026-12-30');
  const s = subjectFrom({ name: '', avatar: '', days: [day('2026-12-20', { 'com.whatsapp': 10 }, 90)] }, 7, '2026-12-29');
  assert.equal(s.apps[0].label, 'Whatsapp'); assert.equal(s.apps[0].days[2], 10); assert.equal(s.limit, 90);
});

test('no data at all', () => {
  const s = subjectFrom({ name: 'Sam', avatar: '', days: [] }, 0, '2026-12-29');
  assert.deepEqual(s.apps, []); assert.equal(s.limit, 0);
});
