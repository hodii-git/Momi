import React from 'react';
import { Image, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Text } from './Text';
import { Press, Rise } from './Motion';
import { ZenBear } from './ZenBear';

/** Every number below is measured in the pixels of the owner's design; X, Y and U turn them into screen units. */
const ICONS = {
  meditation: { art: require('../../assets/focus-lotus.webp'), w: 41, h: 30.6 },
  pomodoro: { art: require('../../assets/focus-tomato.webp'), w: 43.4, h: 37.8 },
  monk: { art: require('../../assets/focus-lock.webp'), w: 29.4, h: 34.2 },
  goals: { art: require('../../assets/focus-target.webp'), w: 37.2, h: 35 },
};
const CARDS = [
  { key: 'meditation', name: 'Meditation', sub: 'Calm your mind', top: 269.5 },
  { key: 'pomodoro', name: 'Pomodoro', sub: 'Focus in cycles', top: 327.5 },
  { key: 'monk', name: 'Monk Mode', sub: 'Block distractions', top: 385.5 },
  { key: 'goals', name: 'Focus Goals', sub: 'Set & achieve goals', top: 443.5 },
] as const;
/** Where the page begins in the design, just above the motto. */
const TOP = 86;
export type FocusCard = keyof typeof ICONS;

/** The first screenful of Focus, laid out as the design is. */
export function FocusHero({ width, height, onOpen }: { width: number; height: number; onOpen: (card: FocusCard) => void }) {
  const U = width / 255;
  const X = (v: number) => (v - 40) * U;
  const Y = (v: number) => ((v - TOP) * height) / (516 - TOP);
  const tall475 = (475 * height) / (516 - TOP);
  const line = (center: number, size: number, color: string, weight: '600' | '900', text: string) => (
    <Text style={{ position: 'absolute', left: 0, right: 0, top: Y(center) - size * U * 0.65, textAlign: 'center', fontSize: size * U, lineHeight: size * U * 1.3, fontWeight: weight, color }}>{text}</Text>
  );
  return (
    <View style={{ width, height, overflow: 'hidden' }}>
      <Image source={require('../../assets/focus-page.webp')} style={{ position: 'absolute', top: Y(38), width, height: tall475 }} resizeMode="stretch" />
      {/* Melts into the header, so there is no edge between them */}
      <LinearGradient colors={['#EFFBFE', 'rgba(239,251,254,0)']} style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 40 }} pointerEvents="none" />
      {line(97.5, 11.8, '#1B2A5E', '600', 'Be present. Do more.')}
      <ZenBear left={X(44)} top={Y(104)} width={246 * U} height={(164 * height) / (516 - TOP)} />
      {CARDS.map((c, i) => {
        const icon = ICONS[c.key];
        const tall = (51 * height) / (516 - TOP);
        return (
          <View key={c.key} style={{ position: 'absolute', left: X(52.5), top: Y(c.top), width: 229.5 * U, height: tall }}>
            <Rise delay={60 + i * 60}>
              <Press accessibilityLabel={c.name} onPress={() => onOpen(c.key)} style={{ height: tall, borderRadius: 16 * U, backgroundColor: 'rgba(255,255,255,0.93)', borderWidth: 1, borderColor: '#FFFFFF', boxShadow: '0px 4px 14px rgba(60,150,200,0.13)' }}>
                <Image source={icon.art} style={{ position: 'absolute', left: (88.5 - 52.5 - icon.w / 2) * U, top: (tall - icon.h * U) / 2, width: icon.w * U, height: icon.h * U }} resizeMode="contain" />
                <View style={{ position: 'absolute', left: (126.5 - 52.5) * U, top: 0, bottom: 0, justifyContent: 'center' }}>
                  <Text style={{ fontSize: 13.2 * U, lineHeight: 16.5 * U, fontWeight: '800', color: '#0B1F5C' }}>{c.name}</Text>
                  <Text style={{ fontSize: 9.5 * U, lineHeight: 13 * U, fontWeight: '600', color: '#27356B' }}>{c.sub}</Text>
                </View>
                <Ionicons name="chevron-forward" size={18 * U} color="#0B1F5C" style={{ position: 'absolute', right: (282 - 261 - 9) * U, top: (tall - 18 * U) / 2 }} />
              </Press>
            </Rise>
          </View>
        );
      })}
    </View>
  );
}
