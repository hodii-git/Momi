// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
import React from 'react';
import { View, StyleSheet, BackHandler, Linking } from 'react-native';
import { Text } from './src/components/Text';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Popup } from './src/components/Limits';
import { TealButton, OutlineButton } from './src/components/Common';
import { Settings } from './src/screens/Settings';
import { Frame } from './src/components/Frame';
import { Loader } from './src/components/Loader';
import { Cheer, Slide } from './src/components/Motion';
import { ScreenQuestions, ScreenProjection, ScreenPlan, ScreenPaywall } from './src/screens/Flow';
import { ScreenPermissions } from './src/screens/Permissions';
import { Notifications } from './src/screens/Notifications';
import { usePush } from './src/push';
import { inviteIn } from './src/api';
import { ScreenRole, ScreenRefereeName, ScreenInvite, ScreenRefereeHome } from './src/screens/RefereeFlow';
import { StatusBar } from 'expo-status-bar';
import * as ExpoNotifications from 'expo-notifications';
import { targetOf, type Target } from './src/links';
import { MomiProvider, useMomi } from './src/context/MomiContext';
import { BottomTabBar } from './src/components/BottomTabBar';
import {
  Screen1Welcome,
  Screen2Mode,
  Screen3Limits,
  Screen4Referee,
  Screen5Home,
  Screen6Crew,
} from './src/screens/Screens';
import { Screen7Leaderboard, Screen10Community } from './src/screens/Community';
import { Screen8RefereeAlert, Screen9Progress } from './src/screens/Progress';

/** Only once signed up, so nothing is pushed during onboarding. */
const Push = () => { usePush(); return null; };

const Router: React.FC = () => {
  const { state, set, goTo, toastMessage, speech, locked, ready, back, leaving, setLeaving, guard } = useMomi();

  React.useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', back);
    return () => sub.remove();
  }, [back]);

  // A tapped invite link: someone new signs up as a referee, someone already set up goes straight to the invite
  const open = React.useRef((_url: string | null) => {});
  // A tapped notification or link. It waits for the saved state to load (below), because loading sends a person who was away
  // for more than five minutes to the home screen, which used to swallow every tap on a cold start.
  const arrive = React.useRef((_t: Target | null) => {});
  arrive.current = (t) => {
    if (!t || !(state.onboarded || state.refereeDone)) return; // never skip sign-up
    set({ watch: t.watch ?? null, ...(t.page ? { page: t.page } : {}) });
    goTo(t.go);
  };
  open.current = (url) => {
    const token = inviteIn(url);
    if (!token) { arrive.current(targetOf(url)); return; }
    const known = state.onboarded || state.refereeDone || !!state.answers.name;
    set(known ? { pendingInvite: token } : { pendingInvite: token, role: 'referee' });
    goTo(known ? 20 : 19);
  };
  React.useEffect(() => {
    if (!ready) return;
    Linking.getInitialURL().then((url) => open.current(url ?? null)).catch(() => {});
    const sub = Linking.addEventListener('url', (e) => open.current(e.url));
    return () => sub.remove();
  }, [ready]);

  // The last tap on a notification, whether the app was open, in the background or closed
  const tapped = ExpoNotifications.useLastNotificationResponse();
  const handled = React.useRef('');
  React.useEffect(() => {
    if (!ready || !tapped) return;
    const id = `${tapped.notification.request.identifier}:${tapped.notification.date}`;
    if (handled.current === id) return;
    handled.current = id;
    arrive.current(targetOf(tapped.notification.request.content.data));
    try { ExpoNotifications.clearLastNotificationResponse(); } catch { /* an older build keeps it; the id above stops a repeat */ }
  }, [ready, tapped]);

  const leave = (keep: boolean) => {
    const go = leaving;
    if (keep) guard.current?.save(true);
    guard.current = null;
    setLeaving(null);
    go?.();
  };

  const renderScreen = () => {
    switch (state.screen) {
      case 1:
        return <Screen1Welcome />;
      case 2:
        return <Screen2Mode />;
      case 3:
        return <Screen3Limits />;
      case 4:
        return <Screen4Referee />;
      case 5:
        return <Screen5Home />;
      case 6:
        return <Screen6Crew />;
      case 7:
        return <Screen7Leaderboard />;
      case 8:
        return <Screen8RefereeAlert />;
      case 9:
        return <Screen9Progress />;
      case 10:
        return <Screen10Community />;
      case 11:
        return <ScreenQuestions />;
      case 12:
        return <ScreenProjection />;
      case 13:
        return <ScreenPaywall />;
      case 14:
        return <ScreenPermissions />;
      case 15:
        return <ScreenPlan />;
      case 16:
        return <Settings />;
      case 17:
        return <Notifications />;
      case 18:
        return <ScreenRole />;
      case 19:
        return <ScreenRefereeName />;
      case 20:
        return <ScreenInvite />;
      case 21:
        return <ScreenRefereeHome />;
    }
  };

  if (!ready) return <View style={[styles.shell, { justifyContent: 'center' }]}><Loader size={16} /></View>;
  if (speech) return <View style={styles.shell}><Cheer key={speech.id} text={speech.text} char={speech.char} onDone={speech.then} onBack={back} /></View>;

  return (
    <View style={styles.shell}>
      <StatusBar style="dark" />
      {state.onboarded && <Push />}
      <Slide key={locked ? 13 : state.screen} style={styles.body}>{locked ? <ScreenPaywall /> : renderScreen()}</Slide>
      {!locked && <BottomTabBar />}
      {leaving && (
        <Popup title="Save your changes?" body="You have changes that are not saved yet.">
          <TealButton label="Save changes" disabled={!guard.current?.valid} onPress={() => leave(true)} />
          <OutlineButton label="Discard" onPress={() => leave(false)} />
        </Popup>
      )}
      {toastMessage && (
        <View style={styles.toast} pointerEvents="none">
          <View style={styles.toastDot} />
          <Text style={styles.toastText}>{toastMessage}</Text>
        </View>
      )}
    </View>
  );
};

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
    <SafeAreaProvider>
      <MomiProvider>
        <Frame><Router /></Frame>
      </MomiProvider>
    </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  shell: { flex: 1, backgroundColor: '#FAFEFF' },
  body: { flex: 1 },
  toast: {
    position: 'absolute',
    bottom: 84,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#14213D',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
  },
  toastDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#00C4C4' },
  toastText: { color: '#FFFFFF', fontWeight: '800', fontSize: 13 },
});
