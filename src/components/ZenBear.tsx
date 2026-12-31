import React, { useEffect, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';

/** The meditating bear from the owner's design, kept alive: it breathes, its head sways and small lotuses drift up. */
export function ZenBear({ width }: { width: number }) {
  const height = width / 1.5;
  const breath = useRef(new Animated.Value(0)).current;
  const sway = useRef(new Animated.Value(0)).current;
  const drift = useRef([0, 1, 2].map(() => new Animated.Value(0))).current;
  useEffect(() => {
    const ease = Easing.inOut(Easing.sin);
    const to = (v: Animated.Value, toValue: number, duration: number) => Animated.timing(v, { toValue, duration, easing: ease, useNativeDriver: true });
    const loops = [
      Animated.loop(Animated.sequence([to(breath, 1, 2200), to(breath, 0, 2600)])),
      Animated.loop(Animated.sequence([to(sway, 1, 3100), to(sway, -1, 6200), to(sway, 0, 3100)])),
      ...drift.map((v, i) => Animated.loop(Animated.sequence([Animated.delay(i * 1500), to(v, 1, 4500), to(v, 0, 0), Animated.delay((2 - i) * 1500)]))),
    ];
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, []);
  const layer = { position: 'absolute' as const, width, height };
  const at = (v: Animated.Value, out: number[] | string[], input = [0, 1]) => v.interpolate({ inputRange: input, outputRange: out as number[] });
  return (
    <View style={{ width, height, alignSelf: 'center' }} accessible accessibilityLabel="A bear meditating" pointerEvents="none">
      <Animated.Image source={require('../../assets/focus-back.webp')} style={layer} />
      <Animated.Image source={require('../../assets/focus-body.webp')} style={[layer, { transformOrigin: '50% 85%', transform: [{ scaleX: at(breath, [1, 1.012]) }, { scaleY: at(breath, [1, 1.03]) }] }]} />
      <Animated.Image source={require('../../assets/focus-head.webp')} style={[layer, { transformOrigin: '50% 60%', transform: [{ translateY: at(breath, [0, -height * 0.014]) }, { rotate: at(sway, ['-2.5deg', '2.5deg'], [-1, 1]) }] }]} />
      {drift.map((v, i) => (
        <Animated.Image
          key={i}
          source={require('../../assets/focus-lotus.webp')}
          resizeMode="contain"
          style={{ position: 'absolute', width: width * 0.055, height: width * 0.04, left: width * [0.2, 0.76, 0.68][i], top: height * [0.45, 0.4, 0.18][i], opacity: at(v, [0, 0.8, 0], [0, 0.35, 1]), transform: [{ translateY: at(v, [0, -height * 0.22]) }] }}
        />
      ))}
    </View>
  );
}
