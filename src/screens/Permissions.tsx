// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '../components/Text';
import { Page } from '../components/Page';
import { BackButton, TealButton, SplashDrops } from '../components/Common';
import { Press, Rise } from '../components/Motion';
import { Momi } from '../components/Momi';
import { Check, HeroClouds, HeroMist } from '../components/Decor';
import { Loader } from '../components/Loader';
import { useMomi } from '../context/MomiContext';
import { PERMS, usePermissions } from '../usage';

const ICONS = { usage: 'stats-chart', overlay: 'layers', battery: 'battery-charging', notify: 'notifications' } as const;
/** What Momi says while asking for each one, and the name of the power it gives her. */
const SAY = {
  usage: ['Super sight', 'First, let me see where your minutes go.'],
  overlay: ['Stop hand', 'Now let me step in when your time is up.'],
  battery: ['Night watch', "Let me stay awake, so nothing slips past me."],
  notify: ['Loud voice', 'Last bit of magic: let me give you a nudge.'],
} as const;
const CONFETTI = [['#FF8FB1', -150, -30], ['#FFD21F', -95, -72], ['#05BFC9', -30, -88], ['#FF8577', 45, -80], ['#7BE0C3', 105, -62], ['#FFD21F', 152, -18], ['#05BFC9', -130, 38], ['#FF8FB1', 134, 42]] as const;

function useLoop(ms: number) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const a = Animated.loop(Animated.sequence([
      Animated.timing(v, { toValue: 1, duration: ms, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(v, { toValue: 0, duration: ms, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    a.start();
    return () => a.stop();
  }, []);
  return v;
}

/** The speech card Momi talks from everywhere else, typing each new line. */
function Says({ text }: { text: string }) {
  const [shown, setShown] = useState(0);
  const pop = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(pop, { toValue: 1, friction: 5, tension: 60, useNativeDriver: true }).start();
    const typing = setInterval(() => setShown((n) => Math.min(text.length, n + 1)), 28);
    return () => clearInterval(typing);
  }, []);
  return (
    <Animated.View style={[styles.bubble, { opacity: pop, transform: [{ scale: pop }] }]}>
      <Text style={styles.speech}>{text.slice(0, shown)}<Text style={{ color: 'transparent' }}>{text.slice(shown)}</Text></Text>
      <View style={styles.tail} />
    </Animated.View>
  );
}

/** One power on the trail: locked, up next (beating), or won. */
function Power({ k, state }: { k: keyof typeof ICONS; state: 'locked' | 'now' | 'won' }) {
  const beat = useLoop(700);
  const pop = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (state !== 'won') return;
    pop.setValue(0.4);
    Animated.spring(pop, { toValue: 1, friction: 3, tension: 120, useNativeDriver: true }).start();
  }, [state]);
  const scale = state === 'now' ? beat.interpolate({ inputRange: [0, 1], outputRange: [1, 1.12] }) : pop;
  return (
    <Animated.View style={{ alignItems: 'center', width: 78, transform: [{ scale }] }}>
      <View style={[styles.badge, state === 'now' && styles.badgeNow, state === 'won' && styles.badgeWon]}>
        <Ionicons name={ICONS[k]} size={24} color={state === 'won' ? '#FFFFFF' : state === 'now' ? '#05AFBD' : '#9DB8C2'} />
      </View>
      <View style={styles.mark}>{state === 'won' ? <Check size={20} /> : state === 'locked' ? <View style={styles.lock}><Ionicons name="lock-closed" size={11} color="#FFFFFF" /></View> : null}</View>
      <Text style={[styles.badgeName, state !== 'locked' && { color: '#0C1A4B' }]}>{SAY[k][0]}</Text>
    </Animated.View>
  );
}

