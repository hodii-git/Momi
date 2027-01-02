// Plan and rules: BUILD_PLAN.md at the repository root (P7-05). Read it before changing this file.
import React, { useState } from 'react';
import { View, ScrollView, Image, StyleSheet, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Text } from '../components/Text';
import { Header, Bell } from '../components/Header';
import { HomeDesign, Card } from '../components/HomeDesign';
import { stats } from '../history';
import { SITTERS } from '../components/avatars';
import { useUsage, minutesOf } from '../usage';
import { Momi } from '../components/Momi';
import { Page } from '../components/Page';
import { Fade } from '../components/Fade';
import { TealButton } from '../components/Common';
import { useHead } from '../components/foot';
import { useMomi } from '../context/MomiContext';
import { usePauseWords } from '../components/PauseCard';

/** Layouts only: none of these timers runs yet (P7-02 to P7-04). */
const TOOLS = {
  pomodoro: { icon: 'timer', name: 'Pomodoro timer', short: 'Work 25, rest 5', colors: ['#FF8A5B', '#F2476A'], mood: 'idle', clock: '25:00', about: 'You work for 25 minutes on one thing, then rest for 5. After four rounds you take a longer break.', options: ['25 min work', '5 min break', '4 rounds'] },
  monk: { icon: 'moon', name: 'Monk mode', short: 'Lock it all out', colors: ['#7C6BF2', '#3B2D9B'], mood: 'sleep', clock: '2:00:00', about: 'A long stretch with your distracting apps shut and no pausing, for when you really need to concentrate.', options: ['1 hour', '2 hours', '4 hours'] },
  meditation: { icon: 'leaf', name: 'Meditation', short: 'Breathe a while', colors: ['#2FD3A5', '#0B8F8A'], mood: 'welcome', clock: '5:00', about: 'A quiet timer. Sit, breathe slowly and bring your attention back each time it wanders.', options: ['3 min', '5 min', '10 min'] },
} as const;
type Tool = keyof typeof TOOLS;
const PAGE_TOP = '#E8FCFD';

export const ScreenHome: React.FC = () => {
  const { state, set, goTo, showToast } = useMomi();
  const { width } = useWindowDimensions();
  useHead(PAGE_TOP);
  const [wide, setWide] = useState(0);
  const k = (wide || width) / 677; // one pixel of the design
  const pause = usePauseWords();
  // Today's time on the limited apps, as the Screen time page counts it
  const days = useUsage();
  const used = state.apps.reduce((n, a) => n + minutesOf(days[0], a.pkg), 0);
  const open = (page: string, screen: 16 | 30) => { set({ page }); goTo(screen); };
  return (
    <View style={{ flex: 1 }} onLayout={(e) => setWide(e.nativeEvent.layout.width)}>
      {/* The page colour, sampled from the design from top to bottom */}
      <LinearGradient style={StyleSheet.absoluteFill} colors={[PAGE_TOP, '#E2FCFD', '#CCF7FD', '#A7F2F7', '#BDF3FD', '#CFF7FF', '#E6F9FD']} locations={[0, 0.09, 0.34, 0.46, 0.62, 0.76, 1]} />
      {/* The same header and fade as the other pages, in this page's colour */}
      <View style={{ zIndex: 2, backgroundColor: PAGE_TOP }}><Header right={<Bell />} left={
        <View style={s.brand}>
          <Image source={require('../../assets/focus-mark.webp')} style={{ width: 37, height: 23 }} resizeMode="contain" />
          <Text style={s.brandName}>MOMi</Text>
        </View>
      } /></View>
      <Fade edge="top" color={PAGE_TOP} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: 6 }}>
        {wide > 0 && <HomeDesign width={wide} streak={stats(state.log, null).streak} used={used} left={state.dailyLimitMinutes - used} friend={SITTERS[state.opens % SITTERS.length]}
          onOpen={(k) => (k === 'screen' ? goTo(5) : k === 'goals' ? showToast('Focus goals are coming soon') : open(k, 30))} />}
        {/* Blocking and apps sit below the design's page, on the same cards as the ones above */}
        {wide > 0 && (
          <View style={{ gap: 20 * k, paddingBottom: 24 }}>
            <Card width={wide} label="Pause blocking" title={pause.name} sub={[pause.sub]} onPress={() => open('pause', 16)}
              art={require('../../assets/card-pause-art.webp')} size={[186, 191]} floor={226} plain />
            <Card width={wide} title="Blocked websites" titleSize={33} onPress={() => open('sites', 16)}
              sub={[state.sites.length ? `${state.sites.length} ${state.sites.length === 1 ? 'site' : 'sites'} kept shut` : 'Shut distracting sites']}
              art={require('../../assets/card-sites-art.webp')} size={[188, 191]} floor={226} plain />
            <Card width={wide} title="Limited apps" onPress={() => open('apps', 16)}
              sub={[state.apps.length ? state.apps.map((a) => a.label).join(', ') : 'Add or remove apps']}
              art={require('../../assets/card-apps-art.webp')} size={[190, 186]} floor={223} plain />
          </View>
        )}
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
  brand: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  brandName: { color: '#0A9BB0', fontSize: 22, lineHeight: 28, fontWeight: '900' },
  face: { borderRadius: 32, alignItems: 'center', paddingVertical: 24, gap: 6 },
  clock: { color: '#FFFFFF', fontSize: 52, fontWeight: '900' },
  about: { color: '#35436C', fontSize: 15.5, lineHeight: 23, fontWeight: '600', textAlign: 'center' },
  chips: { flexDirection: 'row', justifyContent: 'center', gap: 8, flexWrap: 'wrap' },
  chip: { ...card, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 9 },
  chipText: { color: '#0C1A4B', fontSize: 13, fontWeight: '800' },
});
