/**
 * The Focus page, laid over the owner's design. Every number is in the design's own pixels (677 wide); `k` turns
 * them into screen units. The picture holds the art with the words taken out, and the words are drawn live.
 * The bear stands on its own above the cards, centred and enlarged.
 */
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Image, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from './Text';
import { Press } from './Motion';

const WIDE = 677;
/** Where the cards picture starts, and where the design ends. */
const TOP = 421.6, TALL = 1345 + 58;
/** The bear's scene, cut from the design, shown this many times its size in the design. */
const BIG = 1.4, SCENE = { x: 299.6, y: 64.3, w: 374.9, h: 359.8 };
const BEAR_TOP = 132, BEAR_HIGH = SCENE.h * BIG, PILL_TOP = BEAR_TOP + BEAR_HIGH - 14, HERO = PILL_TOP + 70;
export type FocusCard = 'meditation' | 'pomodoro' | 'monk' | 'goals';

/** [words, left, vertical centre, size, weight, colour], measured from the design. */
const WORDS: [string, number, number, number, '600' | '700' | '800', string][] = [
  ['Meditation', 313, 506, 37.1, '800', '#0B1E5B'],
  ['Calm your mind with', 314, 543, 20.3, '600', '#33528F'],
  ['guided sessions.', 314, 569, 19.8, '600', '#33528F'],
  ['Pomodoro', 314, 748, 38.8, '800', '#0B1E5B'],
  ['Work in focused cycles,', 315, 789, 20.2, '600', '#33528F'],
  ['take smart breaks.', 315, 815, 19.4, '600', '#33528F'],
  ['Monk Mode', 319, 998, 36.8, '800', '#0B1E5B'],
  ['Block distractions and', 319, 1038, 20.2, '600', '#33528F'],
  ['go deep. No interruptions.', 319, 1064, 19.2, '600', '#33528F'],
  ['Focus Goals', 316, 1249, 36.2, '800', '#0B1E5B'],
  ['Set goals, track progress', 317, 1285, 19.5, '600', '#33528F'],
  ['and build discipline.', 317, 1310, 17.4, '600', '#33528F'],
];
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
      <View style={{ width, height: (TALL - TOP) * k }}>
        <Image source={require('../../assets/focus-cards.webp')} style={{ width, height: (TALL - TOP) * k }} resizeMode="stretch" />
        {ALIVE.map((a) => <Breathing key={a.x + '-' + a.y} a={a} k={k} />)}
        {WORDS.map(([text, x, y, size, weight, color]) => (
          <Text key={text} numberOfLines={1} pointerEvents="none"
            style={{ position: 'absolute', left: x * k, top: (y - TOP) * k - size * k * 0.7, fontSize: size * k, lineHeight: size * k * 1.4, fontWeight: weight, color }}>{text}</Text>
        ))}
        {CARDS.map(([key, name, y, h]) => (
          <Press key={key} accessibilityLabel={name} onPress={() => onOpen(key)} style={{ position: 'absolute', left: 16 * k, width: 646 * k, top: (y - TOP) * k, height: h * k, borderRadius: 36 * k }} />
        ))}
      </View>
    </View>
  );
}
