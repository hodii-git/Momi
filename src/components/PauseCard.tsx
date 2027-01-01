// Plan and rules: BUILD_PLAN.md at the repository root. The pause card on Focus and the page behind it (also opened from Profile).
import React, { useEffect, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle } from 'react-native-svg';
import { Text } from './Text';
import { Press } from './Motion';
import { FocusRow } from './FocusRow';
import { PauseIcon } from './Icons3D';
import { useMomi } from '../context/MomiContext';

const at = (t: number) => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
const clock = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60;
  return `${h ? `${h}:${String(m).padStart(2, '0')}` : m}:${String(s % 60).padStart(2, '0')}`;
};
const ON = ['#2A3A7C', '#101B45'] as const, PAUSED = ['#FFA63D', '#F2476A'] as const;

/** Ticks only while there is a pause to count down. */
function usePause() {
  const { state, set } = useMomi();
  const [now, setNow] = useState(Date.now());
  const paused = state.pausedUntil > now;
  useEffect(() => {
    setNow(Date.now());
    if (!paused) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [paused, state.pausedUntil]);
  return { paused, until: state.pausedUntil, left: state.pausedUntil - now, pause: (until: number) => { setNow(Date.now()); set({ pausedUntil: until }); }, resume: () => set({ pausedUntil: 0 }) };
}

export function PauseCard({ U, tall, onPress }: { U: number; tall: number; onPress: () => void }) {
  const { paused, until, left } = usePause();
  return (
    <FocusRow U={U} tall={tall} label="Pause blocking" onPress={onPress} icon={<PauseIcon size={42 * U} paused={paused} />}
      name={paused ? `${clock(left)} left` : 'Pause blocking'} sub={paused ? `Back on at ${at(until)}` : 'Take a breather'} />
  );
}

const BREAKS = [{ big: '15', small: 'minutes', mins: 15 }, { big: '30', small: 'minutes', mins: 30 }, { big: '1', small: 'hour', mins: 60 }, { big: '☾', small: 'rest of today', mins: 0 }];
const endOf = (mins: number) => (mins ? Date.now() + mins * 60000 : new Date().setHours(24, 0, 0, 0));

export function PausePage() {
  const { paused, until, left, pause, resume } = usePause();
  return (
    <>
      <LinearGradient colors={paused ? PAUSED : ON} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.hero}>
        <View style={s.ring}>
          <Svg width={196} height={196} style={StyleSheet.absoluteFill}>
            <Circle cx={98} cy={98} r={90} stroke="rgba(255,255,255,0.18)" strokeWidth={10} fill="rgba(255,255,255,0.08)" />
            <Circle cx={98} cy={98} r={90} stroke="#FFFFFF" strokeWidth={10} strokeLinecap="round" fill="none" strokeDasharray={paused ? '2 14' : undefined} />
          </Svg>
          {paused ? <Text style={s.time}>{clock(left)}</Text> : <Ionicons name="shield-checkmark" size={72} color="#FFFFFF" />}
        </View>
        <Text style={s.heroTitle}>{paused ? 'Taking a break' : 'Blocking is on'}</Text>
        <Text style={s.heroSub}>{paused ? `Your apps are open until ${at(until)}` : 'Momi is guarding your limits'}</Text>
      </LinearGradient>
      <Text style={s.heading}>{paused ? 'Change the break' : 'Take a break'}</Text>
      <View style={s.grid}>
        {BREAKS.map((b) => (
          <Press key={b.small + b.big} accessibilityLabel={b.mins ? `${b.big} ${b.small}` : 'Rest of today'} onPress={() => pause(endOf(b.mins))} style={s.tile}>
            <Text style={s.big}>{b.big}</Text>
            <Text style={s.small}>{b.small}</Text>
            <Text style={s.back}>{b.mins ? `back at ${at(endOf(b.mins))}` : 'back at midnight'}</Text>
          </Press>
        ))}
      </View>
      {paused && (
        <Press accessibilityLabel="Resume now" onPress={resume}>
          <LinearGradient colors={['#10C9D6', '#0596A8']} style={s.resume}>
            <Ionicons name="play" size={22} color="#FFFFFF" />
            <Text style={s.resumeText}>Resume now</Text>
          </LinearGradient>
        </Press>
      )}
    </>
  );
}

const s = StyleSheet.create({
  hero: { borderRadius: 34, alignItems: 'center', paddingVertical: 24, gap: 4, boxShadow: '0px 14px 30px rgba(16,27,69,0.28)' },
  ring: { width: 196, height: 196, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  time: { color: '#FFFFFF', fontSize: 40, fontWeight: '900', fontVariant: ['tabular-nums'] },
  heroTitle: { color: '#FFFFFF', fontSize: 22, fontWeight: '900' },
  heroSub: { color: 'rgba(255,255,255,0.88)', fontSize: 14, fontWeight: '700' },
  heading: { color: '#0C1A4B', fontSize: 16, fontWeight: '900' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tile: { flexGrow: 1, flexBasis: '45%', alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 26, paddingVertical: 16, boxShadow: '0px 8px 20px rgba(20,110,140,0.12)' },
  big: { color: '#0C1A4B', fontSize: 34, lineHeight: 40, fontWeight: '900' },
  small: { color: '#35436C', fontSize: 13.5, fontWeight: '800' },
  back: { color: '#008C9D', fontSize: 11.5, fontWeight: '800', marginTop: 6 },
  resume: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 58, borderRadius: 29 },
  resumeText: { color: '#FFFFFF', fontSize: 17, fontWeight: '900' },
});
