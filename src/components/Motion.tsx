// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import { Text } from './Text';
import Svg, { Line } from 'react-native-svg';
import { CharacterAvatar, CharacterType } from './CharacterAvatar';
import { Wave } from './Wave';
import { Ionicons } from '@expo/vector-icons';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/** Every tappable thing springs under the finger. */
export function Press({ style, onPressIn, onPressOut, activeOpacity, ...p }: any) {
  const s = useRef(new Animated.Value(1)).current;
  const to = (toValue: number) => Animated.spring(s, { toValue, friction: 4, tension: 220, useNativeDriver: true }).start();
  return (
    <AnimatedPressable
      {...p}
      onPressIn={(e: any) => { to(0.94); onPressIn?.(e); }}
      onPressOut={(e: any) => { to(1); onPressOut?.(e); }}
      style={[style, { transform: [{ scale: s }] }]}
    />
  );
}

/** Slides and fades its children in. */
export function Rise({ children, delay = 0, style }: { children: React.ReactNode; delay?: number; style?: any }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.spring(v, { toValue: 1, delay, friction: 7, useNativeDriver: true }).start(); }, []);
  return <Animated.View style={[style, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [26, 0] }) }] }]}>{children}</Animated.View>;
}

/** The progress chart's rounded bars, growing one after another. */
/** A new screen slides in from the side. */
export function Slide({ children, style }: { children: React.ReactNode; style?: any }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.spring(v, { toValue: 1, friction: 8, tension: 55, useNativeDriver: true }).start(); }, []);
  return (
    <Animated.View style={[style, { opacity: v, transform: [
      { translateX: v.interpolate({ inputRange: [0, 1], outputRange: [120, 0] }) },
      { scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] }) },
    ] }]}>{children}</Animated.View>
  );
}

export function AnimatedBars({ bars }: { bars: { d: string; h: number; color: string; value?: string }[] }) {
  const grow = useRef(bars.map(() => new Animated.Value(0))).current;
  const key = bars.map((b) => b.h).join();
  useEffect(() => {
    while (grow.length < bars.length) grow.push(new Animated.Value(0));
    grow.forEach((g) => g.setValue(0));
    Animated.stagger(90, bars.map((_, i) => Animated.timing(grow[i], { toValue: 1, duration: 750, easing: Easing.out(Easing.back(1.4)), useNativeDriver: false }))).start();
  }, [key]);
  return (
    <View>
      <View style={styles.plot}>
        {bars.map((b, i) => (
          <View key={b.d} style={styles.col}>
            {!!b.value && <Text style={styles.value}>{b.value}</Text>}
            <Animated.View style={{ width: 22, borderRadius: 11, backgroundColor: b.color, height: (grow[i] ?? new Animated.Value(1)).interpolate({ inputRange: [0, 1], outputRange: [0, (b.h / 100) * 110] }) }} />
          </View>
        ))}
      </View>
      <Svg width="100%" height={2}><Line x1="0" y1="1" x2="100%" y2="1" stroke="#E2EEF2" strokeWidth={1.5} /></Svg>
      <View style={styles.labels}>{bars.map((b) => <Text key={b.d} style={styles.label}>{b.d}</Text>)}</View>
    </View>
  );
}

/** Moves on after a while, without showing anything. */
export function Timer({ after, onDone }: { after: number; onDone: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDone, after);
    return () => clearTimeout(t);
  }, []);
  return null;
}

/** A bar that fills, then moves on. */
export function AutoNext({ after, onDone, paused }: { after: number; onDone: () => void; paused?: boolean }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (paused) return;
    const a = Animated.timing(v, { toValue: 1, duration: after, easing: Easing.linear, useNativeDriver: false });
    a.start(({ finished }) => finished && onDone());
    return () => a.stop();
  }, [paused]);
  if (paused) return null;
  return (
    <View style={styles.autoTrack}>
      <Animated.View style={[styles.autoFill, { width: v.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }]} />
    </View>
  );
}

