// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
import React from 'react';
import { View } from 'react-native';
import type { Avatar, Mood } from './avatars';

export type { Mood };

// Browser preview of the native version
const Rig = ({ hash, width, height }: { hash: string; width: number; height: number }) => (
  <View pointerEvents="none" style={{ width, height }}>
    {React.createElement('iframe', { src: `/momi.html#${hash}`, key: hash, style: { border: 0, width, height, background: 'transparent' } })}
  </View>
);
export const Momi = ({ mood, size }: { mood: Avatar; size: number }) => (
  <View pointerEvents="none" style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    <Rig hash={mood} width={size * 1.2} height={(size * 1.2 * 660) / 760} />
  </View>
);
export const MomiGrid = ({ moods, cols, width, cell }: { moods: Avatar[]; cols: number; width: number; cell: number }) => (
  <Rig hash={`grid:${cols}:${moods.join(',')}`} width={width} height={Math.ceil(moods.length / cols) * cell} />
);
