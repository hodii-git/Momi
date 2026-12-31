// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import { useFoot } from './foot';

/** The background from the design: white at the top, a touch of mint below, soft clouds along the bottom. */
export const Sky: React.FC = () => {
  useFoot('sky');
  return (
  <View style={StyleSheet.absoluteFill} pointerEvents="none">
    <LinearGradient colors={['#FAFEFF', '#FAFEFF', '#EAFBFC']} locations={[0, 0.55, 1]} style={StyleSheet.absoluteFill} />
    <Svg width="100%" height={90} viewBox="0 0 390 90" preserveAspectRatio="none" style={styles.clouds}>
      <Path d="M0 90V42C24 20 58 24 74 44C96 30 128 38 138 58C176 46 212 62 232 70C262 44 300 40 320 56C340 24 374 26 390 40V90Z" fill="#D9F7FA" opacity={0.65} />
    </Svg>
  </View>
  );
};

const styles = StyleSheet.create({ clouds: { position: 'absolute', bottom: 0, left: 0 } });
