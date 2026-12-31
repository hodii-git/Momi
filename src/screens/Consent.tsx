// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text, TextInput } from '../components/Text';
import { Header } from '../components/Header';
import { Page } from '../components/Page';
import { TealButton } from '../components/Common';
import { Press } from '../components/Motion';
import { picture } from '../components/avatars';
import { useMomi } from '../context/MomiContext';
import { API, mySharing, saveSharing } from '../api';

/** Ages decided 30 December (D-7). Strong language, when it is built, needs 18. */
export const SHARE_AGE = 13;

const INK = '#0C1A4B';
const SOFT = '#35436C';
const WHAT = {
  boards: { title: 'Leaderboards', sub: 'Compare with others', seen: ['Your display name and picture', 'Your country and region', 'Your score: average time, improvement and streak'] },
  wall: { title: 'Wall of Shame', sub: 'Share yours to see other people’s', seen: ['Your display name, picture and gender', 'Time in each limited app, per day', 'How many times you open each one, and for how long', 'Your limit and whether you went over', 'If your phone stops reporting for 3 days'] },
} as const;

/** The opt-in screen. Both switches start off, and nothing is sent until Save. */
export function Consent() {
  const { state, set, goBack, showToast, guard } = useMomi();
  const [saved, setSaved] = useState<{ wall: boolean; boards: boolean; displayName: string; country: string; region: string }>();
  const [draft, setDraft] = useState({ wall: false, boards: false, displayName: '', country: String(state.answers.country || ''), region: '' });
  const [problem, setProblem] = useState(API ? '' : 'Sharing needs MOMI’s server, which this build is not connected to.');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!API) return;
    mySharing().then((s) => {
      const now = { ...s, country: s.country || draft.country };
      setSaved(now); setDraft(now);
    }).catch((e: Error) => setProblem(e.message));
  }, []);

  const age = Number(state.answers.age || 0);
  const sharing = draft.wall || draft.boards;
  const dirty = !!saved && JSON.stringify(draft) !== JSON.stringify(saved);
  const name = draft.displayName.trim();
  // Switching everything off must always be possible, whatever else is missing
  const valid = (!sharing || (age >= SHARE_AGE && name.length >= 2)) && (!name || name.length >= 2);
  const save = async () => {
    setBusy(true);
    try {
      await saveSharing({ ...draft, displayName: name, country: draft.country.trim(), region: draft.region.trim() }, {
        name: String(state.answers.name || ''), role: state.role, avatar: picture(state.featuredCrewId), gender: String(state.answers.gender || ''),
      });
      guard.current = null;
      set({ answers: { ...state.answers, country: draft.country.trim() } });
      showToast('Saved ✓');
      goBack(6);
    } catch (e) {
      showToast((e as Error).message);
      setBusy(false);
    }
  };
  guard.current = dirty ? { valid, save } : null;
  useEffect(() => () => { guard.current = null; }, []);

  const field = (key: 'displayName' | 'country' | 'region', label: string, hint: string, max: number) => (
    <View style={{ gap: 6 }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput value={draft[key]} onChangeText={(t) => setDraft({ ...draft, [key]: t })} placeholder={hint} placeholderTextColor="#A9B6C6" maxLength={max} style={styles.input} />
    </View>
  );

  return (
    <Page top={<Header title="What you share" back={6} />} footer={<TealButton label={busy ? 'Saving…' : 'Save my choice'} disabled={busy || !dirty || !valid} onPress={save} />}>
      <Text style={styles.intro}>Nothing is shared unless you switch it on. You can switch it off at any time.</Text>
      {!!problem && <Text style={styles.problem}>{problem}</Text>}
      {(['boards', 'wall'] as const).map((key) => {
        const on = draft[key];
        const off = age < SHARE_AGE && !on;
        return (
          <Press key={key} accessibilityRole="switch" accessibilityState={{ checked: on }} disabled={off} onPress={() => setDraft({ ...draft, [key]: !on })} style={[styles.card, on && styles.cardOn]}>
            <View style={styles.head}>
              <View style={{ flex: 1 }}>
                <Text style={styles.title}>{WHAT[key].title}</Text>
                <Text style={styles.sub}>{WHAT[key].sub}</Text>
              </View>
              <View style={[styles.switch, on && styles.switchOn]}><View style={[styles.knob, on && { alignSelf: 'flex-end' }]} /></View>
            </View>
            <Text style={styles.sees}>Others will see:</Text>
            {WHAT[key].seen.map((line) => (
              <View key={line} style={styles.line}><Ionicons name="eye-outline" size={16} color="#00AFC4" /><Text style={styles.lineText}>{line}</Text></View>
            ))}
          </Press>
        );
      })}
      <Text style={styles.never}>Never shown: your real name, email, or the times of day you used an app.</Text>
      {age < SHARE_AGE && <Text style={styles.problem}>{`Sharing is for ages ${SHARE_AGE} and up. Check your age in Edit profile.`}</Text>}
      {field('displayName', sharing ? 'Display name' : 'Display name (needed to share)', 'What others will call you', 20)}
      {field('country', 'Country (optional)', 'Country', 60)}
      {field('region', 'Region or city (optional)', 'Region', 60)}
    </Page>
  );
}

const styles = StyleSheet.create({
  intro: { fontSize: 15, fontWeight: '600', color: SOFT, textAlign: 'center' },
  problem: { fontSize: 14, fontWeight: '700', color: '#C2410C', textAlign: 'center' },
  card: { backgroundColor: '#FFFFFF', borderRadius: 24, borderWidth: 2, borderColor: '#E6F2F8', padding: 16, gap: 8 },
  cardOn: { borderColor: '#14CFE0', backgroundColor: '#F1FDFE' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { fontSize: 18, fontWeight: '800', color: INK },
  sub: { fontSize: 13, fontWeight: '600', color: SOFT },
  switch: { width: 52, height: 30, borderRadius: 15, padding: 3, backgroundColor: '#D5E3E7', justifyContent: 'center' },
  switchOn: { backgroundColor: '#01C3CC' },
  knob: { width: 24, height: 24, borderRadius: 12, backgroundColor: '#FFFFFF' },
  sees: { fontSize: 13, fontWeight: '800', color: INK, marginTop: 4 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  lineText: { flex: 1, fontSize: 13.5, fontWeight: '600', color: SOFT },
  never: { fontSize: 13, fontWeight: '700', color: SOFT, textAlign: 'center' },
  label: { fontSize: 14, fontWeight: '800', color: INK },
  input: { height: 52, borderRadius: 18, borderWidth: 1.5, borderColor: '#DDEFF5', backgroundColor: '#FFFFFF', paddingHorizontal: 16, fontSize: 16, color: INK },
});
