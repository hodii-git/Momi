import { people } from './src/api';
// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
import React from 'react';
import { Ionicons } from '@expo/vector-icons';
import { View, Image, StyleSheet, BackHandler, Linking, Platform } from 'react-native';
import { Text } from './src/components/Text';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Popup } from './src/components/Limits';
import { TealButton, OutlineButton } from './src/components/Common';
import { Settings } from './src/screens/Settings';
import { Frame } from './src/components/Frame';
import { Loader } from './src/components/Loader';
import { Cheer, Press, Rise, Slide } from './src/components/Motion';
import { ScreenQuestions, ScreenProjection, ScreenPlan, ScreenPaywall } from './src/screens/Flow';
import { ScreenPermissions } from './src/screens/Permissions';
import { Notifications } from './src/screens/Notifications';
import { usePush } from './src/push';
import { useAppIcon } from './src/appIcon';
import { inviteIn } from './src/api';
import { ScreenRole, ScreenRefereeName, ScreenInvite, ScreenRefereeHome } from './src/screens/RefereeFlow';
import { ScreenAward } from './src/screens/Award';
import { ScreenChallenges } from './src/screens/ChallengeList';
import { ScreenFeedback } from './src/screens/Feedback';
import { WinPopup } from './src/components/WinPopup';
import { WelcomeNote } from './src/components/WelcomeNote';
import { ScreenWall, ScreenWallPerson } from './src/screens/Wall';
import { ScreenChat } from './src/screens/Chat';
import { StatusBar } from 'expo-status-bar';
import * as ExpoNotifications from 'expo-notifications';
import { targetOf, type Target } from './src/links';
import { MomiProvider, useMomi, isReferee } from './src/context/MomiContext';
import { BottomTabBar } from './src/components/BottomTabBar';
import { ScreenFocus, ScreenFocusTool } from './src/screens/Focus';
import {
  Screen1Welcome,
  Screen2Mode,
  Screen3Limits,
  Screen4Referee,
  Screen5Home,
  Screen6Crew,
} from './src/screens/Screens';
import { Screen7Leaderboard, Screen10Community } from './src/screens/Community';
import { ScreenChallenge } from './src/screens/Challenge';
import { Screen8RefereeAlert, Screen9Progress } from './src/screens/Progress';

/** Only once signed up, so nothing is pushed during onboarding. */
const Push = () => { usePush(); return null; };

// A browser has no last notification and the real hook throws there, which left the web preview blank
const useTapped = Platform.OS === 'web' ? () => null : ExpoNotifications.useLastNotificationResponse;

const Router: React.FC = () => {
  const { state, set, goTo, toastMessage, speech, locked, ready, back, leaving, setLeaving, guard } = useMomi();
  useAppIcon(state);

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
    // A referee has no limit or progress pages of their own
    goTo(isReferee(state) && ![16, 17, 21].includes(t.go) ? 21 : t.go);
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

  React.useEffect(() => {
    if (!ready || !state.onboarded) return;
    people().then((all) => set({ watching: all.some((p) => p.side === 'watching' && p.type === 'referee') })).catch(() => {});
  }, [ready, state.onboarded, state.screen === 5]);

  // The last tap on a notification, whether the app was open, in the background or closed
  const tapped = useTapped();
  const handled = React.useRef('');
  React.useEffect(() => {
    if (!ready || !tapped) return;
    const id = `${tapped.notification.request.identifier}:${tapped.notification.date}`;
    if (handled.current === id) return;
    handled.current = id;
    arrive.current(targetOf(tapped.notification.request.content.data));
    try { ExpoNotifications.clearLastNotificationResponse(); } catch { /* an older build keeps it; the id above stops a repeat */ }
  }, [ready, tapped]);

  // A notice that arrives while Momi is open is drawn here in the app's own style (src/push.ts keeps the system pop-up away)
  const [banner, setBanner] = React.useState<ExpoNotifications.Notification | null>(null);
  React.useEffect(() => {
    const sub = ExpoNotifications.addNotificationReceivedListener(setBanner);
    return () => sub.remove();
  }, []);
  React.useEffect(() => {
    if (!banner) return;
    const t = setTimeout(() => setBanner(null), 4500);
    return () => clearTimeout(t);
  }, [banner]);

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
      case 22:
        return <ScreenChallenge />;
      case 23:
        return <ScreenAward />;
      case 24:
        return <ScreenChallenges />;
      case 25:
        return <ScreenWall />;
      case 26:
        return <ScreenWallPerson />;
      case 27:
        return <ScreenFeedback />;
      case 28:
        return <ScreenChat />;
      case 29:
        return <ScreenFocus />;
      case 30:
        return <ScreenFocusTool />;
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
      {ready && !locked && state.screen === 5 && state.onboarded && state.welcomed && !isReferee(state) && <WinPopup />}
      {!locked && !state.welcomed && ((state.screen === 5 && state.onboarded) || (state.screen === 21 && state.refereeDone)) && (
        <WelcomeNote onDone={() => set({ welcomed: true })} onFeedback={() => goTo(27)} />
      )}
      {leaving && (
        <Popup title="Save your changes?" body="You have changes that are not saved yet." onClose={() => setLeaving(null)}>
          <TealButton label="Save changes" disabled={!guard.current?.valid} onPress={() => leave(true)} />
          <OutlineButton label="Discard" onPress={() => leave(false)} />
        </Popup>
      )}
      {banner && (
        <Rise key={banner.request.identifier} style={styles.banner}>
          <Press accessibilityRole="button" style={styles.card} onPress={() => { const data = banner.request.content.data; setBanner(null); arrive.current(targetOf(data)); }}>
            <Image source={require('./assets/icon.png')} style={styles.bannerIcon} />
            <View style={{ flex: 1 }}>
              <Text style={styles.toastTitle}>{banner.request.content.title}</Text>
              <Text style={styles.bannerBody}>{banner.request.content.body}</Text>
            </View>
          </Press>
        </Rise>
      )}
      {toastMessage && (
        <View style={styles.toast} pointerEvents="none">
          <View style={styles.toastDot}><Ionicons name={/saved|removed|paused|back on/i.test(toastMessage) ? 'checkmark' : 'information'} size={18} color="#FFFFFF" /></View>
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
  banner: { position: 'absolute', top: 10, left: 16, right: 16, zIndex: 5 },
  card: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: '#FFFFFF', paddingHorizontal: 14, paddingVertical: 12,
    borderRadius: 22, borderWidth: 2, borderColor: '#E8F3F5',
    boxShadow: '0px 10px 26px rgba(20,150,170,0.18)',
  },
  bannerIcon: { width: 42, height: 42, borderRadius: 21 },
  toastTitle: { color: '#0C1A4B', fontWeight: '900', fontSize: 14.5 },
  bannerBody: { color: '#35436C', fontWeight: '600', fontSize: 13, marginTop: 2 },
  toast: {
    position: 'absolute', bottom: 158, left: 20, right: 20,
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: '#FFFFFF', paddingHorizontal: 16, paddingVertical: 12,
    borderRadius: 22, borderWidth: 2, borderColor: '#E8F3F5',
    boxShadow: '0px 10px 26px rgba(20,150,170,0.18)',
  },
  toastDot: { width: 30, height: 30, borderRadius: 15, backgroundColor: '#05C3D1', alignItems: 'center', justifyContent: 'center' },
  toastText: { flex: 1, color: '#0C1A4B', fontWeight: '800', fontSize: 14.5 },
});
