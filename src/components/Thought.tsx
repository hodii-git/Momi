import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Ellipse, Path } from 'react-native-svg';

const EDGE = '#9FD9E8';
/** How far the scallops reach beyond the words. */
const PAD = 36;

/** The classic thought cloud: even round scallops all the way round, meeting in sharp little points. */
function cloud(w: number, h: number) {
  const cx = w / 2, cy = h / 2, rx = w / 2 - 24, ry = h / 2 - 24;
  // A squarish oval, so the words have room in the corners
  const at = (t: number) => {
    const c = Math.cos(t), s = Math.sin(t);
    return [cx + rx * Math.sign(c) * Math.abs(c) ** 0.65, cy + ry * Math.sign(s) * Math.abs(s) ** 0.65];
  };
  // Walk the oval and drop the points an equal distance apart
  const walk = Array.from({ length: 361 }, (_, i) => at((i / 360) * Math.PI * 2 - Math.PI / 2));
  const length = [0];
  for (let i = 1; i < walk.length; i++) length.push(length[i - 1] + Math.hypot(walk[i][0] - walk[i - 1][0], walk[i][1] - walk[i - 1][1]));
  const total = length[360];
  const n = Math.max(10, Math.round(total / 76));
  const points = Array.from({ length: n }, (_, i) => walk[length.findIndex((l) => l >= (i / n) * total)]);
  return points.reduce((d, [x, y], i) => {
    const [a, b] = points[(i + 1) % n];
    const r = Math.hypot(a - x, b - y) * 0.6;
    return `${d} A${r},${r} 0 0 1 ${a},${b}`;
  }, `M${points[0][0]},${points[0][1]}`) + ' Z';
}

/** What Momi is thinking: a cloud with little bubbles leading down to her. */
export function Thought({ children }: { children: React.ReactNode }) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const to = (toValue: number) => Animated.timing(v, { toValue, duration: 1800, easing: Easing.inOut(Easing.sin), useNativeDriver: true });
    const a = Animated.loop(Animated.sequence([to(1), to(0)]));
    a.start();
    return () => a.stop();
  }, []);
  const float = (by: number) => ({ transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [-by, by] }) }] });
  return (
    <Animated.View style={[styles.wrap, float(3)]}>
      <View style={styles.inside} onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
        {size.w > 0 && (
          <Svg width={size.w} height={size.h} style={StyleSheet.absoluteFill}>
            <Path d={cloud(size.w, size.h)} fill="#FFFFFF" stroke={EDGE} strokeWidth={2.5} strokeLinejoin="round" />
          </Svg>
        )}
        {children}
      </View>
      <View style={styles.trail}>
        {[[18, 13, 24], [12, 9, 4], [7, 5, -12]].map(([rx, ry, x], i) => (
          <Animated.View key={rx} style={[{ marginLeft: x * 2 }, float(2 + i)]}>
            <Svg width={rx * 2 + 4} height={ry * 2 + 4}><Ellipse cx={rx + 2} cy={ry + 2} rx={rx} ry={ry} fill="#FFFFFF" stroke={EDGE} strokeWidth={2.5} /></Svg>
          </Animated.View>
        ))}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginHorizontal: -4 },
  inside: { paddingHorizontal: PAD + 8, paddingVertical: PAD + 8, gap: 8 },
  trail: { alignItems: 'center', gap: 2, marginTop: 4, marginBottom: -6 },
});
