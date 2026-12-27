import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Text } from '../components/Text';
import { Page } from '../components/Page';
import { BackButton, TealButton, SplashDrops } from '../components/Common';
import { Rise } from '../components/Motion';
import { useMomi } from '../context/MomiContext';
import { PERMS, usePermissions } from '../usage';

const ICONS = { usage: 'stats-chart', overlay: 'layers', battery: 'battery-charging', notify: 'notifications' } as const;
/** The bright green of a "match" moment. */
const GO = ['#7CF9A8', '#21D97E', '#00B887'] as const;
const SPARKS = [[24, 28], [278, 40], [52, 130], [262, 142], [150, 14]];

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

/** One big card per permission. It turns green when granted, flies out, and the next one flies in. */
function Card({ k, title, why, granted, onAllow }: { k: keyof typeof ICONS; title: string; why: string; granted: boolean; onAllow: () => void }) {
  const float = useLoop(1500);
  const enter = useRef(new Animated.Value(0)).current;
  const win = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.spring(enter, { toValue: 1, delay: 250, friction: 7, tension: 45, useNativeDriver: true }).start(); }, []);
  useEffect(() => { if (granted) Animated.spring(win, { toValue: 1, friction: 5, tension: 60, useNativeDriver: true }).start(); }, [granted]);
  return (
    <Animated.View style={[styles.card, { opacity: enter, transform: [
      { translateX: enter.interpolate({ inputRange: [0, 1], outputRange: [360, 0] }) },
      { rotate: enter.interpolate({ inputRange: [0, 1], outputRange: ['8deg', '0deg'] }) },
    ] }]}>
      <LinearGradient colors={['#14D9DE', '#1A9FD6', '#4F6BE8']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.art}>
        {SPARKS.map(([x, y], i) => (
          <Animated.View key={i} style={[styles.spark, { left: x, top: y, opacity: float.interpolate({ inputRange: [0, 1], outputRange: i % 2 ? [1, 0.25] : [0.25, 1] }) }]} />
        ))}
        <Animated.View style={[styles.ring, { transform: [{ scale: float.interpolate({ inputRange: [0, 1], outputRange: [1, 1.16] }) }] }]} />
        <Animated.View style={[styles.icon, { transform: [{ translateY: float.interpolate({ inputRange: [0, 1], outputRange: [6, -8] }) }] }]}>
          <Ionicons name={ICONS[k]} size={60} color="#0AA9C4" />
        </Animated.View>
      </LinearGradient>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.why}>{why}</Text>
      <View style={{ alignSelf: 'stretch', paddingHorizontal: 20, marginTop: 18 }}><TealButton big label="Allow" onPress={onAllow} /></View>
      {granted && (
        <Animated.View style={[StyleSheet.absoluteFill, { opacity: win }]}>
          <LinearGradient colors={GO} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.won}>
            <Animated.View style={[styles.tick, { transform: [{ scale: win }] }]}><Ionicons name="checkmark" size={84} color="#12C47A" /></Animated.View>
            <Text style={styles.wonText}>Unlocked!</Text>
          </LinearGradient>
        </Animated.View>
      )}
    </Animated.View>
  );
}

export const ScreenPermissions: React.FC = () => {
  const { state, goTo, cheer } = useMomi();
  const { perms, ask } = usePermissions();
  const missing = perms ? PERMS.filter(([k]) => !perms[k]) : [];
  const total = useRef(0);
  const [at, setAt] = useState<string | null>(null);
  const out = useRef(new Animated.Value(0)).current;
  const done = () => (state.onboarded ? goTo(5, false) : cheer(`All set, ${state.answers.name || 'friend'}. I'll catch you when the scrolling runs long.`, 'refereeBear', () => goTo(13, false)));

  if (perms && !total.current) total.current = missing.length || -1;
  const current = PERMS.find(([k]) => k === at);
  const granted = !!(current && perms?.[current[0]]);

  useEffect(() => { if (perms && at === null && missing.length) setAt(missing[0][0]); }, [perms]);
  // Celebrate, throw the card out, then bring on the next one still missing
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

  const count = Math.max(0, total.current);
  const have = count - missing.length;
  return (
    <Page clouds plain footerStyle={{ paddingBottom: 56 }} top={<View style={styles.top}><BackButton fallback={4} /><SplashDrops /></View>}
      footer={finished ? <TealButton big label="Continue →" onPress={done} /> : undefined}>
      <Rise><Text style={styles.head}>Allow MOMI to work</Text></Rise>
      <Rise delay={120}><Text style={styles.sub}>{finished ? 'Every switch is on.' : `${missing.length} quick ${missing.length === 1 ? 'switch' : 'switches'} to go and I am on watch.`}</Text></Rise>
      {count > 0 && (
        <Rise delay={200} style={styles.bar}>
          {Array.from({ length: count }, (_, i) => (
            <View key={i} style={styles.seg}>{i < have && <LinearGradient colors={GO} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1 }} />}</View>
          ))}
        </Rise>
      )}
      {current && (
        <Animated.View key={current[0]} style={{ opacity: out.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }), transform: [
          { translateX: out.interpolate({ inputRange: [0, 1], outputRange: [0, -400] }) },
          { rotate: out.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-10deg'] }) },
        ] }}>
          <Card k={current[0]} title={current[1]} why={current[2]} granted={granted} onAllow={() => ask(current[0])} />
        </Animated.View>
      )}
      {finished && (
        <Rise delay={250}>
          <LinearGradient colors={GO} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.card, styles.won, { height: 360 }]}>
            <View style={styles.tick}><Ionicons name="checkmark" size={84} color="#12C47A" /></View>
            <Text style={styles.wonText}>All unlocked!</Text>
          </LinearGradient>
        </Rise>
      )}
    </Page>
  );
};

const styles = StyleSheet.create({
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingTop: 16, minHeight: 56 },
  head: { fontSize: 29, lineHeight: 36, fontWeight: '800', color: '#0C1A4B', textAlign: 'center' },
  sub: { fontSize: 16, lineHeight: 23, fontWeight: '500', color: '#35436C', textAlign: 'center' },
  bar: { flexDirection: 'row', gap: 8 },
  seg: { flex: 1, height: 10, borderRadius: 999, backgroundColor: '#DDF1F3', overflow: 'hidden' },
  card: { borderRadius: 34, backgroundColor: '#FFFFFF', alignItems: 'center', paddingBottom: 24, overflow: 'hidden', borderWidth: 1.5, borderColor: '#E3F3F6', boxShadow: '0px 16px 34px rgba(20,130,170,0.18)' },
  art: { alignSelf: 'stretch', height: 196, alignItems: 'center', justifyContent: 'center' },
  spark: { position: 'absolute', width: 9, height: 9, borderRadius: 2, backgroundColor: '#FFFFFF', transform: [{ rotate: '45deg' }] },
  ring: { position: 'absolute', width: 146, height: 146, borderRadius: 73, backgroundColor: 'rgba(255,255,255,0.22)' },
  icon: { width: 112, height: 112, borderRadius: 56, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 25, fontWeight: '900', color: '#0C1A4B', textAlign: 'center', marginTop: 20, paddingHorizontal: 20 },
  why: { fontSize: 16, lineHeight: 23, fontWeight: '500', color: '#35436C', textAlign: 'center', marginTop: 8, paddingHorizontal: 30, minHeight: 46 },
  won: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 18 },
  tick: { width: 140, height: 140, borderRadius: 70, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  wonText: { fontSize: 34, fontWeight: '900', color: '#FFFFFF' },
});
