// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { Text } from './Text';
import { ShareButton, type Card } from './ShareCard';

/** The streak as three cards in a row: the run you are on, your best and the days won. */
export function StreakCard({ streak, children, share }: { streak: number; children?: React.ReactNode; share?: Card }) {
  const flame = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const to = (toValue: number) => Animated.timing(flame, { toValue, duration: 650, easing: Easing.inOut(Easing.sin), useNativeDriver: true });
    const a = Animated.loop(Animated.sequence([to(1), to(0)]));
    a.start();
    return () => a.stop();
  }, []);
  const won = share?.kind === 'streak' ? share : undefined;
  const tiles = [['🔥', streak, 'Day streak'], ['🏆', won?.best ?? streak, 'Best streak'], ['✅', won?.wins ?? 0, 'Days won']] as const;
  return (
    <View style={{ gap: 8 }}>
      <View style={styles.row}>
        {tiles.map(([icon, value, label], i) => (
          <View key={label} style={styles.card} accessible accessibilityLabel={`${label}: ${value}`}>
            <Animated.Text style={[styles.flame, i === 0 && { transform: [{ scale: flame.interpolate({ inputRange: [0, 1], outputRange: [1, 1.14] }) }] }]}>{icon}</Animated.Text>
            <Text style={styles.value}>{value}</Text>
            <Text style={styles.label}>{label}</Text>
          </View>
        ))}
      </View>
      {!!share && streak > 0 && <View style={{ alignSelf: 'center' }}><ShareButton card={share} light /></View>}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8 },
  card: { flex: 1, alignItems: 'center', backgroundColor: '#FFF1DC', borderRadius: 20, paddingVertical: 12, paddingHorizontal: 4, gap: 2 },
  flame: { fontSize: 26 },
  value: { fontSize: 24, fontWeight: '900', color: '#6B3305' },
  label: { fontSize: 11.5, fontWeight: '800', color: '#6B3305', textAlign: 'center' },
});
