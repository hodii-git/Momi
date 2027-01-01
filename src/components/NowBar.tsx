// Plan and rules: BUILD_PLAN.md at the repository root (P7-01). Read it before changing this file.
import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, Modal, Pressable } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Text } from './Text';
import { Press, Rise } from './Motion';
import { Momi } from './Momi';
import { Fade } from './Fade';
import { useMomi, isReferee } from '../context/MomiContext';
import { useUsage, minutesOf } from '../usage';

/** Something running right now. Pomodoro, monk mode and meditation (P7-02 to P7-04) each add one of these. */
export type Session = {
  id: string; icon: keyof typeof Ionicons.glyphMap; title: string; detail: string; colors: [string, string];
  button: keyof typeof Ionicons.glyphMap; label: string; press: () => void; open: () => void;
  /** The big popup shown when it starts */
  started: { title: string; body: string; mood: string };
  /** The big popup shown when it stops */
  ended: { title: string; body: string; mood: string };
};

const at = (t: number) => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
const left = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60;
  return `${h ? `${h}:${String(m).padStart(2, '0')}` : m}:${String(s % 60).padStart(2, '0')}`;
};

/** The same rules the stop screen follows (LimitService.kt), in the same order. */
function useSessions(): Session[] {
  const { state, set, goTo } = useMomi();
  const days = useUsage();
  const [now, setNow] = useState(Date.now());
  const paused = state.pausedUntil > now;
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), paused ? 1000 : 15000);
    return () => clearInterval(t);
  }, [paused, state.pausedUntil]);
  const open = () => { set({ page: 'pause' }); goTo(16); };

  if (paused) return [{
    id: 'paused', icon: 'pause', title: 'Blocking is paused', detail: `${left(state.pausedUntil - now)} left · back on at ${at(state.pausedUntil)}`,
    colors: ['#FFA63D', '#F2657A'], button: 'play', label: 'Turn blocking back on', press: () => set({ pausedUntil: 0 }), open,
    started: { title: 'Blocking paused', body: `Your apps are open until ${at(state.pausedUntil)}. Press play any time to block again.`, mood: 'wink' },
    ended: { title: 'Blocking is back on', body: 'Momi is watching your limits again.', mood: 'welcome' },
  }];

  const date = new Date(now), minute = date.getHours() * 60 + date.getMinutes();
  const { on, start, end } = state.bedtime;
  const bedtime = on && (start <= end ? minute >= start && minute < end : minute >= start || minute < end);
  const dayOff = state.offDays.includes(date.getDay());
  const used = state.apps.reduce((n, a) => n + minutesOf(days[0], a.pkg), 0);
  const over = !dayOff && state.apps.length > 0 && used >= state.dailyLimitMinutes;
  const full = dayOff ? [] : state.apps.filter((a) => state.appLimits[a.pkg] && minutesOf(days[0], a.pkg) >= state.appLimits[a.pkg]);
  if (!state.apps.length || !(bedtime || over || full.length)) return [];
  const why = bedtime ? 'Bedtime: your apps are resting' : over ? 'Daily limit reached' : `${full.map((a) => a.label).join(', ')} reached its limit`;
  return [{
    id: 'blocking', icon: 'lock-closed', title: 'Block is on', detail: why, colors: ['#0FC9D3', '#16407A'],
    button: 'pause', label: 'Pause blocking', press: open, open,
    started: { title: 'Block is on', body: `${why}.`, mood: bedtime ? 'sleep' : 'toomuch' },
    ended: { title: 'Block lifted', body: 'Your apps are open again.', mood: 'welcome' },
  }];
}

/** The white panel at the bottom, rounded at the top, holding whatever is running and the tabs. */
function Dock({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Fade edge="bottom" height={34} />
      <View style={styles.dock}>{children}</View>
    </>
  );
}

