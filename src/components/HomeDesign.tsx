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
import { Momi, type Mood } from './Momi';
import { fmtMins } from '../context/MomiContext';

const WIDE = 677;
/** Where the cards picture starts, and where the design ends. */
const TOP = 421.6;
/** Each card: its top and height, and where its words are centred down it. The picture holds all four. */
const LEFT = 15.5, ACROSS = 646, ROWS = [[434, 260.1], [714.1, 261.4], [995.5, 269.5], [1285, 237.0]] as const;
const PICTURE = 1088.2, TALL = TOP + 12.4 + PICTURE + 20;
/** The scene Momi sits in, cut from the design, shown this many times its size in the design. */
const BIG = 1.45, SCENE = { x: 299.6, y: 64.3, w: 374.9, h: 359.8 };
const BEAR_TOP = -20, BEAR_HIGH = SCENE.h * BIG, PILL_TOP = BEAR_TOP + BEAR_HIGH - 14, HERO = PILL_TOP + 88;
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
const MOMI_WIDE = 525, MOMI_TOP = -12;

/** Pale lotus bubbles behind Momi: [x, y, radius, strength, one drift in ms] */
const BUBBLES = [[26, 250, 60, 0.34, 3800], [84, 96, 34, 0.24, 2700], [600, 110, 56, 0.22, 4300], [650, 292, 42, 0.28, 3300]] as const;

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
      style={{ position: 'absolute', left: (x - r) * k, top: (y - r) * k, width: 2 * r * k, height: 2 * r * k, transform: [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [9 * k, -9 * k] }) }] }}>
      <View style={{ position: 'absolute', width: '100%', height: '100%', borderRadius: r * k, backgroundColor: '#7FE3EC', opacity }} />
      <Image source={require('../../assets/focus-mark.webp')} resizeMode="contain" style={{ position: 'absolute', left: r * 0.35 * k, top: r * 0.35 * k, width: r * 1.3 * k, height: r * 1.3 * k, opacity: 0.45 }} />
    </Animated.View>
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

/** One of the three figures under Momi. */
function Pill({ k, icon, tint, value, label, onPress }: { k: number; icon: React.ComponentProps<typeof Ionicons>['name']; tint: string; value: string; label: string; onPress: () => void }) {
  return (
    <Press accessibilityLabel={`${value} ${label}`} onPress={onPress}
      style={{ flex: 1, height: 100 * k, borderRadius: 34 * k, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9 * k, backgroundColor: 'rgba(255,255,255,0.68)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.9)', boxShadow: '0px 3px 10px rgba(40,130,180,0.10)' }}>
      <Ionicons name={icon} size={38 * k} color={tint} />
      <View>
        <Text numberOfLines={1} style={{ fontSize: 26 * k, lineHeight: 32 * k, fontWeight: '800', color: '#0B1E5B' }}>{value}</Text>
        <Text numberOfLines={1} style={{ fontSize: 17 * k, lineHeight: 22 * k, fontWeight: '700', color: '#33528F' }}>{label}</Text>
      </View>
    </Press>
  );
}

export function HomeDesign({ width, streak, used, limit, mood, onOpen, onScreen, onStreak, onLimit }:
  { width: number; streak: number; used: number; limit: number; mood: Mood; onOpen: (card: HomeCard) => void; onScreen: () => void; onStreak: () => void; onLimit: () => void }) {
  const k = width / WIDE;
  const left = (WIDE - SCENE.w * BIG) / 2;
  const breath = useBreath(2600);
  const scene = { position: 'absolute', left: left * k, top: BEAR_TOP * k, width: SCENE.w * BIG * k, height: BEAR_HIGH * k } as const;
  return (
    <View style={{ width }}>
      <View style={{ width, height: HERO * k }}>
        {BUBBLES.map((b) => <Bubble key={b[0]} b={b} k={k} />)}
        <Animated.View pointerEvents="none" style={{ position: 'absolute', alignSelf: 'center', top: MOMI_TOP * k, ...breath }}>
          <Momi mood={mood} size={(MOMI_WIDE / 1.2) * k} />
        </Animated.View>
        <Image source={require('../../assets/home-cloud.webp')} style={scene} resizeMode="stretch" />
        {/* Edge to edge with the cards below, three equal shares, the streak in the middle */}
        <View style={{ position: 'absolute', left: LEFT * k, width: ACROSS * k, top: (PILL_TOP - 16) * k, flexDirection: 'row', gap: 12 * k }}>
          <Pill k={k} icon="phone-portrait" tint="#0A9BB0" value={fmtMins(used)} label="Screen time" onPress={onScreen} />
          <Pill k={k} icon="flame" tint="#FF8A1F" value={`${streak} Day`} label="Streak" onPress={onStreak} />
          <Pill k={k} icon="hourglass" tint={used >= limit ? '#E5484D' : '#7C5CE0'} value={fmtMins(Math.max(0, limit - used))} label="Time left" onPress={onLimit} />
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
