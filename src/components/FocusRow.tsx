import React from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from './Text';
import { Press } from './Motion';

/** The one card style of the Focus page, measured from the owner's design. U is one design pixel, `tall` the card height. */
export function FocusRow({ U, tall, icon, name, sub, label, onPress }: { U: number; tall: number; icon: React.ReactNode; name: string; sub: string; label?: string; onPress: () => void }) {
  return (
    <Press accessibilityLabel={label ?? name} onPress={onPress} style={{ height: tall, borderRadius: 16 * U, backgroundColor: 'rgba(255,255,255,0.93)', borderWidth: 1, borderColor: '#FFFFFF', boxShadow: '0px 4px 14px rgba(60,150,200,0.13)' }}>
      <View style={{ position: 'absolute', left: 12 * U, width: 48 * U, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>{icon}</View>
      <View style={{ position: 'absolute', left: 74 * U, right: 36 * U, top: 0, bottom: 0, justifyContent: 'center' }}>
        <Text numberOfLines={1} style={{ fontSize: 13.2 * U, lineHeight: 16.5 * U, fontWeight: '800', color: '#0B1F5C' }}>{name}</Text>
        <Text numberOfLines={1} style={{ fontSize: 9.5 * U, lineHeight: 13 * U, fontWeight: '600', color: '#27356B' }}>{sub}</Text>
      </View>
      <Ionicons name="chevron-forward" size={18 * U} color="#0B1F5C" style={{ position: 'absolute', right: 12 * U, top: (tall - 18 * U) / 2 }} />
    </Press>
  );
}
