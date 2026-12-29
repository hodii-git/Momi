// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
import React, { useState } from 'react';
import { StyleSheet } from 'react-native';
import { Text, TextInput } from './Text';
import { Popup } from './Limits';
import { OutlineButton } from './Common';
import { Press } from './Motion';

export type Ask = { title: string; body: string; action: string; word?: string; then?: Ask; run?: () => void };

/** Our own confirmation. `then` adds a second step; `word` must be typed before the button works. */
export function Confirm({ ask, onClose }: { ask: Ask; onClose: () => void }) {
  const [step, setStep] = useState(ask);
  const [typed, setTyped] = useState('');
  const ok = !step.word || typed.trim().toUpperCase() === step.word;
  const go = () => {
    if (!ok) return;
    if (step.then) { setStep(step.then); setTyped(''); return; }
    onClose();
    step.run?.();
  };
  return (
    <Popup title={step.title} body={step.body} high={!!step.word} onClose={onClose}>
      {!!step.word && (
        <>
          <Text style={styles.hint}>Type {step.word} to confirm</Text>
          <TextInput value={typed} onChangeText={setTyped} autoCapitalize="characters" autoCorrect={false} placeholder={step.word} placeholderTextColor="#C3CDD6" style={styles.input} />
        </>
      )}
      <Press disabled={!ok} onPress={go} style={[styles.danger, !ok && styles.off]}>
        <Text style={[styles.dangerText, !ok && { color: '#8A9BA8' }]}>{step.action}</Text>
      </Press>
      <OutlineButton label="Cancel" onPress={onClose} />
    </Popup>
  );
}

const styles = StyleSheet.create({
  hint: { fontSize: 13, fontWeight: '700', color: '#64748B', textAlign: 'center' },
  input: { borderWidth: 2, borderColor: '#FFD0D0', borderRadius: 16, paddingVertical: 12, textAlign: 'center', fontSize: 20, fontWeight: '900', letterSpacing: 4, color: '#14213D' },
  danger: { borderRadius: 999, paddingVertical: 15, alignItems: 'center', backgroundColor: '#EF4444' },
  off: { backgroundColor: '#D5E3E7' },
  dangerText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
});
