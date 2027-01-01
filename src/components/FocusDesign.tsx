/**
 * The Focus page, laid over the owner's design. Every number is in the design's own pixels (677 wide); `k` turns
 * them into screen units. The picture holds the art with the words taken out, and the words are drawn live.
 */
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Image, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from './Text';
import { Press } from './Motion';
import { useNotices } from '../notices';

const WIDE = 677, TOP = 58, TALL = 1345;
export type FocusCard = 'meditation' | 'pomodoro' | 'monk' | 'goals';

/** [words, left, vertical centre, size, weight, colour], measured from the design. */
const WORDS: [string, number, number, number, '600' | '700' | '800', string][] = [
  ['Focus', 35, 203, 66.4, '800', '#0B1E5B'],
  ['Sharpen your mind.', 35, 255, 23.0, '600', '#33528F'],
  ['Achieve more.', 35, 281, 21.6, '600', '#33528F'],
  ['Meditation', 313, 506, 37.1, '800', '#0B1E5B'],
  ['Calm your mind with', 314, 543, 20.3, '600', '#33528F'],
  ['guided sessions.', 314, 569, 19.8, '600', '#33528F'],
  ['Guided Sessions', 112, 631, 14.4, '700', '#12306B'],
  ['Breathing', 333, 631, 14.5, '700', '#12306B'],
  ['Calming Sounds', 497, 631, 13.9, '700', '#12306B'],
  ['Pomodoro', 314, 748, 38.8, '800', '#0B1E5B'],
  ['Work in focused cycles,', 315, 789, 20.2, '600', '#33528F'],
  ['take smart breaks.', 315, 815, 19.4, '600', '#33528F'],
  ['25 min', 112, 880, 15.2, '700', '#12306B'],
  ['Track Progress', 280, 880, 14.5, '700', '#12306B'],
  ['Stay Productive', 498, 880, 14.6, '700', '#12306B'],
  ['Monk Mode', 319, 998, 36.8, '800', '#0B1E5B'],
  ['Block distractions and', 319, 1038, 20.2, '600', '#33528F'],
  ['go deep. No interruptions.', 319, 1064, 19.2, '600', '#33528F'],
  ['Block Apps', 112, 1134, 14.5, '700', '#12306B'],
  ['Set Duration', 303, 1134, 14.7, '700', '#12306B'],
  ['Stay Focused', 498, 1134, 14.7, '700', '#12306B'],
  ['Focus Goals', 316, 1249, 36.2, '800', '#0B1E5B'],
  ['Set goals, track progress', 317, 1285, 19.5, '600', '#33528F'],
  ['and build discipline.', 317, 1310, 17.4, '600', '#33528F'],
  ['Set Goals', 106, 1366, 14.4, '700', '#12306B'],
  ['View Progress', 282, 1366, 14.2, '700', '#12306B'],
  ['Earn Achievements', 482, 1366, 13.3, '700', '#12306B'],
];
const CARDS: [FocusCard, string, number, number][] = [['meditation', 'Meditation', 435, 226], ['pomodoro', 'Pomodoro', 682, 226], ['monk', 'Monk Mode', 932, 232], ['goals', 'Focus Goals', 1185, 210]];
/** The art that breathes: where it sits, and how long one breath takes. */
const ALIVE = [
  { art: require('../../assets/zen-bear.webp'), x: 296, y: 62, w: 320, h: 360, ms: 2600 },
  { art: require('../../assets/zen-lotus.webp'), x: 40, y: 456, w: 240, h: 148, ms: 3100 },
  { art: require('../../assets/zen-tomato.webp'), x: 50, y: 682, w: 214, h: 182, ms: 2300 },
  { art: require('../../assets/zen-panda.webp'), x: 40, y: 930, w: 234, h: 192, ms: 2800 },
  { art: require('../../assets/zen-lion.webp'), x: 26, y: 1180, w: 182, h: 176, ms: 2500 },
];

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

export function FocusDesign({ width, streak, onOpen, onBell }: { width: number; streak: number; onOpen: (card: FocusCard) => void; onBell: () => void }) {
  const k = width / WIDE;
  const urgent = useNotices().filter((n) => n.urgent).length;
  const words = [...WORDS, [`${streak} Day Streak`, 91, 352, 20.5, '700', '#0A8FA6'] as (typeof WORDS)[number]];
  return (
    <View style={{ width, height: TALL * k }}>
      <Image source={require('../../assets/focus-design.webp')} style={{ width, height: TALL * k }} resizeMode="stretch" />
      {ALIVE.map((a) => <Breathing key={a.x + '-' + a.y} a={a} k={k} />)}
      {words.map(([text, x, y, size, weight, color]) => (
        <Text key={text} numberOfLines={1} pointerEvents="none"
          style={{ position: 'absolute', left: x * k, top: (y - TOP) * k - size * k * 0.7, fontSize: size * k, lineHeight: size * k * 1.4, fontWeight: weight, color }}>{text}</Text>
      ))}
      {CARDS.map(([key, name, y, h]) => (
        <Press key={key} accessibilityLabel={name} onPress={() => onOpen(key)} style={{ position: 'absolute', left: 16 * k, width: 646 * k, top: (y - TOP) * k, height: h * k, borderRadius: 36 * k }} />
      ))}
      {/* The design's settings button is the bell */}
      <Press accessibilityLabel="Notifications" onPress={onBell}
        style={{ position: 'absolute', left: 599 * k, top: (62 - TOP) * k, width: 54 * k, height: 54 * k, borderRadius: 27 * k, backgroundColor: 'rgba(255,255,255,0.95)', alignItems: 'center', justifyContent: 'center', boxShadow: '0px 3px 10px rgba(40,130,180,0.18)' }}>
        <Ionicons name="notifications" size={30 * k} color="#0A86B0" />
        {urgent > 0 && (
          <View style={{ position: 'absolute', top: 2 * k, right: 2 * k, minWidth: 20 * k, height: 20 * k, borderRadius: 10 * k, backgroundColor: '#FF4D5E', alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: '#FFFFFF', fontSize: 13 * k, lineHeight: 16 * k, fontWeight: '800' }}>{urgent}</Text>
          </View>
        )}
      </Press>
    </View>
  );
}
