import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, ScrollView, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Text } from './Text';
import { Press } from './Motion';
import { useMomi } from '../context/MomiContext';
import { dayKey, keyAgo, stats, won } from '../history';

const WIN = ['#2AF5C4', '#00B8B8'] as const;
const LOSS = ['#FFB199', '#FF5E78'] as const;

function Dot({ state, today, delay, label }: { state: boolean | null; today: boolean; delay: number; label: string }) {
  const pop = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    pop.setValue(0);
    Animated.spring(pop, { toValue: 1, delay, friction: 4, tension: 120, useNativeDriver: true }).start();
  }, [state]);
  useEffect(() => {
    if (!today) return;
    const a = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration: 800, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 0, duration: 800, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    a.start();
    return () => a.stop();
  }, [today]);
  const scale = Animated.multiply(pop, pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.14] }));
  const ticked = !today && state === true;
  const over = state === false;
  return (
    <Animated.View style={[styles.cell, { transform: [{ scale }] }]}>
      {ticked || over ? (
        <LinearGradient colors={over ? LOSS : WIN} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.dot}>
          <Text style={styles.tick}>{over ? '✕' : '✓'}</Text>
        </LinearGradient>
      ) : (
        <View style={[styles.dot, styles.empty, today && styles.today]}><Text style={styles.num}>{label}</Text></View>
      )}
    </Animated.View>
  );
}

/** Monday to Sunday of this week. */
export function WeekDots({ app = null }: { app?: string | null }) {
  const { state } = useMomi();
  const todayIndex = (new Date().getDay() + 6) % 7;
  return (
    <View style={styles.week}>
      {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((letter, i) => (
        <Dot key={i} label={letter} today={i === todayIndex} delay={i * 70} state={i > todayIndex ? null : won(state.log[keyAgo(todayIndex - i)], app)} />
      ))}
    </View>
  );
}

export function HabitTracker({ only }: { only?: string }) {
  const { state } = useMomi();
  const [app, setApp] = useState<string | null>(only ?? null);
  const s = stats(state.log, app);
  const glow = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const a = Animated.loop(Animated.sequence([
      Animated.timing(glow, { toValue: 1, duration: 3000, useNativeDriver: true }),
      Animated.timing(glow, { toValue: 0, duration: 3000, useNativeDriver: true }),
    ]));
    a.start();
    return () => a.stop();
  }, []);
  // Five weeks ending with this one, Monday first
  const todayIndex = (new Date().getDay() + 6) % 7;
  const cells = Array.from({ length: 35 }, (_, i) => 28 + todayIndex - i);

  return (
    <View style={{ gap: 12 }}>
      {!only && (
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {[{ pkg: null as string | null, label: 'All apps' }, ...state.apps].map((a) => (
          <Press key={a.pkg ?? 'all'} onPress={() => setApp(a.pkg)} style={[styles.chip, app === a.pkg && styles.chipOn]}>
            <Text style={[styles.chipText, app === a.pkg && { color: '#FFFFFF' }]}>{a.label}</Text>
          </Press>
        ))}
      </ScrollView>
      )}

      <View style={styles.hero}>
        <LinearGradient colors={['#00C4C4', '#4F8CFF', '#8B5CF6']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
        <Animated.View style={[StyleSheet.absoluteFill, { opacity: glow }]}>
          <LinearGradient colors={['#009D9D', '#00B8B8', '#1FE0E0']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1 }} />
        </Animated.View>
        <View style={styles.heroRow}>
          <View><Text style={styles.big}>🔥 {s.streak}</Text><Text style={styles.small}>day streak</Text></View>
          <View style={{ alignItems: 'flex-end' }}><Text style={styles.big}>Lv {s.level}</Text><Text style={styles.small}>{s.xp % 100} / 100 XP</Text></View>
        </View>
        <View style={styles.xpTrack}><View style={[styles.xpFill, { width: `${s.xp % 100}%` }]} /></View>
        <Text style={styles.small}>Best streak {s.best} · {s.wins} days won</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.title}>Daily dots</Text>
        <View style={styles.week}>{['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((l, i) => <Text key={i} style={[styles.num, styles.cell, { textAlign: 'center' }]}>{l}</Text>)}</View>
        <View style={styles.grid} key={app ?? 'all'}>
          {cells.map((ago, i) => {
            const date = new Date(); date.setHours(12); date.setDate(date.getDate() - ago);
            return <Dot key={dayKey(date)} label={String(date.getDate())} today={ago === 0} delay={i * 18} state={ago < 0 ? null : won(state.log[dayKey(date)], app)} />;
          })}
        </View>
        <Text style={styles.num}>✓ within your limit · ✕ went over · today is ticked when the day ends</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  week: { flexDirection: 'row' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 8 },
  cell: { width: '14.28%', alignItems: 'center' },
  dot: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  empty: { backgroundColor: '#EDF5F7' },
  today: { borderWidth: 2.5, borderColor: '#00B8B8', backgroundColor: '#FFFFFF' },
  tick: { color: '#FFFFFF', fontSize: 17, fontWeight: '900' },
  num: { fontSize: 11, fontWeight: '700', color: '#7A8B9C' },
  chip: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 999, backgroundColor: '#FFFFFF', borderWidth: 1.5, borderColor: '#E8F3F5' },
  chipOn: { backgroundColor: '#00B8B8', borderColor: '#00B8B8' },
  chipText: { fontSize: 13, fontWeight: '800', color: '#14213D' },
  hero: { borderRadius: 24, padding: 18, overflow: 'hidden', gap: 10 },
  heroRow: { flexDirection: 'row', justifyContent: 'space-between' },
  big: { fontSize: 30, fontWeight: '900', color: '#FFFFFF' },
  small: { fontSize: 12, fontWeight: '800', color: '#FFFFFF' },
  xpTrack: { height: 10, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.35)', overflow: 'hidden' },
  xpFill: { height: '100%', borderRadius: 999, backgroundColor: '#FFFFFF' },
  card: { backgroundColor: '#FFFFFF', borderRadius: 22, padding: 16, borderWidth: 1.5, borderColor: '#E8F3F5', gap: 10 },
  title: { fontSize: 16, fontWeight: '900', color: '#14213D' },
});
