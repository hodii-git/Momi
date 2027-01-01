/**
 * The top of the Focus page, measured from the owner's design. Every number is in the design's own pixels
 * (677 wide); `k` turns them into screen units. The bear sits above the four cards.
 */
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Image, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from './Text';
import { LinearGradient } from 'expo-linear-gradient';
import { Press } from './Motion';

const WIDE = 677;
/** The bear's scene, cut from the design, shown this many times its size in the design. */
const BIG = 1.75, SCENE = { x: 299.6, y: 64.3, w: 374.9, h: 359.8 };
const BEAR_TOP = 8, BEAR_HIGH = SCENE.h * BIG, PILL_TOP = BEAR_TOP + BEAR_HIGH - 14, HERO = PILL_TOP + 70;
export type FocusCard = 'meditation' | 'pomodoro' | 'monk' | 'goals';

/** The four cards, one under another. Each picture breathes at its own pace; `w` by `h` is its shape. */
const CARDS: { key: FocusCard; name: string; about: string; art: number; w: number; h: number; ms: number }[] = [
  { key: 'meditation', name: 'Meditation', about: 'Calm your mind with guided sessions.', art: require('../../assets/card-lotus.webp'), w: 448, h: 256, ms: 3100 },
  { key: 'pomodoro', name: 'Pomodoro', about: 'Work in focused cycles, take smart breaks.', art: require('../../assets/card-tomato.webp'), w: 448, h: 274, ms: 2300 },
  { key: 'monk', name: 'Monk Mode', about: 'Block distractions and go deep. No interruptions.', art: require('../../assets/card-panda.webp'), w: 448, h: 282, ms: 2800 },
  { key: 'goals', name: 'Focus Goals', about: 'Set goals, track progress and build discipline.', art: require('../../assets/card-lion.webp'), w: 448, h: 242, ms: 2500 },
];
/** The room each picture is fitted into, in the design's pixels. */
const ART = { w: 262, h: 190 };

const BEAR = { art: require('../../assets/zen-bear.webp'), x: 296, y: 62, w: 320, h: 360, ms: 2600 };

/** Swells a little from its seat and settles. */
function Breathing({ art, ms, style }: { art: number; ms: number; style: object }) {
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const to = (toValue: number) => Animated.timing(t, { toValue, duration: ms, easing: Easing.inOut(Easing.sin), useNativeDriver: true });
    const loop = Animated.loop(Animated.sequence([to(1), to(0)]));
    loop.start();
    return () => loop.stop();
  }, []);
  return <Animated.Image source={art} resizeMode="stretch" style={[style, { transformOrigin: 'bottom', transform: [{ scale: t.interpolate({ inputRange: [0, 1], outputRange: [1, 1.03] }) }] }]} />;
}

export function FocusDesign({ width, streak, onOpen }: { width: number; streak: number; onOpen: (card: FocusCard) => void }) {
  const k = width / WIDE;
  const left = (WIDE - SCENE.w * BIG) / 2;
  // The bear is drawn in its own box, in the design's pixels, then the box is enlarged to sit in the middle
  const bear = { left: (BEAR.x - SCENE.x) * k * BIG, top: (BEAR.y - SCENE.y) * k * BIG, width: BEAR.w * k * BIG, height: BEAR.h * k * BIG };
  return (
    <View style={{ width }}>
      <View style={{ width, height: HERO * k }}>
        <View style={{ position: 'absolute', left: left * k, top: BEAR_TOP * k, width: SCENE.w * BIG * k, height: BEAR_HIGH * k }}>
          <Image source={require('../../assets/focus-hero.webp')} style={{ width: '100%', height: '100%' }} resizeMode="stretch" />
          <Breathing art={BEAR.art} ms={BEAR.ms} style={{ position: 'absolute', ...bear }} />
        </View>
        <View style={{ position: 'absolute', alignSelf: 'center', top: PILL_TOP * k, height: 52 * k, paddingHorizontal: 26 * k, borderRadius: 26 * k, flexDirection: 'row', alignItems: 'center', gap: 10 * k, backgroundColor: '#FFFFFF', boxShadow: '0px 3px 10px rgba(40,130,180,0.14)' }}>
          <Ionicons name="flame" size={28 * k} color="#FF8A1F" />
          <Text style={{ fontSize: 21 * k, lineHeight: 28 * k, fontWeight: '700', color: '#0A8FA6' }}>{`${streak} Day Streak`}</Text>
        </View>
      </View>
      <View style={{ width, alignItems: 'center', paddingTop: 6 * k, paddingBottom: 14 * k, gap: 20 * k }}>
        {CARDS.map((c) => {
          const fit = Math.min(ART.w / c.w, ART.h / c.h) * k;
          return (
            <Press key={c.key} accessibilityLabel={c.name} onPress={() => onOpen(c.key)}
              style={{ width: 580 * k, height: 310 * k, borderRadius: 40 * k, overflow: 'hidden', borderWidth: 3 * k, borderColor: '#FFFFFF', boxShadow: '0px 6px 18px rgba(60,150,200,0.14)' }}>
              <LinearGradient colors={['#EFFBFF', '#E1F8FD', '#C3F1F8']} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', paddingLeft: 10 * k, paddingRight: 18 * k, gap: 12 * k }}>
                <View style={{ width: ART.w * k, alignItems: 'center' }}>
                  <Breathing art={c.art} ms={c.ms} style={{ width: c.w * fit, height: c.h * fit }} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 38 * k, lineHeight: 48 * k, fontWeight: '800', color: '#0B1E5B' }}>{c.name}</Text>
                  <Text style={{ marginTop: 6 * k, fontSize: 22 * k, lineHeight: 30 * k, fontWeight: '600', color: '#33528F' }}>{c.about}</Text>
                </View>
              </LinearGradient>
            </Press>
          );
        })}
      </View>
    </View>
  );
}
