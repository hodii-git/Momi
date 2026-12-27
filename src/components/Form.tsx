import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Text } from './Text';
import { BackButton, TealButton, COLORS } from './Common';
import { Page } from './Page';
import { useMomi } from '../context/MomiContext';

/** An editable copy of saved values, and whether it differs from them. */
export function useDraft<T>(saved: T) {
  const [draft, setDraft] = useState<T>(saved);
  return [draft, setDraft, JSON.stringify(draft) !== JSON.stringify(saved)] as const;
}

export const Title = ({ children }: { children: React.ReactNode }) => (
  <Text style={{ fontSize: 24, fontWeight: '900', color: COLORS.navy, textAlign: 'center' }}>{children}</Text>
);

/**
 * A settings screen with a Save button. Untouched, the button is greyed out at the end of the content.
 * Once something changes it pins to the bottom of the screen, and leaving asks what to do.
 */
export function FormPage({ title, dirty, valid = true, onSave, children, label = 'Save changes', scroll = true }: {
  title: string; dirty: boolean; valid?: boolean; onSave: (stay?: boolean) => void; children: React.ReactNode; label?: string; scroll?: boolean;
}) {
  const { guard } = useMomi();
  // Kept current on every render so "Save changes" in the leave popup saves what is on screen
  guard.current = dirty ? { valid, save: onSave } : null;
  useEffect(() => () => { guard.current = null; }, []);
  const button = <TealButton label={label} disabled={!dirty || !valid} onPress={() => onSave()} />;
  return (
    <Page scroll={scroll} top={<View style={{ paddingHorizontal: 20, paddingTop: 8, gap: 4 }}><BackButton fallback={6} /><Title>{title}</Title><View style={{ height: 10 }} /></View>}
      footer={dirty || !scroll ? button : undefined}>
      {children}
      {!dirty && scroll && button}
    </Page>
  );
}
