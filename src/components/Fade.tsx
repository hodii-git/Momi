// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
import React from 'react';
import { View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

/** The one background colour, so the status bar, header, page and tab bar all match. */
export const BG = '#FAFEFF';

/**
 * A soft edge where the page slides under a fixed bar. Place it as a sibling right after a header,
 * or right before a bottom bar: it takes no room and never covers the bar itself.
 */
export const Fade = ({ edge, height = 26, color }: { edge: 'top' | 'bottom'; height?: number; /** For a top edge on a page of another colour */ color?: string }) => (
  <View pointerEvents="none" style={[{ height, zIndex: 2 }, edge === 'top' ? { marginTop: -1, marginBottom: 1 - height } : { marginTop: -height }]}>
    <LinearGradient style={{ flex: 1 }}
      colors={edge === 'top' ? (color ? [color, `${color}D1`, `${color}00`] : [BG, 'rgba(244,252,252,0.82)', 'rgba(244,252,252,0)']) : ['rgba(244,252,252,0)', 'rgba(244,252,252,0.82)', BG, BG]}
      locations={edge === 'top' ? undefined : [0, 0.6, 0.9, 1]} />
  </View>
);
