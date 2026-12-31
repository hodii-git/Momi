import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';

/** The pale bubbles behind the Focus page's heading, placed as in the owner's design (390 wide). */
export const Bubbles = () => (
  <View style={s.top} pointerEvents="none">
    <Svg width="100%" height={200} viewBox="0 0 390 200" preserveAspectRatio="xMidYMin slice">
      <Circle cx={4} cy={129} r={33} fill="#7FE3EC" opacity={0.34} />
      <Circle cx={30} cy={96} r={9} fill="#7FE3EC" opacity={0.18} />
      <Circle cx={352} cy={84} r={30} fill="#7FE3EC" opacity={0.16} />
      <Circle cx={386} cy={140} r={22} fill="#7FE3EC" opacity={0.22} />
    </Svg>
  </View>
);

/** The wave above the tab bar. It fades out as it reaches the bar. */
export const FocusWave = () => (
  <View style={s.bottom} pointerEvents="none">
    <Svg width="100%" height={72} viewBox="0 0 390 72" preserveAspectRatio="none">
      <Defs>
        <LinearGradient id="far" x1="0" y1="0" x2="0" y2="72" gradientUnits="userSpaceOnUse">
          <Stop offset="0.35" stopColor="#B5ECF3" stopOpacity={0.95} />
          <Stop offset="1" stopColor="#B5ECF3" stopOpacity={0} />
        </LinearGradient>
        <LinearGradient id="near" x1="0" y1="0" x2="0" y2="72" gradientUnits="userSpaceOnUse">
          <Stop offset="0.35" stopColor="#74D9E4" stopOpacity={0.95} />
          <Stop offset="1" stopColor="#74D9E4" stopOpacity={0} />
        </LinearGradient>
      </Defs>
      <Path d="M0 34C30 24 70 30 130 40C200 52 255 46 300 32C335 21 365 10 390 8V72H0Z" fill="url(#far)" />
      <Path d="M24 72C36 30 66 14 96 22C122 29 128 50 160 56C176 59 190 66 200 72Z" fill="url(#near)" />
    </Svg>
  </View>
);

const s = StyleSheet.create({
  top: { position: 'absolute', left: -20, right: -20, top: 0 },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0 },
});