/** Confetti thrown out from Momi when a power is won. */
function Burst() {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(v, { toValue: 1, duration: 900, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(); }, []);
  return (
    <View style={styles.burst} pointerEvents="none">
      {CONFETTI.map(([color, x, y], i) => (
        <Animated.View key={i} style={[styles.bit, { backgroundColor: color, opacity: v.interpolate({ inputRange: [0, 0.7, 1], outputRange: [1, 1, 0] }), transform: [
          { translateX: v.interpolate({ inputRange: [0, 1], outputRange: [0, x] }) },
          { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, y] }) },
          { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${i % 2 ? 240 : -240}deg`] }) },
        ] }]} />
      ))}
    </View>
  );
}

export const ScreenPermissions: React.FC = () => {
  const { state, goTo, cheer } = useMomi();
  const { perms, ask } = usePermissions();
  const missing = perms ? PERMS.filter(([k]) => !perms[k]) : [];
  const [at, setAt] = useState<string | null>(null);
  const out = useRef(new Animated.Value(0)).current;
  const done = () => (state.onboarded ? goTo(5, false) : cheer(`All set, ${state.answers.name || 'friend'}. I'll catch you when the scrolling runs long.`, 'refereeBear', () => goTo(13, false)));

  const current = PERMS.find(([k]) => k === at);
  const granted = !!(current && perms?.[current[0]]);

  useEffect(() => { if (perms && at === null && missing.length) setAt(missing[0][0]); }, [perms]);
  // Celebrate, send the card off, then bring on the next one still missing
  useEffect(() => {
    if (!granted) return;
    const t = setTimeout(() => Animated.timing(out, { toValue: 1, duration: 300, easing: Easing.in(Easing.cubic), useNativeDriver: true }).start(() => {
      const next = PERMS.find(([k]) => !perms![k]);
      setAt(next ? next[0] : null);
      out.setValue(0);
    }), 1100);
    return () => clearTimeout(t);
  }, [granted]);
  const finished = !!perms && missing.length === 0 && at === null;
  useEffect(() => {
    if (!finished) return;
    const t = setTimeout(done, 1800);
    return () => clearTimeout(t);
  }, [finished]);

  const name = state.answers.name || 'friend';
  const footer = finished ? <TealButton big label="Continue →" onPress={done} />
    : current ? <TealButton big label="Allow" disabled={granted} onPress={() => ask(current[0])} /> : undefined;
  return (
    <Page clouds plain footerStyle={styles.footer} top={<View style={styles.top}><BackButton fallback={4} /><SplashDrops /></View>} footer={footer}>
      <Rise>
        <Text style={styles.head}>Power up Momi</Text>
        <Text style={styles.sub}>{finished ? 'Every power is on.' : `${missing.length} ${missing.length === 1 ? 'power' : 'powers'} left to unlock.`}</Text>
      </Rise>
      {!perms ? <Loader size={16} /> : (
        <>
          <Rise delay={80} style={styles.trail}>
            <View style={styles.path} />
            {PERMS.map(([k]) => <Power key={k} k={k} state={perms[k] ? 'won' : k === at ? 'now' : 'locked'} />)}
          </Rise>
          <Says key={finished ? 'done' : granted ? `won-${at}` : at ?? ''} text={finished ? `I'm fully powered, ${name}!` : granted ? `Yes! ${SAY[current![0]][0]} unlocked.` : current ? SAY[current[0]][1] : ''} />
          <View style={styles.hero}>
            <HeroClouds scale={0.85} />
            <Momi mood={finished ? 'congrats' : 'happy'} size={190} />
            <HeroMist />
            {(granted || finished) && <Burst key={at ?? 'done'} />}
          </View>
          {current && (
            <Animated.View key={current[0]} style={{ opacity: out.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }), transform: [{ translateX: out.interpolate({ inputRange: [0, 1], outputRange: [0, -400] }) }] }}>
              <Rise>
                <Press onPress={() => !granted && ask(current[0])} style={[styles.card, granted && styles.cardWon]}>
                  <View style={styles.icon}><Ionicons name={ICONS[current[0]]} size={26} color="#05AFBD" /></View>
                  <View style={{ flex: 1 }}><Text style={styles.title}>{current[1]}</Text><Text style={styles.why}>{current[2]}</Text></View>
                  {granted && <Check size={28} />}
                </Press>
              </Rise>
            </Animated.View>
          )}
        </>
      )}
    </Page>
  );
};

const styles = StyleSheet.create({
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingTop: 16, minHeight: 56 },
  footer: { paddingHorizontal: 30, paddingTop: 10, paddingBottom: 56 },
  head: { fontSize: 29, lineHeight: 36, fontWeight: '800', letterSpacing: -0.5, color: '#0C1A4B', textAlign: 'center' },
  sub: { fontSize: 16, lineHeight: 23, fontWeight: '500', color: '#35436C', textAlign: 'center', marginTop: 4 },
  trail: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 2 },
  path: { position: 'absolute', left: 40, right: 40, top: 26, height: 6, borderRadius: 3, backgroundColor: '#D9F3F6' },
  badge: { width: 58, height: 58, borderRadius: 29, backgroundColor: '#FFFFFF', borderWidth: 3, borderColor: '#DDEFF5', alignItems: 'center', justifyContent: 'center' },
  badgeNow: { borderColor: '#14CFE0', backgroundColor: '#E4FAFD', boxShadow: '0px 6px 16px rgba(5,191,201,0.35)' },
  badgeWon: { borderColor: '#FFFFFF', backgroundColor: '#05BFC9', boxShadow: '0px 6px 16px rgba(5,191,201,0.35)' },
  mark: { height: 20, marginTop: -12, alignItems: 'center', justifyContent: 'center' },
  lock: { width: 20, height: 20, borderRadius: 10, backgroundColor: '#B5CBD3', alignItems: 'center', justifyContent: 'center' },
  badgeName: { fontSize: 11.5, fontWeight: '800', color: '#8FA6B2', marginTop: 4 },
  bubble: { backgroundColor: '#FFFFFF', borderRadius: 24, borderWidth: 2, borderColor: '#E8F3F5', paddingVertical: 14, paddingHorizontal: 18 },
  speech: { fontSize: 18, lineHeight: 25, fontWeight: '900', color: '#14213D', textAlign: 'center' },
  tail: { position: 'absolute', bottom: -11, alignSelf: 'center', width: 20, height: 20, backgroundColor: '#FFFFFF', borderRightWidth: 2, borderBottomWidth: 2, borderColor: '#E8F3F5', transform: [{ rotate: '45deg' }] },
  hero: { height: 180, alignItems: 'center', justifyContent: 'flex-end', marginHorizontal: -20 },
  burst: { position: 'absolute', alignSelf: 'center', top: 96 },
  bit: { position: 'absolute', width: 11, height: 11, borderRadius: 3 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: 22, borderWidth: 1.5, borderColor: '#E6F5FA', backgroundColor: '#FFFFFF', boxShadow: '0px 8px 20px rgba(20,150,170,0.07)' },
  cardWon: { borderColor: '#14CFE0', backgroundColor: '#EDFCFE' },
  icon: { width: 50, height: 50, borderRadius: 16, backgroundColor: '#E1F8FB', alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 17, fontWeight: '800', color: '#0C1A4B' },
  why: { fontSize: 13.5, lineHeight: 19, fontWeight: '500', color: '#35436C', marginTop: 3 },
});
