// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
/** One challenge: its rules, the time left, my progress and the top three (P4-18). */
import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../components/Text';
import { RefreshScroll } from '../components/Refresh';
import { Header } from '../components/Header';
import { TealButton, OutlineButton } from '../components/Common';
import { Press } from '../components/Motion';
import { Momi } from '../components/Momi';
import { Confirm, type Ask } from '../components/Confirm';
import { ChallengeIcon } from '../components/ChallengeIcon';
import { Ranks } from '../components/Ranks';
import { useMomi, fmtMins } from '../context/MomiContext';
import { useWeek } from './Screens';
import { challengeDetail, joinChallenge, leaveChallenge, type ChallengeDetail } from '../api';
import { RULES, score, standing, timeLeft } from '../challengeText';
import { THEMES } from '../challengeTheme';

const INK = '#0C1A4B';
const SOFT = '#35436C';
const MEDALS = ['🥇', '🥈', '🥉'];

export const ScreenChallenge: React.FC = () => {
  const { goTo, state, set, showToast } = useMomi();
  const { totals } = useWeek();
  const [data, setData] = useState<ChallengeDetail | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [ask, setAsk] = useState<Ask | null>(null);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const id = state.page;

  useEffect(() => {
    let current = true;
    setError('');
    challengeDetail(id).then((d) => current && setData(d)).catch((e: Error) => current && setError(e.message));
    return () => { current = false; };
  }, [id, attempt]);

  const change = async () => {
    if (!data || busy) return;
    setBusy(true);
    try {
      await (data.joined ? leaveChallenge(id) : joinChallenge(id, { name: state.answers.name || '', role: 'user' }));
      showToast(data.joined ? 'You left the challenge' : 'You’re in ✓');
      setAttempt((n) => n + 1);
    } catch (e) {
      showToast((e as Error).message);
    }
    setBusy(false);
  };
  const leave = () => setAsk({ title: 'Leave this challenge?', body: 'You drop off its leaderboard and your progress here is gone. You can join again while it runs.', action: 'Leave', run: change });
  const share = () => { set({ page: 'sharing' }); goTo(16); };
  const th = THEMES[data?.kind ?? 'weekly'];
  const today = totals[0] ?? 0;
  const over = data && data.endsOn < new Date().toISOString().slice(0, 10);

  return (
    <RefreshScroll scrollRef={scroll} style={{ flex: 1 }} contentContainerStyle={styles.pad} header={<Header back={24} title={data?.title ?? 'Challenge'} />}>
      {!data && !error && <Text style={styles.note}>Loading…</Text>}
      {!!error && (
        <View style={styles.card}>
          <Text style={styles.note}>{error}</Text>
          <Press onPress={() => setAttempt(attempt + 1)}><Text style={styles.more}>Try again</Text></Press>
        </View>
      )}
      {data && (
        <>
          <View style={[styles.card, { alignItems: 'center' }]}>
            <View style={styles.cast}>
              <Momi mood={data.joined ? 'fox.happy' : 'fox.hi'} size={84} />
              <Momi mood={data.joined ? 'clap' : 'hi'} size={128} />
              <Momi mood="panda.happy" size={84} />
            </View>
            <ChallengeIcon app={data.about ? data.app : undefined} size={56} />
            <Text style={styles.big}>{timeLeft(data)}</Text>
            <Text style={styles.small}>{data.about ?? RULES[data.metric].long}</Text>
            {!data.about && <Text style={styles.small}>Only finished days count. People who join see your name and picture.</Text>}
          </View>

          <View style={styles.stats}>
            {([
              ['Joined', (data.counts?.inside ?? data.total) + (data.left ?? 0)],
              ['In it now', data.counts ? data.counts.going : data.total],
              ...(data.counts ? [['Finished', data.counts.done], ['Lost', data.counts.failed]] : []),
              ['Dropped out', data.left ?? 0],
              ['Played before', data.before ?? 0],
            ] as [string, number][]).map(([k, v]) => (
              <View key={k} style={styles.stat}><Text style={styles.statNumber}>{v}</Text><Text style={styles.statLabel}>{k}</Text></View>
            ))}
          </View>

          <View style={styles.card}>
            <Text style={styles.head}>Your progress</Text>
            {data.about ? <Text style={styles.name}>{data.progress ? standing(data) : 'Join to start.'}</Text> : (
              <>
                <View style={styles.track}><View style={[styles.fill, { width: `${(data.daysDone / data.daysTotal) * 100}%`, backgroundColor: th.dot }]} /></View>
                <Text style={styles.small}>{`${data.daysDone} of ${data.daysTotal} days scored · today ${fmtMins(today)} of ${fmtMins(state.dailyLimitMinutes)}`}</Text>
                <Text style={styles.name}>{data.mine ? `You are number ${data.mine.rank} of ${data.total} · ${score(data.metric, data.mine.value)}` : data.joined ? 'Your rank shows once your days are in.' : 'Join to be ranked.'}</Text>
              </>
            )}
          </View>

          <Ranks title="Leaderboard" scroll={scroll} empty="Nobody is ranked yet."
            sub={data.hidden ? `${data.hidden} more keep their name private` : undefined}
            rows={data.about
              ? (data.standing ?? []).map((r, i) => ({ lead: MEDALS[i] ?? String(i + 1), name: r.name, avatar: r.avatar, me: r.me, value: used(data.rule?.type, r.used),
                  note: r.state === 'failed' ? 'Lost' : r.state === 'done' ? 'Finished' : 'Still in', noteColor: r.state === 'failed' ? '#D64545' : r.state === 'done' ? '#16A34A' : '#00808A' }))
              : data.rows.map((r) => ({ lead: MEDALS[r.rank - 1] ?? String(r.rank), name: r.name, avatar: r.avatar, me: r.me, value: score(data.metric, r.value) }))} />

          {!over && (data.joined
            ? <OutlineButton label="Leave challenge" onPress={leave} />
            : <TealButton label="Join challenge" disabled={busy} onPress={change} />)}
          {!over && !data.joined && !data.about && (
            <Press onPress={share}><Text style={styles.more}>Joining needs leaderboards on. Choose what you share ›</Text></Press>
          )}
        </>
      )}
      {ask && <Confirm ask={ask} onClose={() => setAsk(null)} />}
    </RefreshScroll>
  );
};

