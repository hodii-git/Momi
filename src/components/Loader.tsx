// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';

const DOTS = ['#05BFC9', '#22D3DE', '#FF8FB1'];

/** Momi's loader: three drops that hop one after another. Used instead of any loading text. */
export function Loader({ size = 14, style }: { size?: number; style?: any }) {
  const v = useRef(DOTS.map(() => new Animated.Value(0))).current;
  useEffect(() => {
    const hop = (x: Animated.Value) => Animated.sequence([
      Animated.timing(x, { toValue: 1, duration: 280, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.timing(x, { toValue: 0, duration: 280, easing: Easing.in(Easing.quad), useNativeDriver: true }),
    ]);
    const a = Animated.loop(Animated.sequence([Animated.stagger(130, v.map(hop)), Animated.delay(120)]));
    a.start();
    return () => a.stop();
  }, []);
  return (
    <View accessibilityRole="progressbar" style={[styles.row, { gap: size * 0.55, height: size * 2.6 }, style]}>
      {v.map((x, i) => (
        <Animated.View key={i} style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: DOTS[i], transform: [
          { translateY: x.interpolate({ inputRange: [0, 1], outputRange: [size * 0.4, -size * 0.6] }) },
          { scale: x.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1.15] }) },
        ] }} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' } });
