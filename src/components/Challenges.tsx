/** The challenge list on Community, with a join button on each (P4-17). */
import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from './Text';
import { Press } from './Motion';
import { useMomi } from '../context/MomiContext';
import { API, challenges, joinChallenge, type Challenge } from '../api';
import { RULES, timeLeft } from '../challengeText';
import { THEMES } from '../challengeTheme';

export function Challenges() {
  const { state, set, goTo, showToast } = useMomi();
  const [list, setList] = useState<Challenge[] | null>(null);
  const [note, setNote] = useState('Loading…');
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState('');
  const [attempt, setAttempt] = useState(0);
  const share = () => { set({ page: 'sharing' }); goTo(16); };

  useEffect(() => {
    let current = true;
    setFailed(false);
    if (!API) return setNote('Challenges need MOMI’s server, which this build is not connected to.');
    challenges().then((found) => {
      if (!current) return;
      setList(found && [...found.current, ...found.next]);
      setNote(found ? '' : 'Switch leaderboards on to see and join challenges.');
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
      if (message.startsWith('Switch leaderboards on')) share();
    }
    setBusy('');
  };

  return (
    <View style={{ gap: 10 }}>
      {!!note && (
        <Press onPress={() => (failed ? setAttempt(attempt + 1) : API && share())} style={styles.card}>
          <Text style={[styles.small, { flex: 1 }]}>{note}{failed ? ' Tap to try again.' : ''}</Text>
        </Press>
      )}
      {list?.map((c) => {
        const th = THEMES[c.kind];
        return (
          <Press key={c.id} onPress={() => { set({ page: c.id }); goTo(22); }} style={[styles.card, { backgroundColor: th.bg }]}>
            <View style={[styles.star, { backgroundColor: th.dot }]}><Ionicons name={th.icon} size={22} color="#FFFFFF" /></View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.kind, { color: th.ink }]}>{th.label}</Text>
              <Text style={styles.name}>{c.title}</Text>
              <Text style={styles.small}>{RULES[c.metric].short}</Text>
              <Text style={[styles.when, { color: th.ink }]}>{timeLeft(c)}</Text>
            </View>
            {c.joined
              ? <View style={styles.joined}><Text style={[styles.joinedText, { color: th.ink }]}>Joined ✓</Text></View>
              : <Press accessibilityLabel={`Join ${c.title}`} onPress={() => join(c)} style={[styles.join, { backgroundColor: th.ink }]}><Text style={styles.joinText}>{busy === c.id ? '…' : 'Join'}</Text></Press>}
          </Press>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 22, backgroundColor: '#E9E2FD' },
  star: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#8B63E8', alignItems: 'center', justifyContent: 'center' },
  kind: { fontSize: 11, fontWeight: '900', letterSpacing: 0.8, textTransform: 'uppercase' },
  name: { fontSize: 16, fontWeight: '800', color: '#0C1A4B' },
  small: { fontSize: 13, fontWeight: '600', color: '#35436C' },
  when: { fontSize: 12, fontWeight: '800', color: '#6C4FD8', marginTop: 2 },
  join: { backgroundColor: '#6C4FD8', borderRadius: 999, paddingHorizontal: 16, paddingVertical: 9 },
  joinText: { color: '#FFFFFF', fontWeight: '900', fontSize: 13.5 },
  joined: { backgroundColor: '#FFFFFF', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8 },
  joinedText: { color: '#6C4FD8', fontWeight: '900', fontSize: 12.5 },
});
