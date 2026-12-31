// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
/** The one card shown wherever there is nothing to list yet. Each place passes its own words and character. */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Text } from './Text';
import { Momi } from './Momi';
import { Press, Rise } from './Motion';
import type { Avatar } from './avatars';

export function EmptyState({ title, text, mood = 'hi', action, onAction }: { title: string; text?: string; mood?: Avatar; action?: string; onAction?: () => void }) {
  return (
    <Rise style={s.card}>
      <LinearGradient colors={['#E3FAFC', '#FFFFFF']} style={StyleSheet.absoluteFill} />
      <View style={s.halo}><Momi mood={mood} size={92} /></View>
      <Text style={s.title}>{title}</Text>
      {!!text && <Text style={s.text}>{text}</Text>}
      {!!action && (
        <Press accessibilityRole="button" accessibilityLabel={action} onPress={onAction} style={s.button}><Text style={s.action}>{action}</Text></Press>
      )}
    </Rise>
  );
}

const s = StyleSheet.create({
  card: { alignSelf: 'stretch', alignItems: 'center', gap: 8, paddingHorizontal: 22, paddingVertical: 24, borderRadius: 24, overflow: 'hidden', borderWidth: 1, borderColor: '#DCF1F5', backgroundColor: '#FFFFFF', boxShadow: '0px 10px 26px rgba(20,150,170,0.12)' },
  halo: { width: 124, height: 124, borderRadius: 62, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', boxShadow: '0px 6px 16px rgba(1,183,194,0.18)' },
  title: { marginTop: 4, fontSize: 18, fontWeight: '900', color: '#0C1A4B', textAlign: 'center' },
  text: { fontSize: 14, lineHeight: 20, color: '#5C6890', textAlign: 'center' },
  button: { marginTop: 6, backgroundColor: '#01B7C2', borderRadius: 999, paddingHorizontal: 22, paddingVertical: 11 },
  action: { color: '#FFFFFF', fontSize: 14, fontWeight: '900' },
});
