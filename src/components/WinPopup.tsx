// Plan and rules: BUILD_PLAN.md at the repository root (P5-05). Read it before changing this file.
/** A new streak day or badge, celebrated full screen when the app is opened: glitter, a cheering character and a win sound. */
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Modal, StyleSheet, View, useWindowDimensions } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createAudioPlayer } from 'expo-audio';
import { Ionicons } from '@expo/vector-icons';
import { Text } from './Text';
import { Frame } from './Frame';
import { Press, Rise } from './Motion';
import { TealButton } from './Common';
import { CARD, ShareCardArt, Still, type Card } from './ShareCard';
import { useWinCards } from './WinCards';
import { useMomi } from '../context/MomiContext';
import { shareCard } from '../share';
import { keyAgo } from '../history';

const KEY = 'momi.winsSeen';
const COLORS = ['#FFE45C', '#7CF2E4', '#FFFFFF', '#FF9EC4', '#B9A4FF'];

function Glitter() {
  const { width, height } = useWindowDimensions();
  const fall = useRef(Array.from({ length: 50 }, () => new Animated.Value(0))).current;
  useEffect(() => {
    const all = fall.map((v, i) => Animated.sequence([
      Animated.delay((i * 97) % 1800),
      Animated.loop(Animated.timing(v, { toValue: 1, duration: 2200 + (i % 7) * 260, easing: Easing.linear, useNativeDriver: true })),
    ]));
    all.forEach((a) => a.start());
    return () => all.forEach((a) => a.stop());
  }, [fall]);
  return (
    <View style={[StyleSheet.absoluteFill, { pointerEvents: 'none' }]}>
      {fall.map((v, i) => (
        <Animated.View key={i} style={{
          position: 'absolute', top: -20, left: (i * 137.5) % width, width: 6, height: i % 3 ? 11 : 6, borderRadius: 2,
          backgroundColor: COLORS[i % COLORS.length],
          transform: [
            { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, height + 40] }) },
            { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', i % 2 ? '720deg' : '-540deg'] }) },
          ],
        }} />
      ))}
    </View>
  );
}

function Celebrate({ card, onClose }: { card: Card; onClose: () => void }) {
  const { state, showToast } = useMomi();
  const { width, height } = useWindowDimensions();
  const shot = useRef<React.ComponentRef<typeof View>>(null);
  const scale = Math.min((width - 32) / CARD.width, (height - 240) / CARD.height);
  const name = String(state.answers.name || '').trim().split(' ')[0];
  useEffect(() => {
    const player = createAudioPlayer(require('../../assets/sounds/win.wav'));
    player.play();
    return () => player.remove();
  }, []);
  const send = () => shareCard(shot).catch((e) => showToast((e as Error).message || 'Could not share the card'));
  return (
    <Modal transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      <View style={s.back}>
        <Frame clear>
          <View style={s.page}>
            <Still ref={shot} card={card} mood="hooray" name={name} />
            <Press accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} style={s.close}><Ionicons name="close" size={26} color="#FFFFFF" /></Press>
            <Rise style={{ alignItems: 'center', gap: 14 }}>
              <Text style={s.head}>Congratulations!</Text>
              <View style={{ width: CARD.width * scale, height: CARD.height * scale, borderRadius: 24, overflow: 'hidden' }}>
                <View style={{ width: CARD.width, height: CARD.height, transformOrigin: 'top left', transform: [{ scale }] }}>
                  <ShareCardArt live card={card} mood="hooray" name={name} />
                </View>
              </View>
            </Rise>
            <TealButton big label="Share" onPress={send} style={{ width: CARD.width * scale }} />
          </View>
        </Frame>
        <Glitter />
      </View>
    </Modal>
  );
}

/** Each win pops up once. Ranks move all the time, so they are not counted as wins. */
export function WinPopup() {
  const cards = useWinCards();
  const [seen, setSeen] = useState<string[] | null>(null);
  useEffect(() => {
    AsyncStorage.getItem(KEY).then((v) => setSeen(v ? JSON.parse(v) : [])).catch(() => setSeen([]));
  }, []);
  if (!seen) return null;
  const id = (key: string) => (key === 'streak' ? `streak:${keyAgo(1)}` : key);
  const next = cards.find((c) => c.card.kind !== 'rank' && !seen.includes(id(c.key)));
  if (!next) return null;
  const close = () => {
    const all = [...seen, id(next.key)].slice(-100);
    setSeen(all);
    AsyncStorage.setItem(KEY, JSON.stringify(all)).catch(() => {});
  };
  return <Celebrate key={id(next.key)} card={next.card} onClose={close} />;
}

const s = StyleSheet.create({
  back: { flex: 1, backgroundColor: 'rgba(8,12,40,0.94)' },
  page: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 },
  close: { position: 'absolute', top: 12, right: 16, zIndex: 2, width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' },
  head: { color: '#FFFFFF', fontSize: 26, fontWeight: '900' },
});
