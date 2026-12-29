// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
import React, { useEffect, useState } from 'react';
import { Keyboard, ScrollView, StyleSheet, View } from 'react-native';
import { CloudFooter } from './Common';
import { Fade } from './Fade';
import { Sky } from './Sky';

/**
 * Header, scrolling middle and a footer that stays put. Every main button goes in the footer,
 * so it sits in the same place on every screen and does not move for the keyboard.
 */
export function Page({ top, footer, children, scroll = true, clouds, center, plain, footerStyle }: {
  top?: React.ReactNode; footer?: React.ReactNode; children: React.ReactNode; scroll?: boolean; clouds?: boolean; center?: boolean;
  /** A clean background without the drifting blobs, as on the first onboarding screens */
  plain?: boolean; footerStyle?: any;
}) {
  // Lets a field near the bottom be scrolled above the keyboard
  const [keyboard, setKeyboard] = useState(0);
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', (e) => setKeyboard(e.endCoordinates.height));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboard(0));
    return () => { show.remove(); hide.remove(); };
  }, []);
  return (
    <View style={[styles.screen, plain && { backgroundColor: '#FAFEFF' }]}>
      {!clouds && !plain && <Sky />}
      {clouds && <View style={styles.clouds} pointerEvents="none"><CloudFooter /></View>}
      {!!top && <><View style={{ zIndex: 2, backgroundColor: '#FAFEFF' }}>{top}</View><Fade edge="top" /></>}
      {scroll ? (
        <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.content, center && { flexGrow: 1, justifyContent: 'center' }, !!top && { paddingTop: 14 }, { paddingBottom: 16 + keyboard * 0.6 }]}>
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.content, { flex: 1 }, !!top && { paddingTop: 30 }]}>{children}</View>
      )}
      {!!footer && <View style={[styles.footer, footerStyle]}>{footer}</View>}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#FAFEFF' },
  content: { paddingHorizontal: 20, gap: 14 },
  footer: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 22, gap: 10 },
  clouds: { position: 'absolute', left: 0, right: 0, bottom: 0 },
});
