// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
/** Feedback as a chat: what I sent and what came back (P5-01). */
import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../components/Text';
import { RefreshScroll } from '../components/Refresh';
import { Header } from '../components/Header';
import { TealButton } from '../components/Common';
import { Press } from '../components/Motion';
import { useMomi } from '../context/MomiContext';
import { ensureAccount, myFeedback, sendFeedback, type FeedbackLine } from '../api';

const INK = '#0C1A4B';
const SOFT = '#35436C';

export const ScreenFeedback: React.FC = () => {
  const { state } = useMomi();
  const [lines, setLines] = useState<FeedbackLine[] | null>(null);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    setError('');
    myFeedback().then((all) => current && setLines(all)).catch((e: Error) => current && setError(e.message));
    return () => { current = false; };
  }, [attempt]);

  const send = async () => {
    const text = draft.trim();
    if (!text || sending) return;
    setSending(true);
    setError('');
    try {
      await ensureAccount(state.answers.name || 'MOMI user', state.role === 'referee' ? 'referee' : 'user');
      await sendFeedback(text);
      setDraft('');
      setAttempt((n) => n + 1);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSending(false);
    }
  };

  return (
    <RefreshScroll style={{ flex: 1 }} contentContainerStyle={s.pad} header={<Header back={16} title="Feedback" />}>
      {!lines && !error && <Text style={s.note}>Loading…</Text>}
      {lines?.length === 0 && <Text style={s.note}>Tell us what works and what doesn’t. Replies show up here.</Text>}
      {lines?.map((l) => (
        <View key={l.at + l.from} style={[s.bubble, l.from === 'user' ? s.mine : s.theirs]}>
          <Text style={[s.text, l.from === 'user' && { color: '#FFFFFF' }]}>{l.text}</Text>
          <Text style={[s.when, l.from === 'user' && { color: '#E0FBFF' }]}>{`${l.from === 'user' ? 'You' : 'MOMI'} · ${new Date(l.at).toLocaleDateString('en', { month: 'short', day: 'numeric' })}`}</Text>
        </View>
      ))}
      {!!error && <Press onPress={() => setAttempt(attempt + 1)}><Text style={s.error}>{`${error} Try again`}</Text></Press>}
      <TextInput value={draft} onChangeText={setDraft} placeholder="Write to us" placeholderTextColor="#8C98B5" accessibilityLabel="Your message" multiline maxLength={1000} style={s.input} />
      <TealButton label={sending ? 'Sending…' : 'Send'} onPress={send} disabled={sending || !draft.trim()} />
    </RefreshScroll>
  );
};

const s = StyleSheet.create({
  pad: { paddingHorizontal: 20, paddingBottom: 28, gap: 10 },
  note: { fontSize: 14, color: SOFT, textAlign: 'center' },
  bubble: { maxWidth: '85%', borderRadius: 20, paddingHorizontal: 14, paddingVertical: 10, gap: 4 },
  mine: { alignSelf: 'flex-end', backgroundColor: '#00AFC4' },
  theirs: { alignSelf: 'flex-start', backgroundColor: '#FFFFFF' },
  text: { fontSize: 14.5, color: INK },
  when: { fontSize: 11, color: SOFT },
  error: { fontSize: 13, color: '#C2410C', textAlign: 'center' },
  input: { backgroundColor: '#FFFFFF', borderRadius: 18, padding: 14, minHeight: 90, textAlignVertical: 'top', color: INK, fontSize: 14.5 },
});
