// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
import React, { useRef } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFootColor, useHeadColor } from './foot';

export const DESIGN_WIDTH = 390;

/** Lays the app out 390 wide and scales it to the phone, so every screen keeps the same proportions. */
export const Frame: React.FC<{ children: React.ReactNode; clear?: boolean }> = ({ children, clear }) => {
  const { width, height } = useWindowDimensions();
  const inset = useSafeAreaInsets();
  const scale = width / DESIGN_WIDTH;
  const foot = useFootColor();
  const head = useHeadColor();
  // The tallest the window has been, so the keyboard never pushes footers around
  const tallest = useRef({ width, height });
  if (tallest.current.width !== width || height > tallest.current.height) tallest.current = { width, height };
  const h = (tallest.current.height - inset.top - inset.bottom) / scale;
  return (
    <View style={{ flex: 1, backgroundColor: clear ? 'transparent' : '#FAFEFF', paddingTop: inset.top, paddingBottom: inset.bottom, overflow: 'hidden' }}>
      <View style={{ width: DESIGN_WIDTH, height: h, transformOrigin: 'top left', transform: [{ scale }] }}>{children}</View>
      {head && !clear && <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: inset.top, backgroundColor: head }} />}
      {foot && !clear && <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: inset.bottom, backgroundColor: foot }} />}
    </View>
  );
};
