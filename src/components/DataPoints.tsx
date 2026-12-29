// Plan and rules: BUILD_PLAN.md at the repository root (P1-37, P1-38). Every number that comes from sessions, for the days and app on screen.
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from './Text';
import { insights, type Session } from '../insights';

const INK = '#0C1A4B', SOFT = '#35436C';
const secs = (n: number) => (n < 60 ? `${n}s` : n < 3600 ? `${Math.floor(n / 60)}m${n % 60 ? ` ${n % 60}s` : ''}` : `${Math.floor(n / 3600)}h ${Math.round((n % 3600) / 60)}m`);
const clock = (ms: number) => new Date(ms).toLocaleTimeString('en', { hour: 'numeric', minute: '2-digit' });
const minutesClock = (m: number) => clock(new Date().setHours(Math.floor(m / 60), m % 60, 0, 0));
const hour = (h: number) => clock(new Date().setHours(h, 0, 0, 0)).replace(':00', '');
const gap = (m: number) => (m < 60 ? `${m}m` : `${Math.floor(m / 60)}h ${m % 60}m`);

/** `note` explains a gap: sessions are only on the phone for the last 7 days until the server sends older ones back. */
export function DataPoints({ sessions, app, title, note }: { sessions: Session[]; app?: string | null; title: string; note?: string }) {
  const i = insights(sessions, app);
  if (!i.opens) return (
    <View style={s.card}><Text style={s.head}>{title}</Text><Text style={s.note}>{note || 'No sessions in these days yet.'}</Text></View>
  );
  const one = i.activeDays === 1;
  const rows: [string, string][] = [
    ['Times opened', String(i.opens)],
    ['Longest session', secs(i.longest)],
    ['Shortest session', secs(i.shortest)],
    ['Average session', secs(i.average)],
    ['Middle session', secs(i.median)],
    [one ? 'First opened' : 'Usually first opened', one ? clock(i.firstOpen!) : minutesClock(i.typicalFirstOpen!)],
    [one ? 'Last opened' : 'Last opened (latest)', clock(i.lastOpen!)],
    ['Busiest hour', hour(i.busiestHour!)],
    ['Longest break', i.longestBreak ? gap(i.longestBreak) : 'None'],
  ];
  const peak = Math.max(...i.perHour, 1);
  return (
    <View style={s.card}>
      <Text style={s.head}>{title}</Text>
      {rows.map(([k, v]) => <View key={k} style={s.row}><Text style={s.name}>{k}</Text><Text style={s.value}>{v}</Text></View>)}
      <Text style={[s.name, { marginTop: 8 }]}>Minutes in each hour of the day</Text>
      <View style={s.chart} accessibilityLabel="Minutes in each hour of the day">
        {i.perHour.map((m, h) => <View key={h} style={s.slot}><View style={[s.bar, { height: Math.max(2, (m / peak) * 70), opacity: m ? 1 : 0.25 }]} /></View>)}
      </View>
      <View style={s.axis}>{['12am', '6am', '12pm', '6pm'].map((l) => <Text key={l} style={s.tick}>{l}</Text>)}</View>
      {!!note && <Text style={s.note}>{note}</Text>}
    </View>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: '#FFFFFF', borderRadius: 24, padding: 18, gap: 10, shadowColor: '#14213D', shadowOpacity: 0.06, shadowRadius: 12, elevation: 2 },
  head: { fontSize: 20, fontWeight: '800', color: INK },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 28 },
  name: { fontSize: 15, fontWeight: '700', color: SOFT, flexShrink: 1 },
  value: { fontSize: 16, fontWeight: '800', color: INK },
  chart: { flexDirection: 'row', alignItems: 'flex-end', height: 74 },
  slot: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', paddingHorizontal: 1 },
  bar: { width: '100%', borderTopLeftRadius: 3, borderTopRightRadius: 3, backgroundColor: '#02D3DB' },
  axis: { flexDirection: 'row', justifyContent: 'space-between' },
  tick: { fontSize: 12, fontWeight: '600', color: SOFT },
  note: { fontSize: 13.5, fontWeight: '600', color: SOFT },
});
