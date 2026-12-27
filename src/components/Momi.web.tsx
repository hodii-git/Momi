import React from 'react';
import { View } from 'react-native';
import { STILLS, Mood } from './stills';

export type { Mood };

// Browser preview of the native version
export const Momi: React.FC<{ mood: Mood; size: number; live?: boolean }> = ({ mood, size, live }) => {
  const width = size * 1.2;
  const height = (width * 660) / 760;
  const still: any = STILLS[mood];
  return (
    <View pointerEvents="none" style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      {live
        ? React.createElement('iframe', { src: `/momi.html#${mood}`, key: mood, style: { border: 0, width, height, background: 'transparent' } })
        : React.createElement('img', { src: typeof still === 'string' ? still : still.uri, style: { width, height } })}
    </View>
  );
};