/** The number beside a name, in the words of the rule. */
const used = (type: string | undefined, n: number) => (type === 'opens' ? `${n} ${n === 1 ? 'open' : 'opens'}` : type === 'avoid' && n === 0 ? 'Clean' : fmtMins(n));

const styles = StyleSheet.create({
  pad: { paddingHorizontal: 20, paddingBottom: 28, gap: 14 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 24, padding: 16, gap: 8, boxShadow: '0px 6px 18px rgba(20,150,170,0.08)' },
  big: { fontSize: 26, fontWeight: '900', color: INK },
  head: { fontSize: 17, fontWeight: '800', color: INK },
  name: { fontSize: 15, fontWeight: '800', color: INK },
  small: { fontSize: 13.5, fontWeight: '600', color: SOFT, textAlign: 'center' },
  note: { fontSize: 14, fontWeight: '600', color: SOFT, textAlign: 'center', paddingVertical: 10 },
  more: { textAlign: 'center', paddingVertical: 8, fontWeight: '800', color: '#009D9D' },
  track: { height: 12, borderRadius: 6, backgroundColor: '#F0F1F6', overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 6, backgroundColor: '#01C3CC' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6, paddingHorizontal: 8, borderRadius: 14 },
  medal: { width: 24, fontSize: 18, textAlign: 'center' },
  face: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#EAF9FC', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  cast: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 2 },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  stat: { flexGrow: 1, flexBasis: '30%', backgroundColor: '#FFFFFF', borderRadius: 20, paddingVertical: 14, alignItems: 'center', boxShadow: '0px 6px 18px rgba(20,150,170,0.08)' },
  statNumber: { fontSize: 26, fontWeight: '900', color: INK },
  statLabel: { fontSize: 12.5, fontWeight: '700', color: SOFT },
  tag: { fontSize: 12, fontWeight: '800' },
  rowName: { flex: 1, fontSize: 15, fontWeight: '800', color: INK },
});
