import React, { useEffect, useRef } from 'react';
import { Animated, Easing } from 'react-native';

const STEPS = Array.from({ length: 25 }, (_, i) => i / 24);
/** One slow breath, 0 to 1 and back, as a true sine so it never stops or jerks. */
const WAVE = STEPS.map((t) => (1 - Math.cos(t * 2 * Math.PI)) / 2);

/** The design's meditating bear. The whole drawing rises and swells together, so nothing can split or blip. */
export function ZenBear({ left, top, width, height }: { left: number; top: number; width: number; height: number }) {
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(t, { toValue: 1, duration: 5600, easing: Easing.linear, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [t]);
  const by = (to: number, from = 0) => t.interpolate({ inputRange: STEPS, outputRange: WAVE.map((w) => from + (to - from) * w) });
  return (
    <Animated.Image
      source={require('../../assets/focus-bear.webp')}
      accessibilityLabel="A bear meditating"
      style={{ position: 'absolute', left, top, width, height, transformOrigin: '50% 90%', transform: [{ translateY: by(-height * 0.022) }, { scale: by(1.014, 1) }] }}
    />
  );
}
