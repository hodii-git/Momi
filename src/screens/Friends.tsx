// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
import React, { useCallback, useEffect, useState } from 'react';
import { AppState, StyleSheet, View } from 'react-native';
import { Text } from '../components/Text';
import { Header } from '../components/Header';
import { Page } from '../components/Page';
import { OutlineButton, TealButton } from '../components/Common';
import { Press } from '../components/Motion';
import { Momi } from '../components/Momi';
import type { Avatar } from '../components/avatars';
import { useMomi, fmtMins } from '../context/MomiContext';
import { API, ensureAccount, friends, leaderboard, removePerson, shareInvite, type BoardRow, type Friend } from '../api';

/** Add, list and remove friends, ranked by least time a day last week. */
export function Friends() {
  const { state, showToast } = useMomi();
  const [list, setList] = useState<Friend[] | null>(null);
  const [ranks, setRanks] = useState<BoardRow[]>([]);
  const [sharing, setSharing] = useState(true);
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState('');

  const load = useCallback(() => {
    setProblem('');
    Promise.all([friends(), leaderboard('friends', 'week')])
      .then(([f, b]) => { setList(f); setRanks(b?.rows ?? []); setSharing(!b || b.sharing); })
      .catch((e: Error) => setProblem(e.message));
  }, []);
  useEffect(() => {
    load();
    // Someone who accepts while the share sheet is open shows up on return
    const back = AppState.addEventListener('change', (s) => { if (s === 'active') load(); });
    return () => back.remove();
  }, [load]);

  const name = String(state.answers.name || '');
  const invite = async () => {
    setBusy(true);
    try {
      await ensureAccount(name, state.role);
      await shareInvite('friend', name);
      load();
    } catch (e) { showToast((e as Error).message); }
    setBusy(false);
  };
  const remove = (f: Friend) => removePerson(f.id).then(() => { setAsking(''); load(); }).catch((e: Error) => showToast(e.message));
  const rankOf = (f: Friend) => ranks.find((r) => r.userId === f.userId);
  const sorted = [...(list ?? [])].sort((a, b) => (rankOf(a)?.value ?? Infinity) - (rankOf(b)?.value ?? Infinity));

  return (
    <Page top={<Header title="Friends" back={7} />} footer={<TealButton label="Invite a friend" disabled={busy || !API} onPress={invite} />}>
      <Text style={styles.intro}>Friends compare average time a day. They never see your apps.</Text>
      {!API ? <Text style={styles.note}>Friends need Momi’s server, which this build is not connected to.</Text>
        : problem ? <View style={{ gap: 10 }}><Text style={styles.note}>{problem}</Text><OutlineButton label="Try again" onPress={load} /></View>
        : !list ? <Text style={styles.note}>Loading…</Text>
        : !list.length ? <View style={{ alignItems: 'center' }}><Momi mood="panda.hi" size={150} /><Text style={styles.note}>No friends yet. Send someone your invite link.</Text></View>
        : sorted.map((f) => {
          const r = rankOf(f);
          return (
            <View key={f.id} style={styles.card}>
              <Momi mood={(f.avatar || 'panda') as Avatar} size={44} />
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{f.displayName || 'Friend'}</Text>
                <Text style={styles.sub}>{r ? `${fmtMins(Math.round(r.value))} a day last week` : 'Not ranked yet'}</Text>
              </View>
              <Press accessibilityLabel={`Remove ${f.displayName || 'friend'}`} onPress={() => (asking === f.id ? remove(f) : setAsking(f.id))}>
                <Text style={styles.remove}>{asking === f.id ? 'Confirm' : 'Remove'}</Text>
              </Press>
            </View>
          );
        })}
      {!!list?.length && !sharing && <Text style={styles.note}>Switch leaderboards on in “What you share” to be ranked.</Text>}
    </Page>
  );
}

const styles = StyleSheet.create({
  intro: { fontSize: 15, fontWeight: '600', color: '#35436C', textAlign: 'center' },
  note: { fontSize: 14, fontWeight: '700', color: '#35436C', textAlign: 'center' },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#FFFFFF', borderRadius: 22, borderWidth: 1.5, borderColor: '#E6F2F8', padding: 12 },
  name: { fontSize: 16, fontWeight: '800', color: '#0C1A4B' },
  sub: { fontSize: 13, fontWeight: '600', color: '#35436C' },
  remove: { fontSize: 13, fontWeight: '800', color: '#C2410C', padding: 6 },
});
