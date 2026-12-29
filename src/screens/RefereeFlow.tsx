import { Header } from '../components/Header';
import { PrivacyPage } from '../components/PrivacyPage';
import { Confirm } from '../components/Confirm';
// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
/** Choosing what to sign up as, and the short sign-up for someone who only watches. */
import React, { useCallback, useEffect, useState } from 'react';
import { View, StyleSheet, BackHandler, ScrollView } from 'react-native';
import * as Notifications from 'expo-notifications';
import { Text, TextInput } from '../components/Text';
import { BackButton, TealButton, SplashDrops, OutlineButton } from '../components/Common';
import { Page } from '../components/Page';
import { Momi } from '../components/Momi';
import { Press, Rise } from '../components/Motion';
import { useMomi } from '../context/MomiContext';
import { API, Person, acceptInvite, ensureAccount, people, readInvite } from '../api';
import { ScreenId } from '../types';
import { styles } from './Screens';
import { WatchedProgress } from './Progress';

const top = (back: ScreenId) => <View style={local.top}><BackButton fallback={back} /><SplashDrops /></View>;
const Head = ({ title, sub }: { title: string; sub: string }) => (
  <Rise><Text style={local.title}>{title}</Text><Text style={local.sub}>{sub}</Text></Rise>
);

export const ScreenRole: React.FC = () => {
  const { set, goTo, cheer } = useMomi();
  const user = () => { set({ role: 'user', question: 0 }); goTo(11); };
  const referee = () => { set({ role: 'referee' }); cheer('A referee! Someone is lucky to have you.', 'refereeBear', () => goTo(19)); };
  return (
    <Page clouds plain top={top(1)}>
      <Head title="What brings you here?" sub="Pick one to sign up." />
      {([['welcome', 'My own screen time', 'Set limits and get your time back.', user], ['clap', 'I’m a referee', 'Help someone else stay honest. Free.', referee]] as const).map(([mood, title, desc, go]) => (
        <Press key={title} onPress={go} style={[styles.modeCard, { marginTop: 14 }]}>
          <Momi mood={mood} size={100} />
          <View style={{ flex: 1 }}><Text style={styles.cardTitle}>{title}</Text><Text style={styles.cardDesc}>{desc}</Text></View>
        </Press>
      ))}
    </Page>
  );
};

export const ScreenRefereeName: React.FC = () => {
  const { state, set, goTo, cheer } = useMomi();
  const name = String(state.answers.name || '');
  const ok = name.trim().length > 1;
  const next = () => ok && cheer(`Nice to meet you, ${name.trim()}. Let's look out for them together.`, 'mamaMomi', () => goTo(20));
  return (
    <Page clouds plain top={top(18)} footer={<TealButton big label="Continue →" disabled={!ok} onPress={next} />}>
      <Head title="What should we call you?" sub="So they know who is watching out for them." />
      <Rise delay={80} style={{ alignItems: 'center' }}><Momi mood="hi" size={180} /></Rise>
      <TextInput value={name} onChangeText={(v) => set({ answers: { ...state.answers, name: v } })} placeholder="Your name" placeholderTextColor="#8C98B5"
        maxLength={30} returnKeyType="go" onSubmitEditing={next} style={styles.input} />
    </Page>
  );
};

/** Shows who sent the invite link that was opened. */
export const ScreenInvite: React.FC = () => {
  const { state, set, goTo, showToast } = useMomi();
  const token = state.pendingInvite;
  const [from, setFrom] = useState('');
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    setFrom(''); setProblem('');
    if (token) readInvite(token).then((i) => setFrom(i.from || 'Someone')).catch((e: Error) => setProblem(e.message));
  }, [token]);

  const finish = async () => {
    await Notifications.requestPermissionsAsync().catch(() => {});
    // A user who accepted a partner's invite goes back to their own home
    if (state.onboarded) return goTo(5);
    set({ refereeDone: true, history: [] });
    goTo(21, false);
  };
  const accept = async () => {
    setBusy(true);
    try {
      await ensureAccount(String(state.answers.name || ''), state.role);
      await acceptInvite(token);
      set({ pendingInvite: '' });
      await finish();
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Page clouds plain top={top(19)} footer={from
      ? <TealButton big label={busy ? 'One moment…' : 'Accept and allow notifications'} disabled={busy} onPress={accept} />
      : <TealButton big label="Continue →" onPress={() => { set({ pendingInvite: '' }); finish(); }} />}>
      <Head title={from ? `${from} invited you` : 'Open your invite link'}
        sub={from ? 'You will see how they are doing with their screen time.' : problem || 'Tap the link they sent you, and it opens here. You can also do this later.'} />
      <Rise delay={80} style={{ alignItems: 'center' }}><Momi mood={problem ? 'sad' : 'clap'} size={200} /></Rise>
    </Page>
  );
};

