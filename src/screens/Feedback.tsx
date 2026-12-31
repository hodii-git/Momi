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
import { Momi } from '../components/Momi';
import { picture, type Avatar } from '../components/avatars';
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
      <View style={[s.card, s.intro]}>
        <Momi mood="hi" size={84} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={s.title}>Talk to us</Text>
          <Text style={s.note}>Tell us what works and what doesn’t. Replies show up here.</Text>
        </View>
      </View>
      {!lines && !error && <Text style={[s.note, { textAlign: 'center' }]}>Loading…</Text>}
      {lines?.length === 0 && (
        <View style={[s.card, s.empty]}>
          <Momi mood="octopus.happy" size={110} />
          <Text style={s.title}>No messages yet</Text>
          <Text style={[s.note, { textAlign: 'center' }]}>Found a bug, or want something new? Write it below.</Text>
        </View>
      )}
      {lines?.map((l) => {
        const mine = l.from === 'user';
        return (
          <View key={l.at + l.from} style={[s.line, mine && { flexDirection: 'row-reverse' }]}>
            <Face mood={mine ? picture(state.featuredCrewId) : 'hi'} />
            <View style={[s.card, s.message, mine && s.mine]}>
              <Text style={s.who}>{`${mine ? 'You' : 'MOMI'} · ${new Date(l.at).toLocaleDateString('en', { month: 'short', day: 'numeric' })}`}</Text>
              <Text style={s.text}>{l.text}</Text>
            </View>
          </View>
        );
      })}
      {!!error && <Press onPress={() => setAttempt(attempt + 1)} style={s.card}><Text style={s.error}>{`${error} Try again`}</Text></Press>}
      <View style={[s.card, { gap: 12, marginTop: 6 }]}>
        <TextInput value={draft} onChangeText={setDraft} placeholder="Write to us" placeholderTextColor="#8C98B5" accessibilityLabel="Your message" multiline maxLength={1000} style={s.input} />
        <Text style={s.count}>{`${draft.length} / 1000 · up to 20 messages a day`}</Text>
        <TealButton label={sending ? 'Sending…' : 'Send'} onPress={send} disabled={sending || !draft.trim()} />
      </View>
    </RefreshScroll>
  );
};

const s = StyleSheet.create({
  pad: { paddingHorizontal: 20, paddingBottom: 28, gap: 12 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 22, padding: 16, borderWidth: 1, borderColor: '#D7EEF2', boxShadow: '0px 6px 18px rgba(20,150,170,0.12)' },
  empty: { alignItems: 'center', gap: 6, paddingVertical: 24 },
  count: { fontSize: 11.5, color: SOFT, textAlign: 'right' },
  intro: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { fontSize: 17, fontWeight: '900', color: INK },
  note: { fontSize: 13.5, color: SOFT },
  line: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  face: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#E3F8FD', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  message: { flexShrink: 1, gap: 4, paddingVertical: 12 },
  mine: { backgroundColor: '#E3F8FD', borderColor: '#A8E4EE' },
  who: { fontSize: 11.5, fontWeight: '800', color: '#00808F' },
  text: { fontSize: 14.5, color: INK },
  error: { fontSize: 13, color: '#C2410C', textAlign: 'center' },
  input: { backgroundColor: '#F4FBFC', borderRadius: 16, borderWidth: 1, borderColor: '#D7EEF2', padding: 14, minHeight: 90, textAlignVertical: 'top', color: INK, fontSize: 14.5 },
});

const Face = ({ mood }: { mood: Avatar }) => <View style={s.face}><Momi mood={mood} size={38} /></View>;
