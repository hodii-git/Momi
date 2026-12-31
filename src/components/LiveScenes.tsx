// Plan and rules: BUILD_PLAN.md at the repository root. The moving pictures on the Community cards.
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from './Text';
import { Trophy } from './Art';

const loop = (v: Animated.Value, ms: number, delay = 0, to = 1) =>
  Animated.loop(Animated.sequence([Animated.delay(delay), Animated.timing(v, { toValue: to, duration: ms, easing: Easing.inOut(Easing.quad), useNativeDriver: true }), Animated.timing(v, { toValue: 0, duration: ms, easing: Easing.inOut(Easing.quad), useNativeDriver: true })]));

/** A star that twinkles at its own pace. */
function Glitter({ x, y, size, delay, color }: { x: number; y: number; size: number; delay: number; color: string }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { const a = loop(v, 700 + (delay % 500), delay); a.start(); return () => a.stop(); }, []);
  return (
    <Animated.View pointerEvents="none" style={{ position: 'absolute', left: x, top: y, opacity: v, transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1.15] }) }, { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['-25deg', '25deg'] }) }] }}>
      <Ionicons name="sparkles" size={size} color={color} />
    </Animated.View>
  );
}

/** A bit of paper falling and turning. */
function Confetti({ x, delay, color, w }: { x: number; delay: number; color: string; w: number }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const a = Animated.loop(Animated.sequence([Animated.delay(delay), Animated.timing(v, { toValue: 1, duration: 2600, easing: Easing.linear, useNativeDriver: true }), Animated.timing(v, { toValue: 0, duration: 0, useNativeDriver: true })]));
    a.start();
    return () => a.stop();
  }, []);
  return (
    <Animated.View pointerEvents="none" style={{ position: 'absolute', left: x, top: -10, width: w, height: w * 1.6, borderRadius: 2, backgroundColor: color, opacity: v.interpolate({ inputRange: [0, 0.1, 0.85, 1], outputRange: [0, 1, 1, 0] }),
      transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, 170] }) }, { translateX: v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 14, -8] }) }, { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '540deg'] }) }] }} />
  );
}

const LINES = ['No TikTok for 3 hours', 'Under 30 min on Instagram', 'Open YouTube 5 times or fewer', 'Seven days in a row'];

/** Types a goal, holds it, then rubs it out and types the next, like it is being written live. */
function Typing() {
  const [line, setLine] = useState(0);
  const [chars, setChars] = useState(0);
  const [phase, setPhase] = useState<'type' | 'hold' | 'rub'>('type');
  useEffect(() => {
    const text = LINES[line];
    const t = setTimeout(() => {
      if (phase === 'type') chars < text.length ? setChars(chars + 1) : setPhase('hold');
      else if (phase === 'hold') setPhase('rub');
      else if (chars > 0) setChars(chars - 1);
      else { setLine((line + 1) % LINES.length); setPhase('type'); }
    }, phase === 'type' ? 65 : phase === 'hold' ? 1500 : 28);
    return () => clearTimeout(t);
  }, [line, chars, phase]);
  const done = phase === 'hold';
  return (
    <View style={s.bubble}>
      <Ionicons name={done ? 'checkmark-circle' : 'flash'} size={16} color={done ? '#16A34A' : '#00A9B5'} />
      <Text style={s.typed} numberOfLines={1}>{LINES[line].slice(0, chars)}<Text style={{ color: '#00A9B5' }}>{phase === 'hold' ? '' : '|'}</Text></Text>
    </View>
  );
}

/** The Challenges card: a shaking trophy, glitter, paper falling and a goal being written. */
export function ChallengesScene() {
  const shake = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const a = Animated.loop(Animated.sequence([
      Animated.delay(900),
      ...[1, -1, 0.8, -0.8, 0.5, -0.5, 0].map((to) => Animated.timing(shake, { toValue: to, duration: 70, useNativeDriver: true })),
    ]));
    const b = loop(pulse, 900);
    a.start(); b.start();
    return () => { a.stop(); b.stop(); };
  }, []);
  const confetti = ['#05C3D1', '#FFC21A', '#FF5C93', '#7BE0A8', '#8B7CFF', '#05C3D1', '#FFC21A', '#FF5C93'];
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {confetti.map((c, i) => <Confetti key={i} x={20 + i * 40} delay={i * 330} color={c} w={i % 2 ? 6 : 8} />)}
      <Animated.View style={{ position: 'absolute', alignSelf: 'center', top: 4, transform: [{ rotate: shake.interpolate({ inputRange: [-1, 1], outputRange: ['-9deg', '9deg'] }) }, { scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.07] }) }] }}>
        <Trophy size={84} gold />
      </Animated.View>
      <Glitter x={92} y={20} size={20} delay={0} color="#FFC21A" />
      <Glitter x={238} y={30} size={16} delay={250} color="#FF5C93" />
      <Glitter x={70} y={80} size={14} delay={500} color="#05C3D1" />
      <Glitter x={262} y={86} size={22} delay={150} color="#FFC21A" />
      <Glitter x={160} y={6} size={14} delay={650} color="#8B7CFF" />
      <View style={s.typing}><Typing /></View>
    </View>
  );
}

const DRIP = [[8, 18], [34, 30], [62, 14], [88, 24], [112, 36]];
/** One word sprayed on a wall: a thick outline, a drip or two. */
function Spray({ word, size, color, angle, style }: { word: string; size: number; color: string; angle: string; style: object }) {
  return (
    <View style={[{ position: 'absolute', transform: [{ rotate: angle }] }, style]}>
      <Text style={{ fontSize: size, lineHeight: size * 1.05, fontWeight: '900', fontStyle: 'italic', letterSpacing: 2, color, textShadowColor: '#FFFFFF', textShadowOffset: { width: 3, height: 3 }, textShadowRadius: 0, includeFontPadding: false }}>{word}</Text>
      {DRIP.slice(0, Math.ceil(word.length / 1.5)).map(([x, h], i) => (
        <View key={i} style={{ position: 'absolute', left: (x / 120) * size * word.length * 0.55, top: size * 0.92, width: 4, height: h * (size / 40), borderRadius: 2, backgroundColor: color }} />
      ))}
    </View>
  );
}

/** The Wall of Shame card: a cream brick wall with the words sprayed on. */
export function WallScene() {
  const row = [0, 1, 2, 3, 4, 5];
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: '#FBF1DC', overflow: 'hidden' }]} pointerEvents="none">
      {row.map((r) => <View key={r} style={{ position: 'absolute', left: 0, right: 0, top: r * 26, height: 1.5, backgroundColor: '#EADBB8' }} />)}
      {row.map((r) => [0, 1, 2, 3, 4, 5, 6, 7].map((c) => <View key={`${r}${c}`} style={{ position: 'absolute', top: r * 26, height: 26, left: c * 56 + (r % 2 ? 28 : 0), width: 1.5, backgroundColor: '#EADBB8' }} />))}
      <View style={{ alignItems: 'center', marginTop: 10, transform: [{ rotate: '-4deg' }] }}>
        <Spray word="WALL OF" size={28} color="#0795A8" angle="0deg" style={{ position: 'relative' }} />
        <Spray word="SHAME" size={44} color="#E8336F" angle="0deg" style={{ position: 'relative' }} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  typing: { position: 'absolute', bottom: 8, left: 0, right: 0, alignItems: 'center' },
  bubble: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#FFFFFF', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 7, minWidth: 190, maxWidth: 300, boxShadow: '0px 6px 16px rgba(20,150,170,0.18)' },
  typed: { fontSize: 13.5, fontWeight: '800', color: '#0C1A4B', flexShrink: 1 },
});
