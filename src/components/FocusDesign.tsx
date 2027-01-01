/**
 * The Focus page, laid over the owner's design. Every number is in the design's own pixels (677 wide); `k` turns
 * them into screen units. The picture holds the art with the words taken out, and the words are drawn live.
 * The bear stands on its own above the cards, centred and enlarged.
 */
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Image, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Text } from './Text';
import { Press } from './Motion';

const WIDE = 677;
/** Where the cards picture starts, and where the design ends. */
const TOP = 421.6, TALL = 1345 + 58;
/** The bear's scene, cut from the design, shown this many times its size in the design. */
const BIG = 1.75, SCENE = { x: 299.6, y: 64.3, w: 374.9, h: 359.8 };
const BEAR_TOP = 132, BEAR_HIGH = SCENE.h * BIG, PILL_TOP = BEAR_TOP + BEAR_HIGH - 14, HERO = PILL_TOP + 70;
export type FocusCard = 'meditation' | 'pomodoro' | 'monk' | 'goals';

const CARDS: [FocusCard, string, number, number][] = [['meditation', 'Meditation', 435, 226], ['pomodoro', 'Pomodoro', 682, 226], ['monk', 'Monk Mode', 932, 232], ['goals', 'Focus Goals', 1185, 210]];
/** The art that breathes: where it sits, and how long one breath takes. */
const ALIVE = [
  { art: require('../../assets/zen-lotus.webp'), x: 40, y: 456, w: 240, h: 148, ms: 3100 },
  { art: require('../../assets/zen-tomato.webp'), x: 50, y: 682, w: 214, h: 182, ms: 2300 },
  { art: require('../../assets/zen-panda.webp'), x: 40, y: 930, w: 234, h: 192, ms: 2800 },
  { art: require('../../assets/zen-lion.webp'), x: 26, y: 1180, w: 182, h: 176, ms: 2500 },
];

const BEAR = { art: require('../../assets/zen-bear.webp'), x: 296, y: 62, w: 320, h: 360, ms: 2600 };

/** Swells a little from its seat and settles, never smaller than the picture under it. */
function Breathing({ a, k }: { a: (typeof ALIVE)[number]; k: number }) {
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const to = (toValue: number) => Animated.timing(t, { toValue, duration: a.ms, easing: Easing.inOut(Easing.sin), useNativeDriver: true });
    const loop = Animated.loop(Animated.sequence([to(1), to(0)]));
    loop.start();
    return () => loop.stop();
  }, []);
  return (
    <Animated.Image source={a.art} pointerEvents="none" resizeMode="stretch"
      style={{ position: 'absolute', left: a.x * k, top: (a.y - TOP) * k, width: a.w * k, height: a.h * k, transformOrigin: 'bottom', transform: [{ scale: t.interpolate({ inputRange: [0, 1], outputRange: [1, 1.03] }) }] }} />
  );
}

/** A card's picture, as big as the card allows, swelling a little like the rest. `room` is the width available, in design pixels. */
function Tall({ a, k, room }: { a: (typeof ALIVE)[number]; k: number; room: number }) {
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const to = (toValue: number) => Animated.timing(t, { toValue, duration: a.ms, easing: Easing.inOut(Easing.sin), useNativeDriver: true });
    const loop = Animated.loop(Animated.sequence([to(1), to(0)]));
    loop.start();
    return () => loop.stop();
  }, []);
  const w = room, h = room * (a.h / a.w);
  return <Animated.Image source={a.art} pointerEvents="none" resizeMode="stretch" style={{ width: w * k, height: h * k, transformOrigin: 'bottom', transform: [{ scale: t.interpolate({ inputRange: [0, 1], outputRange: [1, 1.04] }) }] }} />;
}

export function FocusDesign({ width, streak, onOpen }: { width: number; streak: number; onOpen: (card: FocusCard) => void }) {
  const k = width / WIDE;
  const left = (WIDE - SCENE.w * BIG) / 2;
  const line = (text: string, y: number, size: number, weight: '600' | '800', color: string) => (
    <Text numberOfLines={1} style={{ position: 'absolute', left: 0, width, textAlign: 'center', top: y * k - size * k * 0.7, fontSize: size * k, lineHeight: size * k * 1.4, fontWeight: weight, color }}>{text}</Text>
  );
  // The bear is drawn in its own box, in the design's pixels, then the box is enlarged to sit in the middle
  const bear = { ...BEAR, x: BEAR.x - SCENE.x, y: TOP + BEAR.y - SCENE.y };
  return (
    <View style={{ width }}>
      <View style={{ width, height: HERO * k }}>
        {line('Focus', 40, 66.4, '800', '#0B1E5B')}
        {line('Sharpen your mind.', 94, 24, '600', '#33528F')}
        {line('Achieve more.', 122, 24, '600', '#33528F')}
        <View style={{ position: 'absolute', left: left * k, top: BEAR_TOP * k, width: SCENE.w * BIG * k, height: BEAR_HIGH * k }}>
          <Image source={require('../../assets/focus-hero.webp')} style={{ width: '100%', height: '100%' }} resizeMode="stretch" />
          <Breathing a={bear} k={k * BIG} />
        </View>
        <View style={{ position: 'absolute', alignSelf: 'center', top: PILL_TOP * k, height: 52 * k, paddingHorizontal: 26 * k, borderRadius: 26 * k, flexDirection: 'row', alignItems: 'center', gap: 10 * k, backgroundColor: '#FFFFFF', boxShadow: '0px 3px 10px rgba(40,130,180,0.14)' }}>
          <Ionicons name="flame" size={28 * k} color="#FF8A1F" />
          <Text style={{ fontSize: 21 * k, lineHeight: 28 * k, fontWeight: '700', color: '#0A8FA6' }}>{`${streak} Day Streak`}</Text>
        </View>
      </View>
      {/* The four cards: two by two, tall and narrow, each with its picture and nothing else */}
      <View style={{ width, paddingHorizontal: 16 * k, paddingTop: 10 * k, paddingBottom: 26 * k, flexDirection: 'row', flexWrap: 'wrap', gap: 14 * k }}>
        <LinearGradient colors={['#EAFCFF', '#D3F8FB', '#B8F2F6']} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} pointerEvents="none" />
        {CARDS.map(([key, name], i) => (
          <Press key={key} accessibilityLabel={name} onPress={() => onOpen(key)}
            style={{ width: 313 * k, height: 360 * k, borderRadius: 34 * k, overflow: 'hidden', borderWidth: 2 * k, borderColor: '#FFFFFF', boxShadow: '0px 6px 18px rgba(60,150,200,0.16)' }}>
            <LinearGradient colors={['#F1FCFF', '#E3FAFD', '#BBF5F8', '#A8EEF2']} locations={[0, 0.3, 0.75, 1]} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 28 * k }}>
              <Tall a={ALIVE[i]} k={k} room={297} />
            </LinearGradient>
          </Press>
        ))}
      </View>
    </View>
  );
}
