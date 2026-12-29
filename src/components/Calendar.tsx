// Plan and rules: BUILD_PLAN.md at the repository root (P1-35). MOMI's own date picker: four shortcuts, then tap one day, or two for everything between.
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from './Text';
import { Press } from './Motion';
import { Popup } from './Limits';
import { TealButton } from './Common';
import { between, dateOf, keyOf, rangeFor, type Range } from '../ranges';

const INK = '#0C1A4B', TEAL = '#05C3D1';

type Props = {
  value: Range;
  /** Days that have data get a dot */
  marked?: (key: string) => boolean;
  /** One day only, for the referee's page */
  single?: boolean;
  onPick: (r: Range) => void;
  onClose: () => void;
};

const short = (key: string) => dateOf(key).toLocaleDateString('en', { month: 'short', day: 'numeric' });

export function Calendar({ value, marked, single, onPick, onClose }: Props) {
  const now = new Date(); now.setHours(12, 0, 0, 0);
  const today = keyOf(now);
  const [from, setFrom] = useState(value.from > today ? today : value.from);
  const [to, setTo] = useState(value.to > today ? today : value.to);
  const [waiting, setWaiting] = useState(false); // one day tapped; the next tap stretches to it
  const [month, setMonth] = useState(() => { const d = dateOf(value.to > today ? today : value.to); return new Date(d.getFullYear(), d.getMonth(), 1, 12); });
  const move = (by: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + by, 1, 12));
  const atEnd = keyOf(month) >= keyOf(new Date(now.getFullYear(), now.getMonth(), 1, 12));
  const blank = (month.getDay() + 6) % 7;
  const length = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();

  const tap = (key: string) => {
    if (waiting && key !== from) {
      const r = between(from, key);
      setFrom(r.from); setTo(r.to); setWaiting(false);
    } else {
      setFrom(key); setTo(key); setWaiting(!single);
    }
  };
  const quick: [string, Range][] = single ? [['Today', rangeFor('day', now)]]
    : [['Today', rangeFor('day', now)], ['This week', rangeFor('week', now)], ['This month', rangeFor('month', now)], ['This year', rangeFor('year', now)]];
  const chosen = from === to ? short(from) : `${short(from)} – ${short(to)}`;

  return (
    <Popup title="Pick dates" body={single ? 'Tap a day to see the week ending on it.' : waiting ? 'Tap another day for everything between, or show this day.' : 'Tap a day. Tap a second one for a stretch.'} onClose={onClose}>
      <View style={s.quick}>
        {quick.map(([name, r]) => {
          const on = value.from === r.from && value.to === r.to;
          return (
            <Press key={name} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => onPick(r)} style={[s.chip, on && s.on]}>
              <Text style={[s.chipText, on && s.white]}>{name}</Text>
            </Press>
          );
        })}
      </View>
      <View style={s.row}>
        <Press accessibilityLabel="Earlier month" onPress={() => move(-1)} style={s.arrow}><Ionicons name="chevron-back" size={20} color={INK} /></Press>
        <Text style={s.title}>{month.toLocaleDateString('en', { month: 'long', year: 'numeric' })}</Text>
        <Press accessibilityLabel="Later month" disabled={atEnd} onPress={() => move(1)} style={[s.arrow, atEnd && { opacity: 0.3 }]}><Ionicons name="chevron-forward" size={20} color={INK} /></Press>
      </View>
      <View style={s.grid}>
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((l, i) => <View key={`h${i}`} style={s.cell}><Text style={s.head}>{l}</Text></View>)}
        {Array.from({ length: blank }, (_, i) => <View key={`b${i}`} style={s.cell} />)}
        {Array.from({ length }, (_, i) => {
          const key = keyOf(new Date(month.getFullYear(), month.getMonth(), i + 1, 12));
          const off = key > today;
          const end = key === from || key === to;
          const mid = key > from && key < to;
          return (
            <View key={key} style={[s.cell, mid && s.band]}>
              <Press accessibilityLabel={key} accessibilityState={{ selected: end || mid }} disabled={off} onPress={() => tap(key)} style={[s.date, end && s.on]}>
                <Text style={[s.dateText, off && { color: '#C3CDD8' }, end && s.white]}>{i + 1}</Text>
                {!off && marked?.(key) && <View style={[s.dot, end && { backgroundColor: '#FFFFFF' }]} />}
              </Press>
            </View>
          );
        })}
      </View>
      <TealButton label={`Show ${chosen}`} onPress={() => onPick(from === to ? rangeFor('day', dateOf(from)) : between(from, to))} />
    </Popup>
  );
}

const s = StyleSheet.create({
  quick: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignSelf: 'stretch' },
  chip: { flexGrow: 1, flexBasis: '45%', height: 40, borderRadius: 20, backgroundColor: '#EAF6F8', alignItems: 'center', justifyContent: 'center' },
  chipText: { color: INK, fontWeight: '800', fontSize: 14 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', alignSelf: 'stretch' },
  arrow: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  title: { color: INK, fontWeight: '800', fontSize: 16 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', alignSelf: 'stretch' },
  cell: { width: `${100 / 7}%`, alignItems: 'center', marginVertical: 1 },
  band: { backgroundColor: '#DDF6F8' },
  head: { color: '#64748B', fontWeight: '700', fontSize: 12 },
  date: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  dateText: { color: INK, fontWeight: '700', fontSize: 14 },
  on: { backgroundColor: TEAL },
  white: { color: '#FFFFFF' },
  dot: { position: 'absolute', bottom: 4, width: 4, height: 4, borderRadius: 2, backgroundColor: TEAL },
});
