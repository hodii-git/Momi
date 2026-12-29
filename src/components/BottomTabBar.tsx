// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text } from './Text';
import Svg, { Path, Circle } from 'react-native-svg';
import { Fade } from './Fade';
import { useMomi } from '../context/MomiContext';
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

export const BottomTabBar: React.FC = () => {
  const { state, goTo, set } = useMomi();
  if (state.screen < 5 || (state.screen > 10 && state.screen !== 16 && state.screen !== 17)) return null;

  const activeTab: ScreenId = state.screen === 7 ? 10 : state.screen === 8 || state.screen === 17 ? 5 : state.screen === 16 ? 6 : state.screen;

  return (
    <>
    <Fade edge="bottom" height={34} />
    <View style={styles.bar}>
      {TABS.map((t) => {
        const active = activeTab === t.screen;
        return (
          <Press key={t.label} onPress={() => { set({ focus: '' }); goTo(t.screen); }} style={styles.btn} activeOpacity={0.8}>
            {t.icon(active)}
            <Text style={[styles.label, active && { color: COLORS.teal }]}>{t.label}</Text>
          </Press>
        );
      })}
    </View>
    </>
  );
};

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 10,
    paddingBottom: 18,
    zIndex: 2,
    backgroundColor: '#FAFEFF',
  },
  btn: { alignItems: 'center', gap: 3, paddingHorizontal: 12 },
  label: { fontSize: 11, fontWeight: '800', color: '#7A8B9C' },
});
