// Plan and rules: BUILD_PLAN.md at the repository root (P5-04). The store's real rating, or nothing at all.
import React, { useEffect, useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from './Text';
import { Press, Rise } from './Motion';
import { storeRating, type StoreRating as Rating } from '../api';

const STORE = 'com.hodii.momi';
const open = () => Linking.openURL(`market://details?id=${STORE}`).catch(() => Linking.openURL(`https://play.google.com/store/apps/details?id=${STORE}`)).catch(() => {});

export function StoreRating() {
  const [rating, setRating] = useState<Rating | null>(null);
  useEffect(() => {
    let current = true;
    storeRating().then((r) => current && setRating(r)).catch(() => {});
    return () => { current = false; };
  }, []);
  if (!rating) return null;
  return (
    <Rise>
      <Press accessibilityRole="button" accessibilityLabel={`Rated ${rating.average.toFixed(1)} out of 5 on Google Play. Rate Momi`} onPress={open} style={s.card}>
        <Text style={s.big}>{rating.average.toFixed(1)}</Text>
        <View style={{ flex: 1, gap: 3 }}>
          <View style={{ flexDirection: 'row', gap: 2 }}>
            {[1, 2, 3, 4, 5].map((i) => <Ionicons key={i} size={19} color="#FFB30F" name={rating.average >= i - 0.25 ? 'star' : rating.average >= i - 0.75 ? 'star-half' : 'star-outline'} />)}
          </View>
          <Text style={s.small}>{`${rating.count.toLocaleString('en')} ${rating.count === 1 ? 'rating' : 'ratings'} on Google Play`}</Text>
        </View>
        <Text style={s.rate}>Rate Momi ›</Text>
      </Press>
    </Rise>
  );
}

const s = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: '#FFFFFF', borderRadius: 24, paddingHorizontal: 18, paddingVertical: 14, boxShadow: '0px 6px 18px rgba(20,150,170,0.08)' },
  big: { fontSize: 32, fontWeight: '900', color: '#0C1A4B' },
  small: { fontSize: 12.5, fontWeight: '600', color: '#35436C' },
  rate: { fontSize: 13.5, fontWeight: '800', color: '#009D9D' },
});
