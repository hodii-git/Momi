/**
 * The Focus page, laid over the owner's design. Every number is in the design's own pixels (677 wide); `k` turns
 * them into screen units. The picture holds the art with the words taken out, and the words are drawn live.
 * Momi, live, sits in the cloud above the cards.
 */
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Image, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from './Text';
import { Press } from './Motion';
import { Momi } from './Momi';
import type { Mood } from './Momi';
import { fmtMins } from '../context/MomiContext';

const WIDE = 677;
/** Where the cards picture starts, and where the design ends. */
const TOP = 421.6;
/** Each card: its top and height, and where its words are centred down it. The picture holds all four. */
const LEFT = 15.5, ACROSS = 646, ROWS = [[434, 260.1], [714.1, 261.4], [995.5, 269.5], [1285, 237.0]] as const;
const PICTURE = 1088.2, TALL = TOP + 12.4 + PICTURE + 20;
/** The scene Momi sits in, cut from the design, shown this many times its size in the design. */
const BIG = 1.45, SCENE = { x: 299.6, y: 64.3, w: 374.9, h: 359.8 };
const BEAR_TOP = -20, BEAR_HIGH = SCENE.h * BIG, PILL_TOP = BEAR_TOP + BEAR_HIGH - 14, HERO = PILL_TOP + 70;
export type HomeCard = 'screen' | 'meditation' | 'pomodoro' | 'monk' | 'goals';

/** [words, card, offset from the card's middle, size, weight, colour] */
const WORDS: [string, number, number, number, '600' | '700' | '800', string][] = [
  ['Meditation', 0, -38, 37.1, '800', '#0B1E5B'],
  ['Calm your mind with', 0, 2, 20.3, '600', '#33528F'],
  ['guided sessions.', 0, 29, 19.8, '600', '#33528F'],
  ['Pomodoro', 1, -38, 38.8, '800', '#0B1E5B'],
  ['Work in focused cycles,', 1, 2, 20.2, '600', '#33528F'],
  ['take smart breaks.', 1, 29, 19.4, '600', '#33528F'],
  ['Monk Mode', 2, -38, 36.8, '800', '#0B1E5B'],
  ['Block distractions and', 2, 2, 20.2, '600', '#33528F'],
  ['go deep. No interruptions.', 2, 29, 19.2, '600', '#33528F'],
  ['Focus Goals', 3, -38, 36.2, '800', '#0B1E5B'],
  ['Set goals, track progress', 3, 2, 19.5, '600', '#33528F'],
  ['and build discipline.', 3, 29, 17.4, '600', '#33528F'],
];
/** Where the words start, and the room they have. */
const WORDS_X = 365, WORDS_WIDE = LEFT + ACROSS - WORDS_X - 10;
const CARDS: [HomeCard, string][] = [['meditation', 'Meditation'], ['pomodoro', 'Pomodoro'], ['monk', 'Monk Mode'], ['goals', 'Focus Goals']];
/** The art that breathes: where it sits, and how long one breath takes. */
const ALIVE = [
  { art: require('../../assets/zen-lotus.webp'), x: 44.0, y: 459.6, w: 273.6, h: 168.7, ms: 3100 },
  { art: require('../../assets/zen-tomato.webp'), x: 55.4, y: 715.7, w: 244.0, h: 207.5, ms: 2300 },
  { art: require('../../assets/zen-panda.webp'), x: 44.0, y: 995.5, w: 266.8, h: 218.9, ms: 2800 },
  { art: require('../../assets/zen-lion.webp'), x: 28.0, y: 1278.4, w: 207.5, h: 200.6, ms: 2500 },
];

/** Momi's drawing area: how wide it is, and where its top sits, in the design's pixels. */
/** Momi's width, and where her top sits so her feet stay on the cloud (her box is 660/760 as tall as wide) */
const MOMI_WIDE = 540, MOMI_TOP = -82 + (610 - 540) * (660 / 760);

