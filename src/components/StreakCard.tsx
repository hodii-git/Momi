// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { Text } from './Text';
import { ShareButton, type Card } from './ShareCard';

/** The streak card from the design: flame, count, and an orange bar filling towards seven days. */
export function StreakCard({ streak, children, share }: { streak: number; children?: React.ReactNode; share?: Card }) {
  const fill = useRef(new Animated.Value(0)).current;
  const flame = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(fill, { toValue: Math.min(7, streak) / 7, duration: 900, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start(); }, [streak]);
  useEffect(() => {
    const to = (toValue: number) => Animated.timing(flame, { toValue, duration: 650, easing: Easing.inOut(Easing.sin), useNativeDriver: true });
    const a = Animated.loop(Animated.sequence([to(1), to(0)]));
    a.start();
    return () => a.stop();
  }, []);
  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <Animated.Text style={[styles.flame, { transform: [{ scale: flame.interpolate({ inputRange: [0, 1], outputRange: [1, 1.14] }) }] }]}>🔥</Animated.Text>
        <Text style={[styles.title, { flex: 1 }]}>{streak} Day Streak</Text>
        {!!share && streak > 0 && <ShareButton card={share} light />}
      </View>
      <View style={styles.track}><Animated.View style={[styles.fill, { width: fill.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }]} /></View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#FFF1DC', borderRadius: 20, paddingHorizontal: 18, paddingVertical: 14, gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  flame: { fontSize: 26 },
  title: { fontSize: 19, fontWeight: '900', color: '#6B3305' },
  track: { height: 12, borderRadius: 999, backgroundColor: '#FFDFA8', overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 999, backgroundColor: '#FFB52E' },
});