export const ScreenRefereeHome: React.FC = () => {
  const { state, set, goTo, showToast } = useMomi();
  const [list, setList] = useState<Person[] | null>(null);
  const load = useCallback(() => {
    people().then((all) => setList(all.filter((p) => p.side === 'watching'))).catch((e: Error) => { setList([]); showToast(e.message); });
  }, [showToast]);
  useEffect(load, [load]);
  const [open, setOpen] = useState<Person | null>(null);
  const track = () => { set({ role: 'user', refereeDone: false, question: 0 }); goTo(11); };
  const shown = state.watch ?? open;
  const close = () => { set({ watch: null }); setOpen(null); };
  // The phone's Back button returns to the list, not out of the app
  useEffect(() => {
    if (!shown) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { close(); return true; });
    return () => sub.remove();
  });
  if (shown) {
    const picker = (list?.length ?? 0) > 1 && (
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {list!.map((p) => {
          const on = p.userId === shown.userId;
          return (
            <Press key={p.id} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => { set({ watch: null }); setOpen(p); }} style={[local.chip, on && local.chipOn]}>
              <Text style={[local.chipText, on && { color: '#FFFFFF' }]}>{p.name || 'Your person'}</Text>
            </Press>
          );
        })}
      </ScrollView>
    );
    return <WatchedProgress key={shown.userId} person={shown} onBack={close} picker={picker} />;
  }
  return (
    <Page clouds plain center top={<View style={{ height: 36 }} />} footerStyle={local.footer} footer={<TealButton big label="Track my own screen time" onPress={track} />}>
      <Rise style={local.card}>
        <Text style={local.title}>{`Hi ${state.answers.name || 'there'}`}</Text>
        <Text style={local.sub}>{list && !list.length ? (API ? 'No one yet. Ask them for an invite link, then tap it.' : 'No one yet. Connecting opens once MOMI’s server is live.') : 'The people you are watching out for.'}</Text>
      </Rise>
      {!list?.length && <Rise delay={80} style={{ alignItems: 'center' }}><Momi mood="wink" size={220} /></Rise>}
      {list?.map((p) => (
        <Press key={p.id} accessibilityRole="button" onPress={() => setOpen(p)} style={[styles.modeCard, { marginTop: 12 }]}>
          <Momi mood="hi" size={70} />
          <View style={{ flex: 1 }}><Text style={styles.cardTitle}>{p.name || 'Your person'}</Text><Text style={styles.cardDesc}>Tap to see how their week is going.</Text></View>
        </Press>
      ))}
    </Page>
  );
};

const local = StyleSheet.create({
  chip: { paddingHorizontal: 16, height: 38, borderRadius: 19, backgroundColor: '#EAF6F8', alignItems: 'center', justifyContent: 'center' },
  chipOn: { backgroundColor: '#05C3D1' },
  chipText: { fontSize: 14, fontWeight: '800', color: '#0C1A4B' },
  card: { backgroundColor: '#FFFFFF', borderRadius: 24, borderWidth: 2, borderColor: '#E8F3F5', paddingHorizontal: 20, paddingVertical: 18 },
  footer: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 56 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingTop: 16, minHeight: 56 },
  title: { fontSize: 29, lineHeight: 36, fontWeight: '800', color: '#0C1A4B', textAlign: 'center' },
  sub: { fontSize: 16, lineHeight: 23, fontWeight: '500', color: '#35436C', textAlign: 'center', marginTop: 6 },
});

/** A referee's Profile tab: nothing about limits or blocking, which they do not have. */
export function RefereeProfile() {
  const { state, set, goTo, reset } = useMomi();
  const [erasing, setErasing] = useState(false);
  const [policy, setPolicy] = useState(false);
  if (policy) return <PrivacyPage onClose={() => setPolicy(false)} />;
  return (
    <Page top={<Header title="Profile" back={21} />}>
      <View style={local.card}><Text style={local.title}>{state.answers.name || 'Referee'}</Text><Text style={local.sub}>You are a referee.</Text></View>
      <TealButton label="Track my own screen time" onPress={() => { set({ role: 'user', refereeDone: false, question: 0 }); goTo(11); }} />
      <OutlineButton label="Read the privacy policy" onPress={() => setPolicy(true)} />
      <OutlineButton label="Erase everything" onPress={() => setErasing(true)} />
      {erasing && <Confirm onClose={() => setErasing(false)} ask={{ title: 'Erase everything?', body: 'Your profile and your online account, with its links, will be removed. You need to be online.', action: 'Continue', then: { title: 'This cannot be undone', body: 'Deleted data cannot be brought back.', action: 'Erase everything', word: 'ERASE', run: reset } }} />}
    </Page>
  );
}
