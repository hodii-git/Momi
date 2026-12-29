// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
import React from 'react';
import { Momi, Mood } from './Momi';

export type CharacterType =
  | 'mamaMomi' | 'togetherDuo' | 'refereeBear' | 'panda' | 'peacock' | 'octopus' | 'sloth' | 'polarBear' | 'monkey' | 'fox' | 'locked';

const MOOD_FOR: Record<CharacterType, Mood> = {
  mamaMomi: 'hi', togetherDuo: 'clap', refereeBear: 'great', panda: 'happy', peacock: 'wow', octopus: 'clap',
  polarBear: 'talk', monkey: 'wink', sloth: 'sleep', fox: 'moody', locked: 'idle',
};

/** Every character in the app is the live Momi. */
export const CharacterAvatar: React.FC<{ type: CharacterType; size?: number; mood?: Mood; showPhone?: boolean; cloudHalo?: boolean; crown?: boolean; interactive?: boolean }> =
  ({ type, size = 140, mood }) => <Momi mood={mood ?? MOOD_FOR[type]} size={size} />;