/** The pale bubbles behind the bear, where the earlier page had them: [x, y, radius, strength, one drift in ms] */
const BUBBLES = [[7, 224, 57, 0.34, 3800], [52, 167, 16, 0.18, 2700], [611, 146, 52, 0.16, 4300], [670, 243, 38, 0.22, 3300]] as const;

/** Floats slowly up and back down. */
function Bubble({ b: [x, y, r, opacity, ms], k }: { b: (typeof BUBBLES)[number]; k: number }) {
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const to = (toValue: number) => Animated.timing(t, { toValue, duration: ms, easing: Easing.inOut(Easing.sin), useNativeDriver: true });
    const loop = Animated.loop(Animated.sequence([to(1), to(0)]));
    loop.start();
    return () => loop.stop();
  }, []);
  return (
    <Animated.View pointerEvents="none"
      style={{ position: 'absolute', left: (x - r) * k, top: (y - r) * k, width: 2 * r * k, height: 2 * r * k, borderRadius: r * k, backgroundColor: '#7FE3EC', opacity, transform: [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [9 * k, -9 * k] }) }] }} />
  );
}

/** One slow breath, over and over: swells a little from its seat and settles. */
function useBreath(ms: number) {
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const to = (toValue: number) => Animated.timing(t, { toValue, duration: ms, easing: Easing.inOut(Easing.sin), useNativeDriver: true });
    const loop = Animated.loop(Animated.sequence([to(1), to(0)]));
    loop.start();
    return () => loop.stop();
  }, []);
  return { transformOrigin: 'bottom', transform: [{ scale: t.interpolate({ inputRange: [0, 1], outputRange: [1, 1.03] }) }] };
}

/** A picture that breathes, never smaller than the one under it. */
function Breathing({ a, k }: { a: (typeof ALIVE)[number]; k: number }) {
  const breath = useBreath(a.ms);
  return (
    <Animated.Image source={a.art} pointerEvents="none" resizeMode="stretch"
      style={{ position: 'absolute', left: a.x * k, top: (a.y - TOP) * k, width: a.w * k, height: a.h * k, ...breath }} />
  );
}

/**
 * One card on the blank card background: a picture on the left that breathes, the title and up to two lines on the
 * right. `size` is the picture's width and height in the design's pixels; it stands on the card's floor.
 */
export function Card({ width, title, titleSize = 37, sub, label, art, size: [w, h], onPress }:
  { width: number; title: string; titleSize?: number; sub: string[]; label?: string; art: number; size: [number, number]; onPress: () => void }) {
  const k = width / WIDE, tall = ROWS[0][1];
  const words = [[title, -38, titleSize, '800', '#0B1E5B'], [sub[0], 2, 20.2, '600', '#33528F'], [sub[1] ?? '', 29, 19.6, '600', '#33528F']] as const;
  return (
    <Press accessibilityLabel={label ?? title} onPress={onPress} style={{ marginLeft: LEFT * k, width: ACROSS * k, height: tall * k }}>
      <Image source={require('../../assets/focus-card-screen.webp')} style={{ position: 'absolute', width: ACROSS * k, height: tall * k }} resizeMode="stretch" />
      <Breathing a={{ art, x: 152 - w / 2, y: TOP + 241 - h, w, h, ms: 2900 }} k={k} />
      {words.map(([text, off, size, weight, color], i) => (
        <Text key={i} numberOfLines={1} adjustsFontSizeToFit={i === 0}
          style={{ position: 'absolute', left: (WORDS_X - LEFT) * k, width: WORDS_WIDE * k, top: (tall / 2 + off) * k - size * k * 0.7, fontSize: size * k, lineHeight: size * k * 1.4, fontWeight: weight, color }}>{text}</Text>
      ))}
    </Press>
  );
}

