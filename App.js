import React, { useEffect, useRef, useState } from 'react';
import { BackHandler, ScrollView, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { useFonts, Fredoka_700Bold } from '@expo-google-fonts/fredoka';
import { Nunito_600SemiBold, Nunito_800ExtraBold, Nunito_900Black } from '@expo-google-fonts/nunito';
import { SCREENS } from './src/screens';
import { TAB_PATHS } from './src/icons';
import { C, F, Press, T } from './src/ui';

const TABS = [[5, 'Home'], [10, 'Community'], [9, 'Progress'], [6, 'Profile']];

export default function App() {
  const [fonts] = useFonts({ Fredoka_700Bold, Nunito_600SemiBold, Nunito_800ExtraBold, Nunito_900Black });
  const [stack, setStack] = useState([1]);
  const [state, setState] = useState({ mode: 'referee', apps: { tiktok: true, instagram: true, youtube: true }, limit: 120, email: '', rel: 'Friend', crew: 'mamaMomi' });
  const [message, setMessage] = useState('');
  const timer = useRef();
  const screen = stack[stack.length - 1];

  const go = (n) => setStack((h) => (h[h.length - 1] === n ? h : [...h, n]));
  const back = (fallback) => setStack((h) => (h.length > 1 ? h.slice(0, -1) : [fallback]));
  const set = (patch) => setState((s) => ({ ...s, ...patch }));
  const toast = (m) => { setMessage(m); clearTimeout(timer.current); timer.current = setTimeout(() => setMessage(''), 2200); };

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (stack.length < 2) return false;
      back(1);
      return true;
    });
    return () => sub.remove();
  }, [stack.length]);

  if (!fonts) return null;
  const Screen = SCREENS[screen];
  const tab = screen === 7 ? 10 : screen === 8 ? 5 : screen;
  return (
    <SafeAreaProvider>
      <LinearGradient colors={['#E8FAFA', '#F4FCFD', '#FFFFFF']} style={{ flex: 1 }}>
        <StatusBar style="dark" />
        <SafeAreaView style={{ flex: 1 }}>
          <ScrollView key={screen} keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, paddingTop: 8, paddingBottom: 24 }}>
            <Screen go={go} back={back} s={state} set={set} toast={toast} />
          </ScrollView>
          {!!message && <View style={{ position: 'absolute', bottom: 90, alignSelf: 'center', backgroundColor: '#14213DE6', borderRadius: 99, paddingHorizontal: 18, paddingVertical: 10 }}><T s={13} f={F.bold} c={C.white}>{message}</T></View>}
          {screen >= 5 && (
            <View style={{ flexDirection: 'row', justifyContent: 'space-around', paddingVertical: 8, backgroundColor: '#FFFFFFD9' }}>
              {TABS.map(([n, label]) => (
                <Press key={n} onPress={() => go(n)} accessibilityRole="tab" style={{ alignItems: 'center', paddingHorizontal: 12, paddingVertical: 5, borderRadius: 16, backgroundColor: tab === n ? '#00B8B822' : 'transparent' }}>
                  <Svg width={22} height={22} viewBox="0 0 24 24"><Path d={TAB_PATHS[n]} fill={tab === n ? C.dark : '#7A8B9C'} /></Svg>
                  <T s={11} f={F.bold} c={tab === n ? C.dark : '#7A8B9C'}>{label}</T>
                </Press>))}
            </View>)}
        </SafeAreaView>
      </LinearGradient>
    </SafeAreaProvider>
  );
}