function Bar({ tabs }: { tabs: React.ReactNode }) {
  const sessions = useSessions();
  const { state } = useMomi();
  const onPausePage = state.screen === 16 && state.page === 'pause';
  const [news, setNews] = useState<Session['started'] | null>(null);
  const before = useRef<Session[] | null>(null);
  const ids = sessions.map((s) => s.id).join();

  // Tell them what just changed. Nothing on the first look: opening the app is not news.
  useEffect(() => {
    const old = before.current;
    before.current = sessions;
    if (!old) return;
    const added = sessions.find((s) => !old.some((o) => o.id === s.id));
    const gone = old.find((o) => !sessions.some((s) => s.id === o.id));
    if (added) setNews(added.started);
    else if (gone) setNews(gone.ended);
  }, [ids]);
  useEffect(() => {
    if (!news) return;
    const t = setTimeout(() => setNews(null), 3200);
    return () => clearTimeout(t);
  }, [news]);

  return (
    <>
      {((!onPausePage && sessions.length > 0) || !!tabs) && (
        <Dock>
      {/* The pause page already says all of this, and the card would cover its buttons */}
      {(onPausePage ? [] : sessions).map((s) => (
        <Rise key={s.id} style={styles.wrap}>
          <Press onPress={s.open} accessibilityLabel={`${s.title}. ${s.detail}`}>
            <LinearGradient colors={s.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.bar}>
              <View style={styles.icon}><Ionicons name={s.icon} size={20} color="#FFFFFF" /></View>
              <View style={{ flex: 1 }}>
                <Text style={styles.title} numberOfLines={1}>{s.title}</Text>
                <Text style={styles.detail} numberOfLines={1}>{s.detail}</Text>
              </View>
              <Press onPress={s.press} accessibilityLabel={s.label} style={styles.button}>
                <Ionicons name={s.button} size={22} color={s.colors[1]} />
              </Press>
            </LinearGradient>
          </Press>
        </Rise>
      ))}
          {tabs}
        </Dock>
      )}
      {news && (
        <Modal transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={() => setNews(null)}>
          <Pressable style={styles.shade} onPress={() => setNews(null)}>
            <Rise key={news.title} style={styles.card}>
              <Momi size={170} mood={news.mood as any} />
              <Text style={styles.cardTitle}>{news.title}</Text>
              <Text style={styles.cardBody}>{news.body}</Text>
            </Rise>
          </Pressable>
        </Modal>
      )}
    </>
  );
}

/** The running bar is only for someone who tracks their own time and has finished signing up. */
export function NowBar({ tabs }: { tabs: React.ReactNode }) {
  const { state, locked } = useMomi();
  if (state.onboarded && !locked && !isReferee(state)) return <Bar tabs={tabs} />;
  return tabs ? <Dock>{tabs}</Dock> : null;
}

const styles = StyleSheet.create({
  dock: { zIndex: 3, backgroundColor: '#FFFFFF', borderTopLeftRadius: 34, borderTopRightRadius: 34, boxShadow: '0px -8px 24px rgba(20,110,140,0.16)' },
  wrap: { paddingHorizontal: 14, paddingTop: 14 },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 22, paddingHorizontal: 12, paddingVertical: 10, boxShadow: '0px 8px 20px rgba(20,64,122,0.22)' },
  icon: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.24)', alignItems: 'center', justifyContent: 'center' },
  title: { color: '#FFFFFF', fontSize: 14.5, fontWeight: '900' },
  detail: { color: 'rgba(255,255,255,0.92)', fontSize: 12, fontWeight: '700', marginTop: 1 },
  button: { width: 42, height: 42, borderRadius: 21, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  shade: { flex: 1, backgroundColor: 'rgba(20,33,61,0.55)', alignItems: 'center', justifyContent: 'center', padding: 28 },
  card: { alignSelf: 'stretch', alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 32, padding: 26, gap: 10 },
  cardTitle: { color: '#0C1A4B', fontSize: 26, fontWeight: '900', textAlign: 'center' },
  cardBody: { color: '#35436C', fontSize: 15.5, lineHeight: 22, fontWeight: '600', textAlign: 'center' },
});