export function CountUp({ to, suffix = '', style }: { to: number; suffix?: string; style?: any }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    const start = Date.now();
    let frame = 0;
    const step = () => {
      const t = Math.min(1, (Date.now() - start) / 1400);
      setN(Math.round(to * (1 - (1 - t) ** 3)));
      if (t < 1) frame = requestAnimationFrame(step);
    };
    step();
    return () => cancelAnimationFrame(frame);
  }, [to]);
  return <Text style={style}>{n.toLocaleString()}{suffix}</Text>;
}

/** The character bounces in, says something letter by letter, then moves on by itself. */
export function Cheer({ text, char, onDone, hold, onBack }: { text: string; char: CharacterType; onDone: () => void; hold?: boolean; onBack: () => void }) {
  const [shown, setShown] = useState(0);
  const enter = useRef(new Animated.Value(0)).current;
  const talk = useRef(new Animated.Value(0)).current;
  const done = useRef(false);
  const finish = () => { if (!done.current) { done.current = true; onDone(); } };
  useEffect(() => {
    Animated.spring(enter, { toValue: 1, friction: 5, tension: 60, useNativeDriver: true }).start();
    const hop = Animated.loop(Animated.sequence([
      Animated.timing(talk, { toValue: 1, duration: 170, useNativeDriver: true }),
      Animated.timing(talk, { toValue: 0, duration: 170, useNativeDriver: true }),
    ]), { iterations: Math.ceil((text.length * 28) / 340) });
    hop.start();
    const typing = setInterval(() => setShown((n) => Math.min(text.length, n + 1)), 28);
    const next = hold ? undefined : setTimeout(finish, text.length * 28 + 1800);
    return () => { hop.stop(); clearInterval(typing); clearTimeout(next); };
  }, []);
  return (
    <Pressable style={styles.cheer} onPress={() => (shown < text.length ? setShown(text.length) : finish())}>
      <Pressable accessibilityLabel="Back" onPress={onBack} hitSlop={14} style={{ position: 'absolute', top: 18, left: 16, width: 36, height: 36, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name="chevron-back" size={28} color="#14213D" />
      </Pressable>
      <Animated.View style={[styles.bubble, { opacity: enter, transform: [{ scale: enter }] }]}>
        <Text style={styles.speech}>{text.slice(0, shown)}<Text style={{ color: 'transparent' }}>{text.slice(shown)}</Text></Text>
        <View style={styles.tail} />
      </Animated.View>
      <Animated.View style={{ transform: [
        { translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [220, 0] }) },
        { rotate: talk.interpolate({ inputRange: [0, 1], outputRange: ['-2deg', '3deg'] }) },
        { scale: talk.interpolate({ inputRange: [0, 1], outputRange: [1, 1.04] }) },
      ] }}>
        <CharacterAvatar type={char} size={230} cloudHalo interactive={false} />
      </Animated.View>
      <View style={styles.cheerWave} pointerEvents="none"><Wave /></View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  plot: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-around', height: 140 },
  col: { alignItems: 'center', gap: 4 },
  value: { fontSize: 11, fontWeight: '900', color: '#14213D' },
  labels: { flexDirection: 'row', justifyContent: 'space-around', marginTop: 4 },
  label: { fontSize: 11, fontWeight: '800', color: '#7A8B9C' },
  autoTrack: { height: 6, borderRadius: 999, backgroundColor: '#DFF3F4', overflow: 'hidden' },
  autoFill: { height: '100%', borderRadius: 999, backgroundColor: '#00B8B8' },
  cheer: { flex: 1, backgroundColor: '#FAFEFF', alignItems: 'center', justifyContent: 'center', padding: 28, gap: 18 },
  cheerWave: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  bubble: { backgroundColor: '#FFFFFF', borderRadius: 24, borderWidth: 2, borderColor: '#E8F3F5', padding: 20, alignSelf: 'stretch' },
  speech: { fontSize: 20, lineHeight: 28, fontWeight: '900', color: '#14213D', textAlign: 'center' },
  tail: { position: 'absolute', bottom: -11, alignSelf: 'center', width: 20, height: 20, backgroundColor: '#FFFFFF', borderRightWidth: 2, borderBottomWidth: 2, borderColor: '#E8F3F5', transform: [{ rotate: '45deg' }] },
});