export function HomeDesign({ width, streak, used, left, mood, onOpen }: { width: number; streak: number; used: string; left: number; mood: Mood; onOpen: (card: HomeCard) => void }) {
  const k = width / WIDE;
  const over = left <= 0;
  const sceneLeft = (WIDE - SCENE.w * BIG) / 2;
  const breath = useBreath(2600);
  const scene = { position: 'absolute', left: sceneLeft * k, top: BEAR_TOP * k, width: SCENE.w * BIG * k, height: BEAR_HIGH * k } as const;
  return (
    <View style={{ width }}>
      <View style={{ width, height: HERO * k }}>
        {BUBBLES.map((b) => <Bubble key={b[0]} b={b} k={k} />)}
        <Image source={require('../../assets/home-hero.webp')} style={scene} resizeMode="stretch" />
        <Animated.View pointerEvents="none" style={{ position: 'absolute', alignSelf: 'center', top: MOMI_TOP * k, ...breath }}>
          <Momi mood={mood} size={(MOMI_WIDE / 1.2) * k} />
        </Animated.View>
        <Image source={require('../../assets/home-cloud.webp')} style={scene} resizeMode="stretch" />
        {/* Three pills: screen time today, the streak in the middle, and how much of the day's limit is left (red once it is gone) */}
        <View style={{ position: 'absolute', left: LEFT * k, width: ACROSS * k, top: PILL_TOP * k, flexDirection: 'row', gap: 12 * k }}>
          {[
            ['phone-portrait', '#0A8FA6', used, '#0A8FA6'],
            ['flame', '#FF8A1F', `${streak} day streak`, '#0A8FA6'],
            [over ? 'alert-circle' : 'hourglass', over ? '#E5484D' : '#0A8FA6', over ? `${fmtMins(-left)} over` : `${fmtMins(left)} left`, over ? '#D6393E' : '#0A8FA6'],
          ].map(([icon, tint, text, color]) => (
            <View key={icon as string} style={{ flex: 1, height: 52 * k, paddingHorizontal: 12 * k, borderRadius: 26 * k, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 * k, backgroundColor: 'rgba(255,255,255,0.66)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.9)', boxShadow: '0px 3px 10px rgba(60,150,200,0.14)' }}>
              <Ionicons name={icon as any} size={26 * k} color={tint as string} />
              <Text numberOfLines={1} adjustsFontSizeToFit style={{ flexShrink: 1, fontSize: 20 * k, lineHeight: 27 * k, fontWeight: '700', color: color as string }}>{text as string}</Text>
            </View>
          ))}
        </View>
      </View>
      {/* Screen time comes first: the same card, with the owner's phone-and-clock picture. It opens Screen time */}
      <View style={{ width, height: (ROWS[0][1] + 20) * k, paddingTop: (ROWS[0][0] - TOP) * k }}>
        <Card width={width} title="Screen time" sub={['See your screen time', 'and stop the scroll.']} onPress={() => onOpen('screen')}
          art={require('../../assets/card-screen-art.webp')} size={[257, 221]} />
      </View>
      <View style={{ width, height: (TALL - TOP) * k }}>
        <Image source={require('../../assets/focus-cards.webp')} style={{ position: 'absolute', left: LEFT * k, top: (ROWS[0][0] - TOP) * k, width: ACROSS * k, height: PICTURE * k }} resizeMode="stretch" />
        {ALIVE.map((a) => <Breathing key={a.x + '-' + a.y} a={a} k={k} />)}
        {WORDS.map(([text, card, off, size, weight, color]) => (
          <Text key={text} numberOfLines={1} adjustsFontSizeToFit pointerEvents="none"
            style={{ position: 'absolute', left: WORDS_X * k, width: WORDS_WIDE * k, top: (ROWS[card][0] + ROWS[card][1] / 2 + off - TOP) * k - size * k * 0.7, fontSize: size * k, lineHeight: size * k * 1.4, fontWeight: weight, color }}>{text}</Text>
        ))}
        {CARDS.map(([key, name], i) => (
          <Press key={key} accessibilityLabel={name} onPress={() => onOpen(key)} style={{ position: 'absolute', left: LEFT * k, width: ACROSS * k, top: (ROWS[i][0] - TOP) * k, height: ROWS[i][1] * k, borderRadius: 36 * k }} />
        ))}
      </View>
    </View>
  );
}
