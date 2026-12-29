// Plan and rules: BUILD_PLAN.md at the repository root (P1-35). MOMI's own calendar: pick a day, a week, a month, a year or any stretch of days.
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from './Text';
import { Press } from './Motion';
import { Popup } from './Limits';
import { between, dateOf, keyOf, rangeFor, type Mode, type Range } from '../ranges';

const INK = '#0C1A4B', TEAL = '#05C3D1', MODES: [Mode, string][] = [['day', 'Day'], ['week', 'Week'], ['month', 'Month'], ['year', 'Year'], ['custom', 'Days']];
const HINT: Record<Mode, string> = {
  day: 'Tap a day.', week: 'Tap any day to see its whole week.', month: 'Choose a month.', year: 'Choose a year.', custom: 'Tap the first day, then the last day.',
};

type Props = {
  value: Range;
  /** Days that have data get a dot */
  marked?: (key: string) => boolean;
  /** The oldest day anyone can pick, 'YYYY-MM-DD'. Nothing earlier opens */
  first: string;
  onPick: (r: Range) => void;
  onClose: () => void;
};

export function Calendar({ value, marked, first, onPick, onClose }: Props) {
  const today = new Date(); today.setHours(12, 0, 0, 0);
  const todayKey = keyOf(today);
  const [mode, setMode] = useState<Mode>(value.mode);
  const [shown, setShown] = useState(() => dateOf(value.to > todayKey ? todayKey : value.to)); // the month (or year) on screen
  const [start, setStart] = useState<string | null>(null); // first tap of a custom range
  const choose = (m: Mode) => { setMode(m); setStart(null); };
  const monthStart = new Date(shown.getFullYear(), shown.getMonth(), 1, 12);
  const move = (by: number) => setShown(mode === 'month' || mode === 'year' ? new Date(shown.getFullYear() + by * (mode === 'year' ? 12 : 1), shown.getMonth(), 1, 12) : new Date(shown.getFullYear(), shown.getMonth() + by, 1, 12));
  const atEnd = mode === 'month' || mode === 'year' ? shown.getFullYear() >= today.getFullYear() : keyOf(monthStart) >= keyOf(new Date(today.getFullYear(), today.getMonth(), 1, 12));
  const atStart = mode === 'month' || mode === 'year' ? shown.getFullYear() <= Number(first.slice(0, 4)) : keyOf(monthStart) <= keyOf(new Date(Number(first.slice(0, 4)), Number(first.slice(5, 7)) - 1, 1, 12));

  const tapDay = (key: string) => {
    if (mode === 'custom') {
      if (!start) return setStart(key);
      return onPick(between(start, key));
    }
    onPick(rangeFor(mode === 'week' ? 'week' : 'day', dateOf(key)));
  };
  const inside = (key: string) => (start ? key === start : key >= value.from && key <= value.to);

  const blank = (monthStart.getDay() + 6) % 7;
  const length = new Date(monthStart.getFullYear(), monthStart.getMonth() + 1, 0).getDate();
  const years = Array.from({ length: today.getFullYear() - Number(first.slice(0, 4)) + 1 }, (_, i) => Number(first.slice(0, 4)) + i).reverse();

  return (
    <Popup title="Pick dates" body={start ? `From ${dateOf(start).toLocaleDateString('en', { month: 'short', day: 'numeric' })}. Tap the last day.` : HINT[mode]} onClose={onClose}>
      <View style={s.modes}>
        {MODES.map(([m, name]) => (
          <Press key={m} accessibilityRole="button" accessibilityState={{ selected: mode === m }} onPress={() => choose(m)} style={[s.mode, mode === m && s.modeOn]}>
            <Text style={[s.modeText, mode === m && { color: '#FFFFFF' }]}>{name}</Text>
          </Press>
        ))}
      </View>
      {mode !== 'year' && (
        <View style={s.row}>
          <Press accessibilityLabel="Earlier" disabled={atStart} onPress={() => move(-1)} style={[s.arrow, atStart && { opacity: 0.3 }]}><Ionicons name="chevron-back" size={20} color={INK} /></Press>
          <Text style={s.title}>{mode === 'month' ? shown.getFullYear() : monthStart.toLocaleDateString('en', { month: 'long', year: 'numeric' })}</Text>
          <Press accessibilityLabel="Later" disabled={atEnd} onPress={() => move(1)} style={[s.arrow, atEnd && { opacity: 0.3 }]}><Ionicons name="chevron-forward" size={20} color={INK} /></Press>
        </View>
      )}
      {mode === 'year' ? (
        <View style={s.grid}>
          {years.map((y) => (
            <Press key={y} onPress={() => onPick(rangeFor('year', new Date(y, 5, 1)))} style={[s.big, value.mode === 'year' && value.from.startsWith(String(y)) && s.on]}>
              <Text style={[s.bigText, value.mode === 'year' && value.from.startsWith(String(y)) && { color: '#FFFFFF' }]}>{y}</Text>
            </Press>
          ))}
        </View>
      ) : mode === 'month' ? (
        <View style={s.grid}>
          {Array.from({ length: 12 }, (_, i) => {
            const day = new Date(shown.getFullYear(), i, 1, 12), key = keyOf(day);
            const off = key > todayKey || key.slice(0, 7) < first.slice(0, 7);
            const on = value.mode === 'month' && value.from.slice(0, 7) === key.slice(0, 7);
            return (
              <Press key={i} disabled={off} onPress={() => onPick(rangeFor('month', day))} style={[s.big, on && s.on, off && { opacity: 0.35 }]}>
                <Text style={[s.bigText, on && { color: '#FFFFFF' }]}>{day.toLocaleDateString('en', { month: 'short' })}</Text>
              </Press>
            );
          })}
        </View>
      ) : (
        <View style={s.grid}>
          {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((l, i) => <View key={`h${i}`} style={s.cell}><Text style={s.head}>{l}</Text></View>)}
          {Array.from({ length: blank }, (_, i) => <View key={`b${i}`} style={s.cell} />)}
          {Array.from({ length }, (_, i) => {
            const key = keyOf(new Date(monthStart.getFullYear(), monthStart.getMonth(), i + 1, 12));
            const off = key > todayKey || key < first;
            const on = inside(key);
            return (
              <View key={key} style={s.cell}>
                <Press accessibilityLabel={key} disabled={off} onPress={() => tapDay(key)} style={[s.date, on && s.on]}>
                  <Text style={[s.dateText, off && { color: '#C3CDD8' }, on && { color: '#FFFFFF' }]}>{i + 1}</Text>
                  {!off && marked?.(key) && <View style={[s.dot, on && { backgroundColor: '#FFFFFF' }]} />}
                </Press>
              </View>
            );
          })}
        </View>
      )}
    </Popup>
  );
}

const s = StyleSheet.create({
  modes: { flexDirection: 'row', gap: 6, marginBottom: 10, alignSelf: 'stretch' },
  mode: { flex: 1, height: 36, borderRadius: 18, backgroundColor: '#EAF6F8', alignItems: 'center', justifyContent: 'center' },
  modeOn: { backgroundColor: TEAL },
  modeText: { color: INK, fontWeight: '800', fontSize: 13 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', alignSelf: 'stretch', marginBottom: 6 },
  arrow: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  title: { color: INK, fontWeight: '800', fontSize: 16 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', alignSelf: 'stretch' },
  cell: { width: `${100 / 7}%`, alignItems: 'center', paddingVertical: 2 },
  head: { color: '#64748B', fontWeight: '700', fontSize: 12 },
  date: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  dateText: { color: INK, fontWeight: '700', fontSize: 14 },
  on: { backgroundColor: TEAL },
  dot: { position: 'absolute', bottom: 4, width: 4, height: 4, borderRadius: 2, backgroundColor: TEAL },
  big: { width: '33.33%', height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  bigText: { color: INK, fontWeight: '800', fontSize: 15 },
});
