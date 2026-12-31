// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
/** Numbers as coloured tiles, two across. A last one on its own takes the full width. */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from './Text';

export type Stat = [icon: keyof typeof Ionicons.glyphMap, label: string, value: string];

const TINTS = [['#E5F9FA', '#00949F'], ['#FFF1E2', '#D9700A'], ['#F0ECFF', '#6A4FD8'], ['#FFEAF0', '#D93A6A']] as const;

export function StatTiles({ items }: { items: Stat[] }) {
  return (
    <View style={s.grid}>
      {items.map(([icon, label, value], i) => {
        const [bg, ink] = TINTS[i % TINTS.length];
        return (
          <View key={label} style={[s.tile, { backgroundColor: bg }]} accessible accessibilityLabel={`${label}: ${value}`}>
            <View style={s.icon}><Ionicons name={icon} size={18} color={ink} /></View>
            <Text style={s.value} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
            <Text style={[s.label, { color: ink }]}>{label}</Text>
          </View>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: { flexGrow: 1, flexBasis: '45%', borderRadius: 20, padding: 14, gap: 3 },
  icon: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  value: { fontSize: 24, fontWeight: '900', color: '#0C1A4B' },
  label: { fontSize: 12.5, fontWeight: '800' },
});
