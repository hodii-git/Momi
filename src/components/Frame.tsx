import React from 'react';
import { View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export const DESIGN_WIDTH = 390;

/** Lays the app out 390 wide and scales it to the phone, so every screen keeps the same proportions. */
export const Frame: React.FC<{ children: React.ReactNode; clear?: boolean }> = ({ children, clear }) => {
  const { width, height } = useWindowDimensions();
  const inset = useSafeAreaInsets();
  const scale = width / DESIGN_WIDTH;
  const h = (height - inset.top - inset.bottom) / scale;
  return (
    <View style={{ flex: 1, backgroundColor: clear ? 'transparent' : '#E6F7F7', paddingTop: inset.top, paddingBottom: inset.bottom, overflow: 'hidden' }}>
      <View style={{ width: DESIGN_WIDTH, height: h, transformOrigin: 'top left', transform: [{ scale }] }}>{children}</View>
    </View>
  );
};
