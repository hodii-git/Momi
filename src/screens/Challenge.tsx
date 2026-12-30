// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
/** One challenge: its rules, the time left, my progress and the top three (P4-18). */
import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../components/Text';
import { RefreshScroll } from '../components/Refresh';
import { Header } from '../components/Header';
import { TealButton, OutlineButton } from '../components/Common';
import { Press } from '../components/Motion';
import { Momi } from '../components/Momi';
import { Avatar, picture } from '../components/avatars';
import { useMomi, fmtMins } from '../context/MomiContext';
import { useWeek } from './Screens';
import { challengeDetail, joinChallenge, leaveChallenge, type ChallengeDetail } from '../api';
import { RULES, people, score, standing, timeLeft } from '../challengeText';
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
  const share = () => { set({ page: 'sharing' }); goTo(16); };
  const th = THEMES[data?.kind ?? 'weekly'];
  const today = totals[0] ?? 0;
  const over = data && data.endsOn < new Date().toISOString().slice(0, 10);

  return (
    <RefreshScroll style={{ flex: 1 }} contentContainerStyle={styles.pad} header={<Header back={24} title={data?.title ?? 'Challenge'} />}>
      {!data && !error && <Text style={styles.note}>Loading…</Text>}
      {!!error && (
        <View style={styles.card}>
          <Text style={styles.note}>{error}</Text>
          <Press onPress={() => setAttempt(attempt + 1)}><Text style={styles.more}>Try again</Text></Press>
        </View>
      )}
      {data?.about && (
        <>
          <View style={[styles.card, { alignItems: 'center', backgroundColor: th.bg }]}>
            <Momi mood={data.progress?.state === 'failed' ? 'sad' : data.joined ? 'happy' : 'hi'} size={120} />
            <Text style={styles.big}>{timeLeft(data)}</Text>
            <Text style={styles.small}>{data.about}</Text>
            <Text style={styles.small}>{`${people(data.people)}. Nobody sees your name here.`}</Text>
          </View>
          {!!data.progress && <View style={styles.card}><Text style={styles.head}>Your progress</Text><Text style={styles.name}>{standing(data)}</Text></View>}
          {!over && (data.joined
            ? <OutlineButton label="Leave challenge" onPress={change} />
            : <TealButton label="Join challenge" disabled={busy} onPress={change} />)}
        </>
      )}
      {data && !data.about && (
        <>
          <View style={[styles.card, { alignItems: 'center', backgroundColor: th.bg }]}>
            <Momi mood={data.joined ? 'happy' : 'hi'} size={120} />
            <Text style={styles.big}>{timeLeft(data)}</Text>
            <Text style={styles.small}>{RULES[data.metric].long}</Text>
            <Text style={styles.small}>Only finished days count. People who join see your name and picture.</Text>
            <Text style={styles.small}>{people(data.people)}</Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.head}>Your progress</Text>
            <View style={styles.track}><View style={[styles.fill, { width: `${(data.daysDone / data.daysTotal) * 100}%`, backgroundColor: th.dot }]} /></View>
            <Text style={styles.small}>{`${data.daysDone} of ${data.daysTotal} days scored`}</Text>
            <Text style={styles.small}>{`Today: ${fmtMins(today)} of ${fmtMins(state.dailyLimitMinutes)}`}</Text>
            <Text style={styles.name}>
              {data.mine ? `You are number ${data.mine.rank} of ${data.total} · ${score(data.metric, data.mine.value)}`
                : data.joined ? 'Your rank shows once your days are in.' : 'Join to be ranked.'}
            </Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.head}>Top 3</Text>
            {data.rows.length === 0 && <Text style={styles.small}>Nobody is ranked yet.</Text>}
            {data.rows.slice(0, 3).map((r, i) => (
              <View key={i} style={[styles.row, r.me && { backgroundColor: th.bg }]}>
                <Text style={styles.medal}>{MEDALS[r.rank - 1] ?? r.rank}</Text>
                <View style={styles.face}><Momi mood={r.me ? picture(state.featuredCrewId) : ((r.avatar || 'panda') as Avatar)} size={34} /></View>
                <Text style={styles.rowName}>{r.me ? 'You' : r.name}</Text>
                <Text style={styles.name}>{score(data.metric, r.value)}</Text>
              </View>
            ))}
          </View>

          {!over && (data.joined
            ? <OutlineButton label="Leave challenge" onPress={change} />
            : <TealButton label="Join challenge" disabled={busy} onPress={change} />)}
          {!over && !data.joined && (
            <Press onPress={share}><Text style={styles.more}>Joining needs leaderboards on. Choose what you share ›</Text></Press>
          )}
        </>
      )}
    </RefreshScroll>
  );
};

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
  rowName: { flex: 1, fontSize: 15, fontWeight: '800', color: INK },
});
