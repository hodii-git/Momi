import React, { useEffect, useState } from 'react';
import { AppState, ScrollView } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useFonts, Fredoka_700Bold } from '@expo-google-fonts/fredoka';
import { Nunito_600SemiBold, Nunito_800ExtraBold, Nunito_900Black } from '@expo-google-fonts/nunito';
import Usage from './modules/momi-usage';
import Onboarding from './src/onboarding';
import Main from './src/main';
import { Paywall, Permissions, allGranted, usePermissions } from './src/parts';
import { expired, load, save, trialEnd } from './src/store';
import { Title } from './src/ui';

export default function App() {
  const [fonts] = useFonts({ Fredoka_700Bold, Nunito_600SemiBold, Nunito_800ExtraBold, Nunito_900Black });
  const [data, setData] = useState(null);
  const [perms, refresh] = usePermissions();
  const update = (patch) => setData((d) => ({ ...d, ...patch, updatedAt: Date.now(), synced: false }));

  useEffect(() => { load().then(setData); }, []);
  useEffect(() => { if (data) save(data); }, [data]);
  useEffect(() => {
    const touch = () => setData((d) => d && { ...d, lastSeen: Math.max(d.lastSeen, Date.now()) });
    const sub = AppState.addEventListener('change', (s) => s === 'active' && touch());
    const timer = setInterval(touch, 60000);
    return () => { sub.remove(); clearInterval(timer); };
  }, []);

  const locked = !!data && expired(data);
  const active = !!data && data.onboarded && !locked && allGranted(perms);
  useEffect(() => {
    if (data) Usage.watch(data.apps.map((a) => a.pkg), data.limit, active ? trialEnd(data) : 0);
  }, [active, data?.apps, data?.limit]);

  if (!fonts || !data || !perms) return null;
  return (
    <SafeAreaProvider>
      <LinearGradient colors={['#E8FAFA', '#F4FCFD', '#FFFFFF']} style={{ flex: 1 }}>
        <StatusBar style="dark" />
        <SafeAreaView style={{ flex: 1 }}>
          {locked ? <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24 }}><Paywall locked /></ScrollView>
            : !data.onboarded ? <Onboarding data={data} update={update} perms={perms} refresh={refresh} />
            : !allGranted(perms) ? <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }}><Title>MOMI needs these to carry on</Title><Permissions perms={perms} refresh={refresh} /></ScrollView>
            : <Main data={data} update={update} />}
        </SafeAreaView>
      </LinearGradient>
    </SafeAreaProvider>
  );
}
