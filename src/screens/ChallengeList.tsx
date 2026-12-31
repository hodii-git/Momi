// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
/** Every challenge on show, grouped by how long it lasts, with how many people are in each (P4-31). */
import { EmptyState } from '../components/EmptyState';
import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '../components/Text';
import { RefreshScroll } from '../components/Refresh';
import { Header } from '../components/Header';
import { Press } from '../components/Motion';
import { Momi } from '../components/Momi';
import { useMomi } from '../context/MomiContext';
import { API, challenges, joinChallenge, type Challenge } from '../api';
import { RULES, people, standing, timeLeft } from '../challengeText';
import { THEMES, type ChallengeKind } from '../challengeTheme';
import { ChallengeIcon } from '../components/ChallengeIcon';

const SECTIONS: [ChallengeKind, string, string][] = [
  ['hourly', 'Right now', 'New ones every 3 hours'], ['daily', 'Today', 'New ones every day'], ['weekly', 'This week', 'New ones every Monday'],
  ['monthly', 'This month', 'New ones every month'], ['annual', 'This year', 'For the long run'],
];

const CAST = { hourly: 'fox.happy', daily: 'panda.hi', weekly: 'deer.clap', monthly: 'bear.happy', annual: 'hippo.great' } as const;

export const ScreenChallenges: React.FC = () => {
  const { state, set, goTo, showToast } = useMomi();
  const [list, setList] = useState<Challenge[] | null>(null);
  const [note, setNote] = useState('Loading…');
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    setFailed(false);
    if (!API) return setNote('Challenges need Momi’s server, which this build is not connected to.');
    challenges().then((found) => {
      if (!current) return;
      setList(found && found.current);
      setNote(found ? '' : 'Your account is still being set up. Pull down to try again.');
    }).catch((e: Error) => { if (current) { setNote(e.message); setFailed(true); } });
    return () => { current = false; };
  }, [attempt]);

  const join = async (c: Challenge) => {
    if (busy) return;
    setBusy(c.id);
    try {
      await joinChallenge(c.id, { name: state.answers.name || '', role: 'user' });
      showToast('You’re in ✓');
      setAttempt((n) => n + 1);
    } catch (e) {
      const message = (e as Error).message;
      showToast(message);
      if (message.startsWith('Switch leaderboards on')) { set({ page: 'sharing' }); goTo(16); }
    }
    setBusy('');
  };

  return (
    <RefreshScroll style={{ flex: 1 }} contentContainerStyle={s.pad} header={<Header back={10} title="Challenges" />}>
      <View style={s.cast}>
        <Momi mood="lion.happy" size={96} />
        <Momi mood="hooray" size={140} />
        <Momi mood="owl.clap" size={96} />
      </View>
      {!failed && list?.length === 0 ? <EmptyState title="No challenges yet" text={note || 'New ones show up here.'} mood="lion" /> : !!note && (
        <Press onPress={() => failed && setAttempt(attempt + 1)} style={s.card}>
          <Text style={[s.small, { flex: 1 }]}>{note}{failed ? ' Tap to try again.' : ''}</Text>
        </Press>
      )}
      {SECTIONS.map(([kind, head, sub]) => {
        const mine = list?.filter((c) => c.kind === kind) ?? [];
        if (!mine.length) return null;
        const th = THEMES[kind];
        return (
          <View key={kind} style={{ gap: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Momi mood={CAST[kind]} size={58} />
              <View style={{ flex: 1 }}><Text style={s.head}>{head}</Text><Text style={s.small}>{sub}</Text></View>
            </View>
            {mine.map((c) => (
              <Press key={c.id} onPress={() => { set({ page: c.id }); goTo(22); }} style={[s.card, { backgroundColor: th.bg }]}>
                <ChallengeIcon app={c.app} size={48} />
                <View style={{ flex: 1 }}>
                  <Text style={s.name}>{c.title}</Text>
                  {!c.about && <Text style={s.small}>{RULES[c.metric].short}</Text>}
                  <Text style={[s.when, { color: th.ink }]}>{`${people(c.people)} · ${c.progress ? standing(c) : timeLeft(c)}`}</Text>
                </View>
                {c.joined
                  ? <Ionicons name="checkmark-circle" size={28} color={th.ink} accessibilityLabel="Joined" />
                  : <Press accessibilityLabel={`Join ${c.title}`} onPress={() => join(c)} style={[s.join, { backgroundColor: th.ink }]}><Text style={s.joinText}>{busy === c.id ? '…' : 'Join'}</Text></Press>}
              </Press>
            ))}
          </View>
        );
      })}
    </RefreshScroll>
  );
};

const s = StyleSheet.create({
  pad: { paddingHorizontal: 20, paddingBottom: 28, gap: 18 },
  cast: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center' },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 22, backgroundColor: '#FFFFFF', borderWidth: 2, borderColor: '#E3F1F4' },
  dot: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  head: { fontSize: 18, fontWeight: '900', color: '#0C1A4B' },
  name: { fontSize: 15, fontWeight: '800', color: '#0C1A4B' },
  small: { fontSize: 13, fontWeight: '600', color: '#35436C' },
  when: { fontSize: 12, fontWeight: '800', marginTop: 3 },
  join: { borderRadius: 999, paddingHorizontal: 16, paddingVertical: 9 },
  joinText: { color: '#FFFFFF', fontWeight: '900', fontSize: 13.5 },
});
