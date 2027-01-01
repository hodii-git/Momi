import React from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { Press } from './Motion';

/** A Focus tile: one big icon on the same pale-cyan glass as the design's cards (colours taken from them). U is one design pixel, `tall` the height. */
export function FocusRow({ U, tall, icon, label, onPress }: { U: number; tall: number; icon: React.ReactNode; label: string; onPress: () => void }) {
  return (
    <Press accessibilityLabel={label} onPress={onPress} style={{ flex: 1, height: tall, borderRadius: 20 * U, overflow: 'hidden', borderWidth: 1.5, borderColor: '#FFFFFF', boxShadow: '0px 4px 14px rgba(60,150,200,0.13)' }}>
      <LinearGradient colors={['#F1FCFF', '#E3FAFD', '#BBF5F8', '#A8EEF2']} locations={[0, 0.3, 0.75, 1]} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        {icon}
      </LinearGradient>
    </Press>
  );
}
