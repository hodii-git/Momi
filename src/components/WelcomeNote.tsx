// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
/** Alex's note, shown the first time someone reaches Home. No X and no tap-outside: it closes after ten seconds, on the button. */
import React, { useEffect, useState } from 'react';
import { AppState, Modal, ScrollView, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Text } from './Text';
import { Frame } from './Frame';
import { Momi } from './Momi';
import { Press, Rise } from './Motion';

const INK = '#0C1A4B', SOFT = '#35436C', WAIT = 10;
// Kept outside the component, so a trip to Feedback and back does not start the count again
let seen = 0;

export function WelcomeNote({ onDone, onFeedback }: { onDone: () => void; onFeedback: () => void }) {
  const [left, setLeft] = useState(WAIT - seen);
  useEffect(() => {
    const timer = setInterval(() => {
      if (AppState.currentState !== 'active' || seen >= WAIT) return;
      seen += 1;
      setLeft(WAIT - seen);
    }, 1000);
    return () => clearInterval(timer);
  }, []);
  const ready = left <= 0;

  return (
    <Modal transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={() => {}}>
      <View style={s.shade}>
        <Frame clear>
          <View style={s.center}>
            <Rise style={s.card}>
              <LinearGradient colors={['#1B2A6B', '#0A6E8C', '#05BFC9']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.top}>
                <View style={s.pill}><Text style={s.pillText}>STILL BEING BUILT 🛠️</Text></View>
                <Text style={s.title}>Please read this</Text>
                <View style={s.momi}><Momi mood="hi" size={118} /></View>
              </LinearGradient>
              <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={s.body} persistentScrollbar>
                <Text style={s.hello}>Hi, I’m Alex 👋</Text>
                <Text style={s.text}>I’m a solo developer, and I built Momi to help myself.</Text>
                <Text style={s.text}>Then I shared it with my friends. They really liked it and started saying “it would be nice if it did this and that”. One thing led to another, and now I’m sharing it with anyone who might want it too.</Text>
                <Text style={s.text}>It’s still being built. I keep adding things and fixing bugs, so it might still act up, or even crash once in a while.</Text>
                <Text style={s.text}>
                  I really want to hear from you when it does, or when you have an idea. Just open{' '}
                  <Text accessibilityRole="link" onPress={onFeedback} style={s.link}>Feedback</Text>
                  . It’s always there under your Profile tab.
                </Text>
                <Text style={s.text}>I’m so happy you downloaded it. I hope it helps you, and I hope you have a good time using it. ❤️</Text>
                <Text style={s.sign}>Alex</Text>
              </ScrollView>
              <View style={s.foot}>
                <View style={s.track}><View style={[s.fill, { width: `${((WAIT - Math.max(0, left)) / WAIT) * 100}%` }]} /></View>
                <Press accessibilityRole="button" accessibilityState={{ disabled: !ready }} disabled={!ready} onPress={onDone} style={[s.button, !ready && s.off]}>
                  <Text style={[s.buttonText, !ready && { color: '#8A9BA8' }]}>{ready ? 'Yes, I understand' : `Yes, I understand (${left})`}</Text>
                </Press>
              </View>
            </Rise>
          </View>
        </Frame>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  shade: { flex: 1, backgroundColor: 'rgba(20,33,61,0.6)' },
  center: { flex: 1, justifyContent: 'center', paddingHorizontal: 18, paddingVertical: 24 },
  card: { flexShrink: 1, backgroundColor: '#FFFFFF', borderRadius: 30, overflow: 'hidden' },
  top: { height: 132, padding: 20, justifyContent: 'space-between' },
  pill: { alignSelf: 'flex-start', backgroundColor: '#FFD25A', borderRadius: 999, paddingHorizontal: 11, paddingVertical: 5 },
  pillText: { fontSize: 11.5, fontWeight: '900', color: '#4A2E00', letterSpacing: 0.6 },
  title: { fontSize: 26, fontWeight: '900', color: '#FFFFFF' },
  momi: { position: 'absolute', right: 2, bottom: -6 },
  body: { paddingHorizontal: 22, paddingTop: 18, paddingBottom: 8, gap: 10 },
  hello: { fontSize: 19, fontWeight: '900', color: INK },
  text: { fontSize: 15, lineHeight: 22, fontWeight: '500', color: SOFT },
  link: { color: '#0089D6', fontWeight: '900', textDecorationLine: 'underline' },
  sign: { fontSize: 17, fontWeight: '900', fontStyle: 'italic', color: INK },
  foot: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 20, gap: 12 },
  track: { height: 6, borderRadius: 3, backgroundColor: '#EAF2F4', overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: '#05C3D1' },
  button: { height: 54, borderRadius: 27, backgroundColor: '#05C3D1', alignItems: 'center', justifyContent: 'center' },
  off: { backgroundColor: '#D5E3E7' },
  buttonText: { fontSize: 16.5, fontWeight: '900', color: '#FFFFFF' },
});
