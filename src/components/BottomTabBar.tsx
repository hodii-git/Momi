// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
import React from 'react';
import { View, StyleSheet, Image } from 'react-native';
import { Text } from './Text';
import Svg, { Path, Circle } from 'react-native-svg';
import { NowBar } from './NowBar';
import { Fade } from './Fade';
import { useFoot } from './foot';
import { Ionicons } from '@expo/vector-icons';
import { useMomi, isReferee } from '../context/MomiContext';
import { COLORS } from './Common';
import { Press } from './Motion';
import { ScreenId } from '../types';

const TABS: { label: string; screen: ScreenId; icon: (active: boolean) => React.ReactNode }[] = [
  {
    label: 'Home',
    screen: 5,
    icon: (c) => (
      <Svg width={22} height={22} viewBox="0 0 24 24">
        <Path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5z" fill={c ? COLORS.teal : '#7A8B9C'} />
      </Svg>
    ),
  },
  {
    label: 'Community',
    screen: 10,
    icon: (c) => (
      <Svg width={22} height={22} viewBox="0 0 24 24">
        <Path d="M16 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm-8 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm0 2c-2.7 0-5 1.3-5 3v2h10v-2c0-1.7-2.3-3-5-3zm8 0c-.4 0-.8 0-1.2.1 1 .8 1.7 1.8 1.7 2.9v2H21v-2c0-1.7-2.3-3-5-3z" fill={c ? COLORS.teal : '#7A8B9C'} />
      </Svg>
    ),
  },
  {
    label: 'Progress',
    screen: 9,
    icon: (c) => (
      <Svg width={22} height={22} viewBox="0 0 24 24">
        <Path d="M5 19V11h3v8H5zm5.5 0V5h3v14h-3zM16 19v-6h3v6h-3z" fill={c ? COLORS.teal : '#7A8B9C'} />
      </Svg>
    ),
  },
  {
    label: 'Profile',
    screen: 6,
    icon: (c) => (
      <Svg width={22} height={22} viewBox="0 0 24 24">
        <Circle cx={12} cy={8} r={4} fill={c ? COLORS.teal : '#7A8B9C'} />
        <Path d="M4 20c0-3.5 3.6-6 8-6s8 2.5 8 6" fill={c ? COLORS.teal : '#7A8B9C'} />
      </Svg>
    ),
  },
];

const FOCUS = { label: 'Focus', screen: 29 as ScreenId, icon: (c: boolean) => <Image source={require('../../assets/focus-lotus.webp')} style={{ width: 30, height: 23, tintColor: c ? COLORS.teal : '#7A8B9C' }} resizeMode="contain" /> };
TABS.splice(2, 0, FOCUS);

// A referee has Home, Notifications and Profile. No Community until they track their own time (D-4)
const REFEREE_TABS: typeof TABS = [
  { ...TABS[0], screen: 21 },
  { label: 'Notifications', screen: 17, icon: (c) => <Ionicons name="notifications" size={22} color={c ? COLORS.teal : '#7A8B9C'} /> },
  { ...TABS[4], screen: 16 },
];

// Their own app, plus the people they watch
const BOTH_TABS: typeof TABS = [...TABS.slice(0, 4),
  { label: 'Referee', screen: 21, icon: (c) => <Ionicons name="eye" size={22} color={c ? COLORS.teal : '#7A8B9C'} /> },
  TABS[4]];

export const BottomTabBar: React.FC = () => {
  const { state, goTo, set } = useMomi();
  const referee = isReferee(state);
  const both = !referee && state.onboarded && state.watching;
  const hidden = referee ? ![16, 17, 21].includes(state.screen) : state.screen < 5 || (state.screen > 10 && state.screen !== 16 && state.screen !== 17 && state.screen < 22 && !(both && state.screen === 21));
  useFoot('tabs', !hidden);
  const activeTab: ScreenId = referee ? state.screen : state.screen === 7 || state.screen === 22 || (state.screen >= 24 && state.screen <= 26) || state.screen === 28 || (state.screen === 16 && state.page === 'friends') ? 10 : state.screen === 8 || state.screen === 17 ? 5 : state.screen === 30 || (state.screen === 16 && (state.page === 'sites' || state.page === 'pause') && state.history[state.history.length - 1]?.screen !== 6) ? 29 : state.screen === 16 || state.screen === 23 || state.screen === 27 ? 6 : state.screen;

  return (
    <>
    <NowBar />
    {!hidden && (
      <>
      {state.screen !== 29 && <Fade edge="bottom" height={34} />}
      <View style={styles.bar}>
      {(referee ? REFEREE_TABS : both ? BOTH_TABS : TABS).map((t) => {
        const active = activeTab === t.screen;
        return (
          <Press key={t.label} onPress={() => { set({ focus: '', watch: null }); goTo(t.screen); }} style={styles.btn} activeOpacity={0.8}>
            {t.icon(active)}
            <Text style={[styles.label, active && { color: COLORS.teal }]}>{t.label}</Text>
            <View style={[styles.line, active && { backgroundColor: COLORS.teal }]} />
          </Press>
        );
      })}
    </View>
      </>
    )}
    </>
  );
};

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 10,
    paddingBottom: 12,
    zIndex: 2,
    marginTop: -2,
    backgroundColor: '#FAFEFF',
  },
  btn: { alignItems: 'center', gap: 3, paddingHorizontal: 4, minWidth: 52 },
  line: { width: 30, height: 3, borderRadius: 2 },
  label: { fontSize: 11, fontWeight: '800', color: '#7A8B9C' },
});
