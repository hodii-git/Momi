// Plan and rules: BUILD_PLAN.md at the repository root (P1-37, P1-38). Every number that comes from sessions, for the days and app on screen.
import { EmptyState } from './EmptyState';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from './Text';
import { insights, type Session } from '../insights';
import { StatTiles, type Stat } from './StatTiles';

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
    <EmptyState title={title} text={note || 'No sessions in these days yet.'} mood="owl" />
  );
  const one = i.activeDays === 1;
  const rows: Stat[] = [
    ['phone-portrait-outline', 'Times opened', String(i.opens)],
    ['hourglass-outline', 'Longest session', secs(i.longest)],
    ['flash-outline', 'Shortest session', secs(i.shortest)],
    ['timer-outline', 'Average session', secs(i.average)],
    ['swap-horizontal-outline', 'Middle session', secs(i.median)],
    ['sunny-outline', one ? 'First opened' : 'Usually first opened', one ? clock(i.firstOpen!) : minutesClock(i.typicalFirstOpen!)],
    ['moon-outline', one ? 'Last opened' : 'Last opened (latest)', clock(i.lastOpen!)],
    ['flame-outline', 'Busiest hour', hour(i.busiestHour!)],
    ['cafe-outline', 'Longest break', i.longestBreak ? gap(i.longestBreak) : 'None'],
  ];
  const peak = Math.max(...i.perHour, 1);
  return (
    <View style={s.card}>
      <Text style={s.head}>{title}</Text>
      <StatTiles items={rows} />
      <View style={s.panel}>
        <Text style={s.name}>Minutes in each hour of the day</Text>
        <View style={s.chart} accessibilityLabel="Minutes in each hour of the day">
          {i.perHour.map((m, h) => <View key={h} style={s.slot}><View style={[s.bar, { height: Math.max(4, (m / peak) * 80), opacity: m ? 1 : 0.2 }, m === peak && { backgroundColor: '#FF6F91' }]} /></View>)}
        </View>
        <View style={s.axis}>{['12am', '6am', '12pm', '6pm'].map((l) => <Text key={l} style={s.tick}>{l}</Text>)}</View>
      </View>
      {!!note && <Text style={s.note}>{note}</Text>}
    </View>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: '#FFFFFF', borderRadius: 24, padding: 18, gap: 14, shadowColor: '#14213D', shadowOpacity: 0.06, shadowRadius: 12, elevation: 2 },
  head: { fontSize: 20, fontWeight: '800', color: INK },
  panel: { backgroundColor: '#F4FBFC', borderRadius: 20, padding: 14, gap: 10 },
  name: { fontSize: 14, fontWeight: '800', color: SOFT },
  chart: { flexDirection: 'row', alignItems: 'flex-end', height: 82 },
  slot: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', paddingHorizontal: 1.5 },
  bar: { width: '100%', borderRadius: 999, backgroundColor: '#02C7D1' },
  axis: { flexDirection: 'row' },
  tick: { flex: 1, fontSize: 11, fontWeight: '700', color: SOFT },
  note: { fontSize: 12.5, fontWeight: '600', color: '#7A86A8' },
});
