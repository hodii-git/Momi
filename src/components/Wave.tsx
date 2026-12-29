// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { DESIGN_WIDTH } from './Frame';
import { useWaveOnScreen, WAVE_FOOT } from './foot';

const W = DESIGN_WIDTH;
const PERIOD = W * 2;
export const WAVE_HEIGHT = 110;

// Heights above the bottom edge, traced from the design: first screen-width, then the second
const CREST: [number, number][] = [
  [0, 53], [36, 34], [95, 47], [136, 38], [181, 22], [231, 36], [267, 54], [298, 59], [335, 50], [366, 33],
  [400, 39], [423, 38], [463, 49], [499, 38], [536, 18], [567, 14], [631, 28], [667, 16], [692, 19], [735, 52], [762, 60],
];

/** A smooth closed shape through the crest points, repeated so it can scroll for ever. */
function wavePath(shift: number, lift: number) {
  const n = CREST.length;
  const at = (i: number) => {
    const [x, y] = CREST[((i % n) + n) % n];
    return [x + Math.floor(i / n) * PERIOD + shift, WAVE_HEIGHT - y - lift];
  };
  let d = '';
  for (let i = -n - 1; i < n * 2; i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    if (!d) d = `M${b[0]},${b[1]}`;
    d += ` C${b[0] + (c[0] - a[0]) / 6},${b[1] + (c[1] - a[1]) / 6} ${c[0] - (e[0] - b[0]) / 6},${c[1] - (e[1] - b[1]) / 6} ${c[0]},${c[1]}`;
  }
  return `${d} V${WAVE_HEIGHT} H${at(-n - 1)[0]} Z`;
}
const BACK = wavePath(250, 7);
const FRONT = wavePath(0, 0);

function useLoop(ms: number) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const a = Animated.loop(Animated.timing(v, { toValue: 1, duration: ms, easing: Easing.linear, useNativeDriver: true }));
    a.start();
    return () => a.stop();
  }, []);
  return v;
}

function Layer({ d, id, top, bottom, ms, reverse }: { d: string; id: string; top: string; bottom: string; ms: number; reverse?: boolean }) {
  const v = useLoop(ms);
  const x = v.interpolate({ inputRange: [0, 1], outputRange: reverse ? [-PERIOD, 0] : [0, -PERIOD] });
  return (
    <Animated.View style={[styles.layer, { transform: [{ translateX: x }] }]}>
      <Svg width={PERIOD * 2} height={WAVE_HEIGHT} viewBox={`0 0 ${PERIOD * 2} ${WAVE_HEIGHT}`}>
        <Defs>
          <LinearGradient id={id} x1="0" y1="40" x2="0" y2={WAVE_HEIGHT} gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor={top} />
            <Stop offset="1" stopColor={bottom} />
          </LinearGradient>
        </Defs>
        <Path d={d} fill={`url(#${id})`} />
      </Svg>
    </Animated.View>
  );
}

/** The moving wave along the bottom of a screen, with a faint haze rising off it. */
export const Wave: React.FC = () => {
  useWaveOnScreen();
  return (
  <View style={styles.wrap} pointerEvents="none">
    <Svg width={W} height={WAVE_HEIGHT + 60} style={styles.layer}>
      <Defs>
        <LinearGradient id="haze" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#D5F9FC" stopOpacity="0" />
          <Stop offset="1" stopColor="#D5F9FC" stopOpacity="0.55" />
        </LinearGradient>
      </Defs>
      <Rect width={W} height={WAVE_HEIGHT + 60} fill="url(#haze)" />
    </Svg>
    <Layer id="waveBack" d={BACK} top="rgba(196,245,250,0.45)" bottom="rgba(200,244,252,0.2)" ms={34000} reverse />
    <Layer id="waveFront" d={FRONT} top="#B8F5F9" bottom={WAVE_FOOT} ms={22000} />
  </View>
  );
};

const styles = StyleSheet.create({
  wrap: { width: W, height: WAVE_HEIGHT + 60, overflow: 'hidden' },
  layer: { position: 'absolute', left: 0, bottom: 0 },
});
