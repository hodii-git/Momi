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

/** The moods a person can pick as their profile picture. The last one is earned with a streak. */
export const PICTURES: Mood[] = ['idle', 'hi', 'happy', 'great', 'clap', 'talk', 'wink', 'wow', 'sleep', 'sad', 'moody', 'congrats'];
export const picture = (id: string): Mood => (PICTURES.includes(id as Mood) ? (id as Mood) : 'idle');
