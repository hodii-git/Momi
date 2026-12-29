// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';

/** 0 to 1 and back, for gentle idle movement. */
export function useSway(ms: number) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const to = (toValue: number) => Animated.timing(v, { toValue, duration: ms, easing: Easing.inOut(Easing.sin), useNativeDriver: true });
    const a = Animated.loop(Animated.sequence([to(1), to(0)]));
    a.start();
    return () => a.stop();
  }, []);
  return v;
}

/** The soft teal clouds behind Momi on the welcome screen, with the white mist in front of her feet. */
export function HeroClouds({ scale = 1 }: { scale?: number }) {
  const v = useSway(4200);
  const x = v.interpolate({ inputRange: [0, 1], outputRange: [-5, 5] });
  return (
    <Animated.View style={[styles.clouds, { bottom: -44 * scale - 115 * (1 - scale), transform: [{ translateX: x }, { scaleY: scale }] }]} pointerEvents="none">
      <Svg width={430} height={230} viewBox="0 0 430 230">
        <Defs>
          <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#A9F1F6" />
            <Stop offset="0.5" stopColor="#86F0EE" />
            <Stop offset="0.82" stopColor="#A6F3F4" />
            <Stop offset="1" stopColor="#D9FBFD" stopOpacity="0" />
          </LinearGradient>
        </Defs>
        <Path d="M0,230 V112 C8,84 30,72 52,78 C50,36 112,18 140,54 C160,38 196,48 200,82 L232,96 C236,60 282,38 312,66 C340,44 386,62 384,100 C410,96 430,112 430,140 V230 Z" fill="url(#sky)" />
      </Svg>
    </Animated.View>
  );
}

export function HeroMist() {
  const v = useSway(5200);
  const x = v.interpolate({ inputRange: [0, 1], outputRange: [6, -6] });
  return (
    <Animated.View style={[styles.mist, { transform: [{ translateX: x }] }]} pointerEvents="none">
      <Svg width={430} height={110} viewBox="0 0 430 110">
        <Defs>
          <RadialGradient id="mist" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor="#F7FEFF" />
            <Stop offset="0.6" stopColor="#F7FEFF" stopOpacity="0.92" />
            <Stop offset="1" stopColor="#F7FEFF" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Ellipse cx="215" cy="78" rx="190" ry="34" fill="url(#mist)" />
        <Ellipse cx="80" cy="60" rx="100" ry="38" fill="url(#mist)" />
        <Ellipse cx="355" cy="64" rx="96" ry="36" fill="url(#mist)" />
      </Svg>
    </Animated.View>
  );
}

/** The little yellow and coral strokes around Momi's head. */
export function Sparks() {
  const v = useSway(900);
  const scale = v.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1.08] });
  return (
    <>
      <Animated.View style={[styles.sparkLeft, { transform: [{ scale }] }]} pointerEvents="none">
        <Svg width={52} height={76} viewBox="0 0 52 76">
          <Path d="M14 8L38 32" stroke="#FFD21F" strokeWidth={12} strokeLinecap="round" />
          <Path d="M8 63L30 60" stroke="#FFD21F" strokeWidth={12} strokeLinecap="round" />
        </Svg>
      </Animated.View>
      <Animated.View style={[styles.sparkRight, { transform: [{ scale }] }]} pointerEvents="none">
        <Svg width={28} height={30} viewBox="0 0 28 30">
          <Path d="M7 23L20 7" stroke="#FF8577" strokeWidth={11} strokeLinecap="round" />
        </Svg>
      </Animated.View>
    </>
  );
}

export function Check({ size = 26 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx={12} cy={12} r={12} fill="#03C3CE" />
      <Path d="M6.8 12.4l3.4 3.3 6.8-7" stroke="#FFF" strokeWidth={2.6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export const Chevron = () => (
  <Svg width={14} height={22} viewBox="0 0 14 22">
    <Path d="M3 3l8 8-8 8" stroke="#08AFC0" strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const styles = StyleSheet.create({
  clouds: { position: 'absolute', bottom: -44, alignSelf: 'center' },
  mist: { position: 'absolute', bottom: -62, alignSelf: 'center' },
  sparkLeft: { position: 'absolute', left: 50, top: '14%' },
  sparkRight: { position: 'absolute', right: 56, top: '16%' },
});
