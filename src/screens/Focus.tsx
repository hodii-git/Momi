// Plan and rules: BUILD_PLAN.md at the repository root (P7-05). Read it before changing this file.
import React, { useState } from 'react';
import { View, ScrollView, StyleSheet, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '../components/Text';
import { Header, Bell } from '../components/Header';
import { Press, Rise } from '../components/Motion';
import { Momi } from '../components/Momi';
import { Page } from '../components/Page';
import { Icon } from '../components/Limits';
import { TealButton, MomiLogo } from '../components/Common';
import { Bubbles, FocusWave } from '../components/FocusSky';
import { ZenBear } from '../components/ZenBear';
import { CardArt, Lock, Target } from '../components/FocusArt';
import { useMomi } from '../context/MomiContext';
import { PauseCard } from '../components/PauseCard';

/** Layouts only: none of these timers runs yet (P7-02 to P7-04). */
const TOOLS = {
  pomodoro: { icon: 'timer', name: 'Pomodoro timer', short: 'Work 25, rest 5', colors: ['#FF8A5B', '#F2476A'], mood: 'idle', clock: '25:00', about: 'You work for 25 minutes on one thing, then rest for 5. After four rounds you take a longer break.', options: ['25 min work', '5 min break', '4 rounds'] },
  monk: { icon: 'moon', name: 'Monk mode', short: 'Lock it all out', colors: ['#7C6BF2', '#3B2D9B'], mood: 'sleep', clock: '2:00:00', about: 'A long stretch with your distracting apps shut and no pausing, for when you really need to concentrate.', options: ['1 hour', '2 hours', '4 hours'] },
  meditation: { icon: 'leaf', name: 'Meditation', short: 'Breathe a while', colors: ['#2FD3A5', '#0B8F8A'], mood: 'welcome', clock: '5:00', about: 'A quiet timer. Sit, breathe slowly and bring your attention back each time it wanders.', options: ['3 min', '5 min', '10 min'] },
} as const;
type Tool = keyof typeof TOOLS;

const CARDS = [
  { key: 'meditation', name: 'Meditation', sub: 'Calm your mind', icon: <CardArt source={require('../../assets/focus-lotus.webp')} /> },
  { key: 'pomodoro', name: 'Pomodoro', sub: 'Focus in cycles', icon: <CardArt source={require('../../assets/focus-tomato.webp')} /> },
  { key: 'monk', name: 'Monk Mode', sub: 'Block distractions', icon: <Lock /> },
  { key: 'goals', name: 'Focus Goals', sub: 'Set & achieve goals', icon: <Target /> },
] as const;

export const ScreenFocus: React.FC = () => {
  const { state, set, goTo, showToast } = useMomi();
  const { width } = useWindowDimensions();
  const art = Math.min(width, 460);
  // The first screenful is the design's page on its own; blocking and apps start below it
  const [view, setView] = useState(0);
  const open = (page: string, screen: 16 | 30) => { set({ page }); goTo(screen); };
  return (
    <LinearGradient colors={['#F4FDFF', '#C8F5FA', '#E4F9FD', '#F6FDFF']} locations={[0, 0.27, 0.52, 1]} style={{ flex: 1 }}>
      <FocusWave />
      <ScrollView contentContainerStyle={s.page} showsVerticalScrollIndicator={false} onLayout={(e) => setView(e.nativeEvent.layout.height)}>
        <View style={{ minHeight: view, gap: 12 }}>
        <View style={s.top}>
          <MomiLogo fontSize={22} />
          <View style={s.bell}><Bell /></View>
          <Text style={s.title}>Focus</Text>
          <Text style={s.motto}>Be present. Do more.</Text>
        </View>
        <View style={s.bear}><ZenBear width={art} /></View>
        <Bubbles />
        <View style={s.panel}>
        {CARDS.map((c, i) => (
          <Rise key={c.key} delay={60 + i * 60}>
            <Press onPress={() => (c.key === 'goals' ? showToast('Focus goals are coming soon') : open(c.key, 30))} style={s.tool}>
              <View style={s.toolIcon}>{c.icon}</View>
              <View style={{ flex: 1 }}><Text style={s.toolName}>{c.name}</Text><Text style={s.toolSub}>{c.sub}</Text></View>
              <Ionicons name="chevron-forward" size={22} color="#14336B" />
            </Press>
          </Rise>
        ))}
        </View>
        </View>
        <Text style={s.heading}>Blocking</Text>
        <Rise delay={220}><PauseCard onPress={() => open('pause', 16)} /></Rise>
        <Rise delay={260}>
          <Press onPress={() => open('sites', 16)} accessibilityLabel="Blocked websites">
            <LinearGradient colors={['#0FC9D3', '#16407A']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.web}>
              <View style={s.webTop}>
                <View style={s.webIcon}><Ionicons name="shield-checkmark" size={26} color="#FFFFFF" /></View>
                <View style={{ flex: 1 }}>
                  <Text style={s.webName}>Blocked websites</Text>
                  <Text style={s.webSub}>{state.sites.length ? `${state.sites.length} ${state.sites.length === 1 ? 'site' : 'sites'} kept shut` : 'Shut the sites that pull you in'}</Text>
                </View>
                <View style={s.webGo}><Ionicons name={state.sites.length ? 'chevron-forward' : 'add'} size={22} color="#16407A" /></View>
              </View>
              {state.sites.length > 0 && (
                <View style={s.webChips}>
                  {state.sites.slice(0, 3).map((site) => <View key={site} style={s.webChip}><Text style={s.webChipText} numberOfLines={1}>{site}</Text></View>)}
                  {state.sites.length > 3 && <View style={s.webChip}><Text style={s.webChipText}>{`+${state.sites.length - 3}`}</Text></View>}
                </View>
              )}
            </LinearGradient>
          </Press>
        </Rise>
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
    </LinearGradient>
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
  web: { borderRadius: 26, padding: 16, gap: 14, boxShadow: '0px 10px 24px rgba(20,64,122,0.24)' },
  webTop: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  webIcon: { width: 52, height: 52, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' },
  webName: { color: '#FFFFFF', fontSize: 17, fontWeight: '900' },
  webSub: { color: 'rgba(255,255,255,0.9)', fontSize: 13, fontWeight: '700', marginTop: 2 },
  webGo: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  webChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  webChip: { backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 999, paddingHorizontal: 11, paddingVertical: 5, maxWidth: 150 },
  webChipText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  page: { paddingHorizontal: 20, paddingBottom: 28, gap: 12 },
  heading: { color: '#0C1A4B', fontSize: 16, fontWeight: '900', marginTop: 8 },
  card: { ...card, flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14 },
  tile: { width: 52, height: 52, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  name: { color: '#0C1A4B', fontSize: 15.5, fontWeight: '900' },
  sub: { color: '#35436C', fontSize: 13, fontWeight: '600', marginTop: 2 },
  top: { alignItems: 'center', paddingTop: 8 },
  bell: { position: 'absolute', right: -6, top: 4 },
  title: { fontSize: 32, fontWeight: '900', color: '#0C1A4B', marginTop: 2 },
  motto: { fontSize: 15, fontWeight: '600', color: '#22315C' },
  panel: { marginHorizontal: -12, paddingHorizontal: 12, paddingTop: 10, paddingBottom: 10, gap: 10, borderTopLeftRadius: 30, borderTopRightRadius: 30, backgroundColor: 'rgba(255,255,255,0.55)' },
  bear: { marginTop: -10, marginBottom: -20, marginHorizontal: -20 },
  tool: { flexDirection: 'row', alignItems: 'center', gap: 16, backgroundColor: '#FFFFFF', borderRadius: 22, paddingVertical: 12, paddingHorizontal: 18, borderWidth: 1, borderColor: '#EAF4F8', boxShadow: '0px 6px 16px rgba(20,120,160,0.10)' },
  toolIcon: { width: 52, alignItems: 'center' },
  toolName: { fontSize: 17, fontWeight: '900', color: '#0C1A4B' },
  toolSub: { fontSize: 13, fontWeight: '600', color: '#35436C' },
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
