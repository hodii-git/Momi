// Plan and rules: BUILD_PLAN.md at the repository root (P7-05). Read it before changing this file.
import React from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '../components/Text';
import { Header, Bell } from '../components/Header';
import { Press, Rise } from '../components/Motion';
import { Momi } from '../components/Momi';
import { Page } from '../components/Page';
import { Icon } from '../components/Limits';
import { TealButton } from '../components/Common';
import { useMomi } from '../context/MomiContext';

/** Layouts only: none of these timers runs yet (P7-02 to P7-04). */
const TOOLS = {
  pomodoro: { icon: 'timer', name: 'Pomodoro timer', short: 'Work 25, rest 5', colors: ['#FF8A5B', '#F2476A'], mood: 'idle', clock: '25:00', about: 'You work for 25 minutes on one thing, then rest for 5. After four rounds you take a longer break.', options: ['25 min work', '5 min break', '4 rounds'] },
  monk: { icon: 'moon', name: 'Monk mode', short: 'Lock it all out', colors: ['#7C6BF2', '#3B2D9B'], mood: 'sleep', clock: '2:00:00', about: 'A long stretch with your distracting apps shut and no pausing, for when you really need to concentrate.', options: ['1 hour', '2 hours', '4 hours'] },
  meditation: { icon: 'leaf', name: 'Meditation', short: 'Breathe a while', colors: ['#2FD3A5', '#0B8F8A'], mood: 'welcome', clock: '5:00', about: 'A quiet timer. Sit, breathe slowly and bring your attention back each time it wanders.', options: ['3 min', '5 min', '10 min'] },
} as const;
type Tool = keyof typeof TOOLS;

export const ScreenFocus: React.FC = () => {
  const { state, set, goTo } = useMomi();
  const paused = state.pausedUntil > Date.now();
  const open = (page: string, screen: 16 | 30) => { set({ page }); goTo(screen); };
  return (
    <View style={{ flex: 1 }}>
      <Header title="Focus" right={<Bell />} />
      <ScrollView contentContainerStyle={s.page} showsVerticalScrollIndicator={false}>
        <Rise>
          <Press onPress={() => open('pause', 16)}>
            <LinearGradient colors={paused ? ['#FFA63D', '#F2657A'] : ['#0FC9D3', '#16407A']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.block}>
              <View style={s.round}><Ionicons name={paused ? 'pause' : 'shield-checkmark'} size={26} color="#FFFFFF" /></View>
              <View style={{ flex: 1 }}>
                <Text style={s.blockTitle}>{paused ? 'Blocking is paused' : 'Blocking is ready'}</Text>
                <Text style={s.blockSub}>{paused ? 'Tap to turn it back on' : 'Tap to pause or manage it'}</Text>
              </View>
              <Ionicons name="chevron-forward" size={22} color="#FFFFFF" />
            </LinearGradient>
          </Press>
        </Rise>
        <Text style={s.heading}>Ways to focus</Text>
        {(Object.keys(TOOLS) as Tool[]).map((k, i) => (
          <Rise key={k} delay={80 + i * 70}>
            <Press onPress={() => open(k, 30)} style={s.card}>
              <LinearGradient colors={TOOLS[k].colors} style={s.tile}><Ionicons name={TOOLS[k].icon} size={26} color="#FFFFFF" /></LinearGradient>
              <View style={{ flex: 1 }}><Text style={s.name}>{TOOLS[k].name}</Text><Text style={s.sub}>{TOOLS[k].short}</Text></View>
              <View style={s.soon}><Text style={s.soonText}>SOON</Text></View>
            </Press>
          </Rise>
        ))}
        <Text style={s.heading}>Your limited apps</Text>
        <Rise delay={300}>
          <Press onPress={() => open('apps', 16)} style={[s.card, { flexDirection: 'column', alignItems: 'stretch' }]}>
            {state.apps.map((a) => (
              <View key={a.pkg} style={s.appRow}><Icon app={a} size={32} /><Text numberOfLines={1} style={[s.name, { flex: 1 }]}>{a.label}</Text></View>
            ))}
            <View style={s.change}><Text style={s.changeText}>Add or remove apps</Text><Ionicons name="chevron-forward" size={18} color="#008C9D" /></View>
          </Press>
        </Rise>
      </ScrollView>
    </View>
  );
};

export const ScreenFocusTool: React.FC = () => {
  const { state } = useMomi();
  const tool = TOOLS[state.page as Tool] ?? TOOLS.pomodoro;
  return (
    <Page top={<Header title={tool.name} back={29} />}>
      <LinearGradient colors={tool.colors} style={s.face}>
        <Momi size={150} mood={tool.mood} />
        <Text style={s.clock}>{tool.clock}</Text>
      </LinearGradient>
      <Text style={s.about}>{tool.about}</Text>
      <View style={s.chips}>{tool.options.map((o) => <View key={o} style={s.chip}><Text style={s.chipText}>{o}</Text></View>)}</View>
      <TealButton label="Coming soon" disabled onPress={() => {}} />
    </Page>
  );
};

const card = { backgroundColor: '#FFFFFF', borderRadius: 24, borderWidth: 2, borderColor: '#E8F3F5', boxShadow: '0px 8px 20px rgba(20,150,170,0.10)' } as const;
const s = StyleSheet.create({
  page: { paddingHorizontal: 20, paddingBottom: 28, gap: 12 },
  block: { flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: 26, padding: 18 },
  round: { width: 50, height: 50, borderRadius: 25, backgroundColor: 'rgba(255,255,255,0.24)', alignItems: 'center', justifyContent: 'center' },
  blockTitle: { color: '#FFFFFF', fontSize: 18, fontWeight: '900' },
  blockSub: { color: 'rgba(255,255,255,0.92)', fontSize: 13, fontWeight: '700', marginTop: 2 },
  heading: { color: '#0C1A4B', fontSize: 16, fontWeight: '900', marginTop: 8 },
  card: { ...card, flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14 },
  tile: { width: 52, height: 52, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  name: { color: '#0C1A4B', fontSize: 15.5, fontWeight: '900' },
  sub: { color: '#35436C', fontSize: 13, fontWeight: '600', marginTop: 2 },
  soon: { backgroundColor: '#E1F8FB', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  soonText: { color: '#008C9D', fontSize: 10.5, fontWeight: '900' },
  appRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  change: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, paddingTop: 4 },
  changeText: { color: '#008C9D', fontSize: 14, fontWeight: '900' },
  face: { borderRadius: 32, alignItems: 'center', paddingVertical: 24, gap: 6 },
  clock: { color: '#FFFFFF', fontSize: 52, fontWeight: '900' },
  about: { color: '#35436C', fontSize: 15.5, lineHeight: 23, fontWeight: '600', textAlign: 'center' },
  chips: { flexDirection: 'row', justifyContent: 'center', gap: 8, flexWrap: 'wrap' },
  chip: { ...card, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 9 },
  chipText: { color: '#0C1A4B', fontSize: 13, fontWeight: '800' },
});
