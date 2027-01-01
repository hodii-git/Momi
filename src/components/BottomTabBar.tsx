// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
import React from 'react';
import { View, StyleSheet, Image } from 'react-native';
import { Text } from './Text';
import Svg, { Path, Circle } from 'react-native-svg';
import { NowBar } from './NowBar';
import { Fade } from './Fade';
import { useFoot } from './foot';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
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
        <Path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5z" fill={c ? COLORS.teal : '#4A6699'} />
      </Svg>
    ),
  },
  {
    label: 'Community',
    screen: 10,
    icon: (c) => (
      <MaterialCommunityIcons name="account-group" size={28} style={{ height: 23, lineHeight: 25 }} color={c ? COLORS.teal : '#4A6699'} />
    ),
  },
  {
    label: 'Progress',
    screen: 9,
    icon: (c) => (
      <Svg width={23} height={23} viewBox="0 0 24 24">
        <Path d="M3.5 14a1.5 1.5 0 0 1 3 0v6a1.5 1.5 0 0 1-3 0zM10.5 9a1.5 1.5 0 0 1 3 0v11a1.5 1.5 0 0 1-3 0zM17.5 4a1.5 1.5 0 0 1 3 0v16a1.5 1.5 0 0 1-3 0z" fill={c ? COLORS.teal : '#4A6699'} />
      </Svg>
    ),
  },
  {
    label: 'Profile',
    screen: 6,
    icon: (c) => (
      <Svg width={22} height={22} viewBox="0 0 24 24">
        <Circle cx={12} cy={8} r={4} fill={c ? COLORS.teal : '#4A6699'} />
        <Path d="M4 20c0-3.5 3.6-6 8-6s8 2.5 8 6" fill={c ? COLORS.teal : '#4A6699'} />
      </Svg>
    ),
  },
];

const FOCUS = { label: 'Focus', screen: 29 as ScreenId, icon: (c: boolean) => <Image source={require('../../assets/focus-lotus.webp')} style={{ width: 30, height: 23, tintColor: c ? COLORS.teal : '#4A6699' }} resizeMode="contain" /> };
TABS.splice(2, 0, FOCUS);

// A referee has Home, Notifications and Profile. No Community until they track their own time (D-4)
const REFEREE_TABS: typeof TABS = [
  { ...TABS[0], screen: 21 },
  { label: 'Notifications', screen: 17, icon: (c) => <Ionicons name="notifications" size={22} color={c ? COLORS.teal : '#4A6699'} /> },
  { ...TABS[4], screen: 16 },
];

// Their own app, plus the people they watch
const BOTH_TABS: typeof TABS = [...TABS.slice(0, 4),
  { label: 'Referee', screen: 21, icon: (c) => <Ionicons name="eye" size={22} color={c ? COLORS.teal : '#4A6699'} /> },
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
    paddingTop: 7,
    paddingBottom: 8,
    zIndex: 2,
    marginTop: -2,
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    boxShadow: '0px -4px 16px rgba(40,130,180,0.12)',
  },
  btn: { alignItems: 'center', gap: 2, paddingHorizontal: 4, minWidth: 52 },
  label: { fontSize: 11, fontWeight: '800', color: '#3E5A8C' },
  line: { height: 3, width: 34, borderRadius: 2, marginTop: 1 },
});
