import React, { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { View } from 'react-native';
import { Text } from './Text';
import { useMomi } from '../context/MomiContext';
import { useUsage, minutesOf } from '../usage';
import { keyAgo, stats } from '../history';
import { coach } from '../messages';

let visit = Math.floor(Math.random() * 10000);
const listeners = new Set<() => void>();
/** Called on every new visit and refresh, so no page says the same thing twice running. */
export const nextVisit = () => { visit++; listeners.forEach((l) => l()); };
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

/** MOMI's comment on the numbers, typed out letter by letter. */
export function Coach({ about = 'today', style }: { about?: 'today' | 'week'; style?: any }) {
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
  const step = Math.floor(rows.reduce((n, r) => n + r.m, 0) / 15);
  const text = useMemo(() => !ready ? '' : coach({
    name: String(state.answers.name || '').trim(), used: rows.reduce((n, r) => n + r.m, 0), limit: state.dailyLimitMinutes,
    yesterday: yesterday && total(yesterday.apps), lastWeek: past.length > 1 ? Math.round(past.reduce((a, b) => a + b, 0) / past.length) : undefined,
    top: rows[0]?.m ? rows[0].label : undefined, streak: stats(state.log, null).streak, goals: state.answers.goals, hour: new Date().getHours(),
  }, seed, about), [ready, seed, step]);

  const [shown, setShown] = useState(0);
  useEffect(() => {
    setShown(0);
    const t = setInterval(() => setShown((n) => { if (n >= text.length) clearInterval(t); return n + 1; }), 22);
    return () => clearInterval(t);
  }, [text]);

  if (!text) return null;
  return (
    <View style={[{ backgroundColor: '#FFFFFF', borderRadius: 22, borderWidth: 1.5, borderColor: '#BFEDEF', padding: 16, marginTop: 14 }, style]}>
      <Text style={{ fontSize: 15, fontWeight: '800', color: '#14213D', lineHeight: 22 }}>{text.slice(0, shown)}<Text style={{ color: 'transparent' }}>{text.slice(shown)}</Text></Text>
    </View>
  );
}
