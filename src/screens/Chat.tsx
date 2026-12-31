// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
/** The community chat (P5-07): one room, with report, block and delete on every message. */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Keyboard, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Text, TextInput } from '../components/Text';
import { Header } from '../components/Header';
import { OutlineButton, TealButton } from '../components/Common';
import { Popup } from '../components/Limits';
import { Confirm, type Ask } from '../components/Confirm';
import { Press, Rise } from '../components/Motion';
import { Momi } from '../components/Momi';
import { DESIGN_WIDTH } from '../components/Frame';
import { picture, type Avatar } from '../components/avatars';
import { useMomi } from '../context/MomiContext';
import { API, blockPerson, chatDelete, chatName, chatPage, chatReport, chatSend, joinChat, type ChatMessage } from '../api';

const INK = '#0C1A4B', SOFT = '#35436C', TEAL = '#05C3D1';
const MAX = 500;
/** A colour each, so a busy room is easy to follow: [behind the face, the name] */
const TINTS = [['#D6F6F8', '#00808F'], ['#FFF0D2', '#A86200'], ['#ECE7FF', '#5B41C9'], ['#FFE3EC', '#C2306A'], ['#E1F7D9', '#3C7D14'], ['#E2EEFF', '#2563B8']];
const tint = (id: string) => TINTS[[...id].reduce((n, c) => n + c.charCodeAt(0), 0) % TINTS.length];
const clock = (at: number) => new Date(at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
const day = (at: number) => {
  const date = new Date(at).toDateString();
  if (date === new Date().toDateString()) return 'Today';
  if (date === new Date(Date.now() - 86_400_000).toDateString()) return 'Yesterday';
  return new Date(at).toLocaleDateString('en', { weekday: 'short', month: 'short', day: 'numeric' });
};
const STARTERS = ['Hi everyone 👋', 'Day one. Wish me luck!', 'Under my limit today 🎉'];
const RULES = ['Be kind. No insults or swearing.', 'No links, phone numbers or email addresses.', 'Never share where you live or study.', 'Press and hold a message to report or block.'];

export const ScreenChat: React.FC = () => {
  const { state, showToast } = useMomi();
  const [name, setName] = useState<string | null>(null); // null while we find out
  const [wanted, setWanted] = useState(String(state.answers.name || '').slice(0, 20));
  const [messages, setMessages] = useState<ChatMessage[] | null>(null);
  const [more, setMore] = useState(false);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [picked, setPicked] = useState<ChatMessage | null>(null);
  const [reporting, setReporting] = useState(false);
  const [rules, setRules] = useState(false);
  const [ask, setAsk] = useState<Ask | null>(null);
  const [keyboard, setKeyboard] = useState(0);
  const { width } = useWindowDimensions();
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const atEnd = useRef(true);

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', (e) => setKeyboard(e.endCoordinates.height));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboard(0));
    return () => { show.remove(); hide.remove(); };
  }, []);

  const findName = useCallback(() => {
    if (!API) return;
    setError('');
    chatName().then(setName).catch((e: Error) => setError(e.message));
  }, []);
  useEffect(findName, [findName]);

  // The newest page replaces what it covers; older pages already loaded stay above it
  const refresh = useCallback(async () => {
    try {
      const page = await chatPage();
      setMessages((old) => {
        const from = page.messages[0]?.at;
        const older = page.more && old && from ? old.filter((m) => m.at < from) : [];
        if (!older.length) setMore(page.more);
        return [...older, ...page.messages];
      });
      setError('');
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);
  useEffect(() => {
    if (!name) return;
    refresh();
    const timer = setInterval(() => { if (AppState.currentState === 'active') refresh(); }, 8000);
    return () => clearInterval(timer);
  }, [name, refresh]);

  const earlier = async () => {
    if (!messages?.length) return;
    atEnd.current = false;
    try {
      const page = await chatPage(messages[0].at);
      setMessages((now) => [...page.messages, ...(now ?? [])]);
      setMore(page.more);
    } catch (e) {
      showToast((e as Error).message);
    }
  };

  const join = async () => {
    const chosen = wanted.trim();
    if (chosen.length < 2 || busy) return;
    setBusy(true);
    try {
      await joinChat(chosen, String(state.answers.name || ''), state.role, picture(state.featuredCrewId));
      setName(chosen);
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const send = async (text = draft) => {
    if (!text.trim() || busy) return;
    setBusy(true);
    try {
      const sent = await chatSend(text.trim());
      atEnd.current = true;
      setMessages((now) => [...(now ?? []), sent]);
      setDraft((now) => (now === text ? '' : now));
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const close = () => { setPicked(null); setReporting(false); };
  const drop = (test: (m: ChatMessage) => boolean) => setMessages((now) => now?.filter((m) => !test(m)) ?? null);
  const report = (reason: string) => {
    const m = picked!;
    close();
    chatReport(m.id, reason).then(() => { drop((x) => x.id === m.id); showToast('Reported. Thank you.'); }).catch((e: Error) => showToast(e.message));
  };
  const block = () => {
    const m = picked!;
    close();
    setAsk({ title: `Block ${m.name}?`, body: 'You will not see each other anywhere, and any connection between you ends.', action: 'Block', run: () => blockPerson(m.userId).then(() => drop((x) => x.userId === m.userId)).catch((e: Error) => showToast(e.message)) });
  };
  const remove = () => {
    const m = picked!;
    close();
    chatDelete(m.id).then(() => drop((x) => x.id === m.id)).catch((e: Error) => showToast(e.message));
  };

  // The keyboard covers the bottom of the screen, tabs included, so the writing box moves above it
  const lift = keyboard ? Math.max(0, keyboard / (width / DESIGN_WIDTH) - 64) : 0;

  return (
    <View style={{ flex: 1, paddingBottom: lift }}>
      <Header back={10} title="Community chat" right={
        <Press accessibilityLabel="Chat rules" onPress={() => setRules(true)} style={s.icon}><Ionicons name="shield-checkmark-outline" size={27} color={INK} /></Press>} />

      {!API || !name ? (
        <ScrollView contentContainerStyle={s.pad} keyboardShouldPersistTaps="handled">
          {!API && <Text style={s.note}>Chat needs Momi’s server, which this build is not connected to.</Text>}
          {API && name === null && !error && <Text style={s.note}>Loading…</Text>}
          {!!error && <Press onPress={findName} style={s.card}><Text style={s.error}>{`${error} Try again`}</Text></Press>}
          {API && name === '' && (
            <Rise style={[s.card, { alignItems: 'center', gap: 14, paddingVertical: 24 }]}>
              <View style={s.faces}>
                <View style={[s.bigFace, { backgroundColor: '#FFF0D2', marginRight: -18 }]}><Momi mood="fox.happy" size={76} /></View>
                <View style={[s.bigFace, s.front]}><Momi mood="hi" size={98} /></View>
                <View style={[s.bigFace, { backgroundColor: '#ECE7FF', marginLeft: -18 }]}><Momi mood="panda.hi" size={76} /></View>
              </View>
              <Text style={s.title}>Join the conversation</Text>
              <Text style={s.note}>Pick the name others will see. Your real name stays private.</Text>
              <TextInput value={wanted} onChangeText={setWanted} maxLength={20} placeholder="Display name" placeholderTextColor="#8C98B5" accessibilityLabel="Display name" style={s.nameBox} />
              <TealButton big label={busy ? 'Joining…' : 'Join the chat'} disabled={busy || wanted.trim().length < 2} onPress={join} style={{ alignSelf: 'stretch' }} />
            </Rise>
          )}
        </ScrollView>
      ) : (
        <>
          <ScrollView ref={scroll} style={{ flex: 1 }} contentContainerStyle={s.pad} keyboardShouldPersistTaps="handled" scrollEventThrottle={64}
            onScroll={({ nativeEvent: n }) => { atEnd.current = n.contentSize.height - n.contentOffset.y - n.layoutMeasurement.height < 60; }}
            onContentSizeChange={() => atEnd.current && scroll.current?.scrollToEnd({ animated: false })}>
            {more && <Press onPress={earlier} style={s.pill}><Text style={s.pillText}>Earlier messages</Text></Press>}
            {!messages && !error && <Text style={s.note}>Loading…</Text>}
            {!!error && <Press onPress={refresh} style={s.card}><Text style={s.error}>{`${error} Try again`}</Text></Press>}
            {messages?.length === 0 && (
              <Rise style={{ alignItems: 'center', gap: 8, paddingTop: 50 }}>
                <Momi mood="hi" size={150} />
                <Text style={s.title}>It’s quiet in here</Text>
                <Text style={s.note}>Be the first to say something.</Text>
              </Rise>
            )}
            {messages?.map((m, i) => {
              const before = messages[i - 1];
              const newDay = !before || day(before.at) !== day(m.at);
              const first = newDay || before.userId !== m.userId || m.at - before.at > 300_000;
              const [soft, strong] = tint(m.userId);
              return (
                <React.Fragment key={m.id}>
                  {newDay && <View style={s.pill}><Text style={s.pillText}>{day(m.at)}</Text></View>}
                  <View style={[s.line, m.mine && { justifyContent: 'flex-end' }, !first && { marginTop: -6 }]}>
                    {!m.mine && (first
                      ? <View style={[s.face, { backgroundColor: soft }]}><Momi mood={(m.avatar || 'idle') as Avatar} size={38} /></View>
                      : <View style={{ width: 40 }} />)}
                    <Press onLongPress={() => setPicked(m)} accessibilityLabel={`${m.mine ? 'You' : m.name}: ${m.text}`} accessibilityHint="Press and hold for options" style={{ maxWidth: '78%' }}>
                      {m.mine ? (
                        <LinearGradient colors={['#08C9D3', '#00AEBB']} style={[s.bubble, s.mine]}>
                          <Text style={[s.text, { color: '#FFFFFF' }]}>{m.text}</Text>
                          <Text style={[s.time, { color: '#DBF9FB' }]}>{clock(m.at)}</Text>
                        </LinearGradient>
                      ) : (
                        <View style={[s.bubble, s.theirs]}>
                          {first && <Text style={[s.who, { color: strong }]}>{m.name}</Text>}
                          <Text style={s.text}>{m.text}</Text>
                          <Text style={s.time}>{clock(m.at)}</Text>
                        </View>
                      )}
                    </Press>
                  </View>
                </React.Fragment>
              );
            })}
          </ScrollView>

          <View style={s.foot}>
            {messages?.length === 0 && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }} keyboardShouldPersistTaps="handled">
                {STARTERS.map((t) => <Press key={t} onPress={() => send(t)} style={s.starter}><Text style={s.starterText}>{t}</Text></Press>)}
              </ScrollView>
            )}
            {draft.length > MAX - 100 && <Text style={[s.count, draft.length >= MAX && { color: '#C2410C' }]}>{`${draft.length} / ${MAX}`}</Text>}
            <View style={s.composer}>
              <TextInput value={draft} onChangeText={setDraft} multiline numberOfLines={1} maxLength={MAX} placeholder="Say something kind" placeholderTextColor="#8C98B5" accessibilityLabel="Your message" style={s.input} />
              <Press accessibilityRole="button" accessibilityLabel="Send" disabled={busy || !draft.trim()} onPress={() => send()}>
                <LinearGradient colors={busy || !draft.trim() ? ['#D5E3E7', '#D5E3E7'] : ['#08C9D3', '#00AEBB']} style={s.send}>
                  <Ionicons name="send" size={19} color="#FFFFFF" />
                </LinearGradient>
              </Press>
            </View>
          </View>
        </>
      )}

      {picked && (
        <Popup title={reporting ? 'Why report it?' : picked.mine ? 'Your message' : picked.name} body={`“${picked.text.length > 90 ? `${picked.text.slice(0, 90)}…` : picked.text}”`} onClose={close}>
          {reporting ? ['Spam', 'Harassment', 'Offensive', 'Something else'].map((r) => <OutlineButton key={r} label={r} onPress={() => report(r)} />)
            : picked.mine ? <OutlineButton label="Delete message" textStyle={{ color: '#D92D2D' }} onPress={remove} />
              : <>
                <OutlineButton label="Report message" onPress={() => setReporting(true)} />
                <OutlineButton label={`Block ${picked.name}`} textStyle={{ color: '#D92D2D' }} onPress={block} />
              </>}
        </Popup>
      )}
      {rules && (
        <Popup title="Keep it safe" body="Everyone here is trying to scroll less." onClose={() => setRules(false)}>
          <View style={{ alignSelf: 'stretch', gap: 10 }}>
            {RULES.map((r) => (
              <View key={r} style={s.rule}><Ionicons name="checkmark-circle" size={20} color={TEAL} /><Text style={s.ruleText}>{r}</Text></View>
            ))}
          </View>
          <TealButton label="Got it" onPress={() => setRules(false)} style={{ alignSelf: 'stretch' }} />
        </Popup>
      )}
      {ask && <Confirm ask={ask} onClose={() => setAsk(null)} />}
    </View>
  );
};

const lifted = '0px 6px 16px rgba(20,150,170,0.10)';
const s = StyleSheet.create({
  icon: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  pad: { paddingHorizontal: 16, paddingTop: 6, paddingBottom: 14, gap: 10 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 24, padding: 18, boxShadow: lifted },
  title: { fontSize: 20, fontWeight: '900', color: INK, textAlign: 'center' },
  note: { fontSize: 14, fontWeight: '500', color: SOFT, textAlign: 'center' },
  error: { fontSize: 13.5, fontWeight: '700', color: '#C2410C', textAlign: 'center' },
  faces: { flexDirection: 'row', alignItems: 'center' },
  bigFace: { width: 82, height: 82, borderRadius: 41, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderWidth: 3, borderColor: '#FFFFFF' },
  front: { width: 104, height: 104, borderRadius: 52, backgroundColor: '#AEF5F7', zIndex: 1 },
  nameBox: { alignSelf: 'stretch', height: 56, borderRadius: 18, borderWidth: 1.5, borderColor: '#D7EEF2', backgroundColor: '#F4FBFC', textAlign: 'center', fontSize: 18, fontWeight: '800', color: INK },
  pill: { alignSelf: 'center', backgroundColor: '#E6F6F9', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 5 },
  pillText: { fontSize: 11.5, fontWeight: '800', color: SOFT },
  line: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  face: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  bubble: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 20, gap: 2 },
  theirs: { backgroundColor: '#FFFFFF', borderTopLeftRadius: 6, boxShadow: lifted },
  mine: { borderTopRightRadius: 6 },
  who: { fontSize: 12.5, fontWeight: '900' },
  text: { fontSize: 15, lineHeight: 21, fontWeight: '500', color: INK },
  time: { fontSize: 10.5, fontWeight: '600', color: '#8C98B5', alignSelf: 'flex-end' },
  foot: { paddingHorizontal: 14, paddingTop: 6, paddingBottom: 42, gap: 8 }, // the fade above the tab bar is 34 tall
  starter: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 999, backgroundColor: '#FFFFFF', borderWidth: 1.5, borderColor: '#D7EEF2' },
  starterText: { fontSize: 13, fontWeight: '800', color: INK },
  count: { alignSelf: 'flex-end', fontSize: 11.5, fontWeight: '700', color: SOFT, marginRight: 62 },
  composer: { flexDirection: 'row', alignItems: 'flex-end', gap: 10 },
  input: { flex: 1, minHeight: 48, maxHeight: 110, borderRadius: 24, borderWidth: 1.5, borderColor: '#D7EEF2', backgroundColor: '#FFFFFF', paddingHorizontal: 18, paddingVertical: 12, fontSize: 15, color: INK },
  send: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  rule: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  ruleText: { flex: 1, fontSize: 14, fontWeight: '700', color: INK },
});
