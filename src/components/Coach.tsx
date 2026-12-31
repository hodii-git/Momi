// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
import React, { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { StyleSheet } from 'react-native';
import { won } from '../history';
import { Text } from './Text';
import { useMomi } from '../context/MomiContext';
import { useUsage, minutesOf } from '../usage';
import { keyAgo, stats } from '../history';
import { coach, appLine, homeStats } from '../messages';
import { Press } from './Motion';

let visit = Math.floor(Math.random() * 10000);
const listeners = new Set<() => void>();
/** Called on every new visit and refresh, so no page says the same thing twice running. */
export const nextVisit = () => { visit++; listeners.forEach((l) => l()); };
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

/** Momi's comment on the numbers, typed out letter by letter. */
export function CoachText({ about = 'today', style, pkg }: { about?: 'today' | 'week'; style?: any; pkg?: string }) {
  const { state } = useMomi();
  const days = useUsage();
  const seed = useSyncExternalStore(subscribe, () => visit);
  useEffect(() => { nextVisit(); }, []);

  const total = (apps: Record<string, number>) => Object.values(apps).reduce((a, b) => a + b, 0);
  const rows = state.apps.map((a) => ({ label: a.label, m: minutesOf(days[0], a.pkg) })).sort((a, b) => b.m - a.m);
  const past = [1, 2, 3, 4, 5, 6, 7].map((i) => state.log[keyAgo(i)]).filter(Boolean).map((d) => total(d!.apps));
  const yesterday = state.log[keyAgo(1)];
  const ready = days.length > 0;
  // A new line also when the minutes have moved on
  const step = Math.floor((pkg ? minutesOf(days[0], pkg) : rows.reduce((n, r) => n + r.m, 0)) / 15);
  const one = state.apps.find((a) => a.pkg === pkg);
  const average = (app: string) => {
    const seen = [1, 2, 3, 4, 5, 6, 7].map((i) => state.log[keyAgo(i)]?.apps[app]).filter((m): m is number => m !== undefined);
    return seen.length > 1 ? Math.round(seen.reduce((x, y) => x + y, 0) / seen.length) : undefined;
  };
  const text = useMemo(() => !ready ? '' : one ? appLine({
    name: String(state.answers.name || '').trim(), app: one.label, used: minutesOf(days[0], one.pkg),
    limit: state.appLimits[one.pkg] ?? state.dailyLimitMinutes, yesterday: yesterday?.apps[one.pkg], average: average(one.pkg), hour: new Date().getHours(),
  }, seed) : coach({
    name: String(state.answers.name || '').trim(), used: rows.reduce((n, r) => n + r.m, 0), limit: state.dailyLimitMinutes,
    yesterday: yesterday && total(yesterday.apps), lastWeek: past.length > 1 ? Math.round(past.reduce((a, b) => a + b, 0) / past.length) : undefined,
    top: rows[0]?.m ? rows[0].label : undefined, streak: stats(state.log, null).streak, hour: new Date().getHours(),
  }, seed, about), [ready, seed, step]);

  const [shown, setShown] = useState(0);
  useEffect(() => {
    setShown(0);
    const t = setInterval(() => setShown((n) => { if (n >= text.length) clearInterval(t); return n + 1; }), 22);
    return () => clearInterval(t);
  }, [text]);

  return <Text style={[style, { flexShrink: 1, textAlign: 'center', lineHeight: 21 }]}>{text.slice(0, shown)}<Text style={{ color: 'transparent' }}>{text.slice(shown)}</Text></Text>;
}

/** The top of the home screen: a greeting types in, then Momi's line and facts from the person's own days take turns. */
export function LiveGreeting({ hello, nudge }: { hello: string; nudge: number }) {
  const { state } = useMomi();
  const days = useUsage();
  const seed = useSyncExternalStore(subscribe, () => visit);
  useEffect(() => { nextVisit(); }, []);

  const total = (apps: Record<string, number>) => Object.values(apps).reduce((a, b) => a + b, 0);
  const rows = state.apps.map((a) => ({ label: a.label, m: minutesOf(days[0], a.pkg) })).sort((a, b) => b.m - a.m);
  const used = rows.reduce((n, r) => n + r.m, 0);
  const past = [1, 2, 3, 4, 5, 6, 7].map((i) => state.log[keyAgo(i)]).filter(Boolean).map((d) => total(d!.apps));
  const yesterday = state.log[keyAgo(1)];
  const usual = Number(state.answers.hours || 4) * 60;
  const numbers = {
    name: String(state.answers.name || '').trim(), used, limit: state.dailyLimitMinutes,
    yesterday: yesterday && total(yesterday.apps), lastWeek: past.length > 1 ? Math.round(past.reduce((a, b) => a + b, 0) / past.length) : undefined,
    top: rows[0]?.m ? rows[0].label : undefined, streak: stats(state.log, null).streak, hour: new Date().getHours(),
  };
  const lines = !days.length ? [] : [coach(numbers, seed), ...homeStats({
    ...numbers, saved: past.reduce((n, m) => n + Math.max(0, usual - m), 0), days: past.length,
    under: [1, 2, 3, 4, 5, 6, 7].filter((ago) => won(state.log[keyAgo(ago)], null)).length,
  })];

  // 0 is the greeting; after that the lines go round, and a tap on Momi skips ahead
  const [turn, setTurn] = useState(0);
  const text = turn === 0 || !lines.length ? hello : lines[(turn - 1) % lines.length];
  useEffect(() => { if (nudge) setTurn((t) => t + 1); }, [nudge]);
  const [shown, setShown] = useState(0);
  useEffect(() => {
    setShown(0);
    const typing = setInterval(() => setShown((n) => { if (n >= text.length) clearInterval(typing); return n + 1; }), 28);
    const next = setTimeout(() => setTurn((t) => t + 1), text.length * 28 + (turn === 0 ? 2600 : 6000));
    return () => { clearInterval(typing); clearTimeout(next); };
  }, [turn, !lines.length]);

  return (
    <Press onPress={() => setTurn((t) => t + 1)} style={live.box}>
      <Text style={[live.text, turn > 0 && live.small]}>{text.slice(0, shown)}<Text style={{ color: 'transparent' }}>{text.slice(shown)}</Text></Text>
    </Press>
  );
}

// A fixed height, so the page below never jumps as the words change
const live = StyleSheet.create({
  box: { height: 48, justifyContent: 'center' },
  text: { fontSize: 24, lineHeight: 31, fontWeight: '900', letterSpacing: -0.3, color: '#0C1A4B', textAlign: 'center' },
  small: { fontSize: 17, lineHeight: 22, letterSpacing: 0 },
});
