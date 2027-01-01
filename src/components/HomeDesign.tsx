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
import { Momi } from './Momi';

const WIDE = 677;
/** Where the cards picture starts, and where the design ends. */
const TOP = 421.6;
/** Each card: its top and height, and where its words are centred down it. The picture holds all four. */
const LEFT = 33.5, ACROSS = 610, ROWS = [[434, 285.2], [739.2, 287.1], [1046.3, 295.2], [1361.5, 260.1]] as const;
const PICTURE = 1187.6, TALL = TOP + 12.4 + PICTURE + 24;
/** The bear's scene, cut from the design, shown this many times its size in the design. */
const BIG = 1.75, SCENE = { x: 299.6, y: 64.3, w: 374.9, h: 359.8 };
const BEAR_TOP = 8, BEAR_HIGH = SCENE.h * BIG, PILL_TOP = BEAR_TOP + BEAR_HIGH - 14, HERO = PILL_TOP + 70;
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
const WORDS_X = 380, WORDS_WIDE = LEFT + ACROSS - WORDS_X - 10;
const CARDS: [HomeCard, string][] = [['meditation', 'Meditation'], ['pomodoro', 'Pomodoro'], ['monk', 'Monk Mode'], ['goals', 'Focus Goals']];
/** The art that breathes: where it sits, and how long one breath takes. */
const ALIVE = [
  { art: require('../../assets/zen-lotus.webp'), x: 64.8, y: 462.1, w: 300, h: 185, ms: 3100 },
  { art: require('../../assets/zen-tomato.webp'), x: 77.2, y: 741.0, w: 267.5, h: 227.5, ms: 2300 },
  { art: require('../../assets/zen-panda.webp'), x: 64.8, y: 1046.3, w: 292.5, h: 240, ms: 2800 },
  { art: require('../../assets/zen-lion.webp'), x: 47.2, y: 1354.2, w: 227.5, h: 220, ms: 2500 },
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

export function HomeDesign({ width, streak, onOpen }: { width: number; streak: number; onOpen: (card: HomeCard) => void }) {
  const k = width / WIDE;
  const left = (WIDE - SCENE.w * BIG) / 2;
  // The bear is drawn in its own box, in the design's pixels, then the box is enlarged to sit in the middle
  const bear = { ...BEAR, x: BEAR.x - SCENE.x, y: TOP + BEAR.y - SCENE.y };
  return (
    <View style={{ width }}>
      <View style={{ width, height: HERO * k }}>
        <View style={{ position: 'absolute', left: left * k, top: BEAR_TOP * k, width: SCENE.w * BIG * k, height: BEAR_HIGH * k }}>
          <Image source={require('../../assets/focus-hero.webp')} style={{ width: '100%', height: '100%' }} resizeMode="stretch" />
          <Breathing a={bear} k={k * BIG} />
        </View>
        <View style={{ position: 'absolute', alignSelf: 'center', top: PILL_TOP * k, height: 52 * k, paddingHorizontal: 26 * k, borderRadius: 26 * k, flexDirection: 'row', alignItems: 'center', gap: 10 * k, backgroundColor: '#FFFFFF', boxShadow: '0px 3px 10px rgba(40,130,180,0.14)' }}>
          <Ionicons name="flame" size={28 * k} color="#FF8A1F" />
          <Text style={{ fontSize: 21 * k, lineHeight: 28 * k, fontWeight: '700', color: '#0A8FA6' }}>{`${streak} Day Streak`}</Text>
        </View>
      </View>
      {/* Screen time comes first: the same card, with Momi lost in her phone. It opens Screen time */}
      <View style={{ width, height: (ROWS[0][1] + 20) * k }}>
        <Press accessibilityLabel="Doomscrolling" onPress={() => onOpen('screen')} style={{ position: 'absolute', left: LEFT * k, top: (ROWS[0][0] - TOP) * k, width: ACROSS * k, height: ROWS[0][1] * k }}>
          <Image source={require('../../assets/focus-card-screen.webp')} style={{ position: 'absolute', width: ACROSS * k, height: ROWS[0][1] * k }} resizeMode="stretch" />
          <View style={{ position: 'absolute', left: 50 * k, bottom: 24 * k }}>
            <Momi size={250 * k} mood="bored" />
          </View>
          {([['Doomscrolling', -38, 33, '800', '#0B1E5B'], ['See your screen time', 2, 20.2, '600', '#33528F'], ['and stop the scroll.', 29, 19.6, '600', '#33528F']] as const).map(([text, off, size, weight, color]) => (
            <Text key={text} numberOfLines={1} adjustsFontSizeToFit
              style={{ position: 'absolute', left: (WORDS_X - LEFT) * k, width: WORDS_WIDE * k, top: (ROWS[0][1] / 2 + off) * k - size * k * 0.7, fontSize: size * k, lineHeight: size * k * 1.4, fontWeight: weight, color }}>{text}</Text>
          ))}
        </Press>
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
