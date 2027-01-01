// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
import { EmptyState } from '../components/EmptyState';
import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Path } from 'react-native-svg';
import { Text } from '../components/Text';
import { RefreshScroll } from '../components/Refresh';
import { Header } from '../components/Header';
import { TealButton } from '../components/Common';
import { Ranks } from '../components/Ranks';
import { ShareButton } from '../components/ShareCard';
import { Press } from '../components/Motion';
import { Momi } from '../components/Momi';
import { Avatar, picture } from '../components/avatars';
import { Trophy } from '../components/Art';
import { ChallengesScene, WallScene } from '../components/LiveScenes';
import { useMomi, fmtMins } from '../context/MomiContext';
import { useWeek } from './Screens';
import { API, leaderboard, type BoardPage, type BoardPeriod, type BoardScope } from '../api';

const INK = '#0C1A4B';
const SOFT = '#35436C';

/** A bank of cloud for the friends to stand on. */
const Cloud = ({ height, color, round }: { height: number; color: string; round?: boolean }) => (
  <Svg width="100%" height={height} viewBox="0 0 350 100" preserveAspectRatio="none" style={styles.cloud}>
    <Path d={`M0 ${round ? 76 : 100}V52C18 30 52 30 68 48C84 18 138 12 164 40C190 14 240 18 254 46C276 24 328 28 350 54V${round ? 76 : 100}${round ? 'C280 106 70 106 0 76' : ''}Z`} fill={color} />
  </Svg>
);

const Face = ({ mood, size, color }: { mood: Avatar; size: number; color: string }) => (
  <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
    <Momi mood={mood} size={size * 0.96} />
  </View>
);

/** A door into one part of Community: a picture, what it is, and a chevron. */
function Door({ title, sub, scene, color, onPress, cloud = true }: { title: string; sub: string; scene: React.ReactNode; color: string; onPress: () => void; cloud?: boolean }) {
  return (
    <Press accessibilityRole="button" accessibilityLabel={title} onPress={onPress} style={styles.squad}>
      <View style={[styles.scene, { backgroundColor: color }]}>
        {cloud && <Cloud height={70} color="#E3F8FD" />}
        {scene}
      </View>
      <View style={styles.squadName}>
        <View style={{ flex: 1, alignItems: 'center', paddingLeft: 24 }}>
          <Text style={styles.name}>{title}</Text>
          <Text style={[styles.small, { textAlign: 'center' }]}>{sub}</Text>
        </View>
        <Ionicons name="chevron-forward" size={24} color="#00AFC4" />
      </View>
    </Press>
  );
}

export const Screen10Community: React.FC = () => {
  const { goTo } = useMomi();
  return (
    <RefreshScroll style={styles.scroll} contentContainerStyle={styles.pad} header={<Header back={29} right={
      <Press accessibilityLabel="Leaderboard" onPress={() => goTo(7)} style={styles.icon}><Ionicons name="people" size={28} color={INK} /></Press>} />}>
      <View>
        <Text style={styles.title}>{'Find your\naccountability circle'}</Text>
        <Text style={styles.sub}>{'Join a community, take on\nchallenges and grow together.'}</Text>
      </View>

      <Door title="Leaderboards" sub="See how you rank with friends and the world" color="#B9ECF8" onPress={() => goTo(7)} scene={<>
        <View style={{ position: 'absolute', left: 14, bottom: -6 }}><Momi mood="panda.hi" size={104} /></View>
        <View style={{ position: 'absolute', right: 6, bottom: -2 }}><Momi mood="peacock" size={126} /></View>
        <View style={{ position: 'absolute', alignSelf: 'center', bottom: -10 }}><Momi mood="hi" size={154} /></View>
      </>} />
      <Door title="Community chat" sub="Cheer each other on" color="#E8EEFF" onPress={() => goTo(28)} scene={<>
        <View style={{ position: 'absolute', left: 18, bottom: -10 }}><Momi mood="owl.happy" size={104} /></View>
        <View style={{ position: 'absolute', right: 18, bottom: -10 }}><Momi mood="monkey.hi" size={110} /></View>
        <View style={{ position: 'absolute', alignSelf: 'center', top: 16, backgroundColor: '#FFFFFF', borderRadius: 18, borderBottomLeftRadius: 4, paddingHorizontal: 16, paddingVertical: 10 }}><Ionicons name="chatbubbles" size={34} color="#05C3D1" /></View>
      </>} />
      <Door title="Challenges" sub="Right now, today, this week and beyond" color="#E6F8FA" onPress={() => goTo(24)} scene={<>
        <ChallengesScene />
        <View style={{ position: 'absolute', left: 4, top: 26 }}><Momi mood="fox.happy" size={92} /></View>
        <View style={{ position: 'absolute', right: 4, top: 26 }}><Momi mood="hooray" size={100} /></View>
      </>} />
      <Door title="Wall of Shame" sub="Who is scrolling the most. Share to see" color="#FBF1DC" cloud={false} onPress={() => goTo(25)} scene={<>
        <WallScene />
        <View style={{ position: 'absolute', left: 24, bottom: -16 }}><Momi mood="octopus.happy" size={100} /></View>
        <View style={{ position: 'absolute', right: 24, bottom: -18 }}><Momi mood="sad" size={112} /></View>
      </>} />
    </RefreshScroll>
  );
};

const SCOPES: [BoardScope, string][] = [['friends', 'Friends'], ['region', 'Region'], ['country', 'Country'], ['world', 'World']];
const PERIODS: [BoardPeriod, string][] = [['day', 'Day'], ['week', 'Week'], ['year', 'Year']];

function Tabs<T extends string>({ items, value, onPick }: { items: [T, string][]; value: T; onPick: (v: T) => void }) {
  return (
    <View style={styles.tabs}>
      {items.map(([key, label]) => (
        <Press key={key} accessibilityRole="tab" accessibilityState={{ selected: key === value }} onPress={() => onPick(key)} style={[styles.tab, key === value && styles.tabOn]}>
          <Text style={[styles.tabText, key === value && { color: '#FFFFFF' }]}>{label}</Text>
        </Press>
      ))}
    </View>
  );
}

/** Real rankings by average time a day, over the last closed day, week or year. */
export const Screen7Leaderboard: React.FC = () => {
  const { goTo, state, set } = useMomi();
  const { under } = useWeek();
  const me = picture(state.featuredCrewId);
  const [scope, setScope] = useState<BoardScope>('friends');
  const [period, setPeriod] = useState<BoardPeriod>('week');
  const [board, setBoard] = useState<BoardPage | null>(null);
  const [note, setNote] = useState('Loading…');
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  useEffect(() => {
    let current = true;
    setNote('Loading…');
    setFailed(false);
    leaderboard(scope, period, 0).then((b) => {
      if (!current) return;
      setBoard(b);
      setNote(!API ? 'Leaderboards need Momi’s server, which this build is not connected to.' : !b ? 'Switch leaderboards on to join.' : b.needsPlace ? 'Add your country and region to see this board.'
        : b.total ? '' : 'No one is ranked here yet. A period is ranked two days after it ends.');
    }).catch((e: Error) => { if (current) { setBoard(null); setNote(e.message); setFailed(true); } });
    return () => { current = false; };
  }, [scope, period, attempt]);
  const pick = (s: BoardScope, p: BoardPeriod) => { setBoard(null); setScope(s); setPeriod(p); };
  const sharing = () => { set({ page: 'sharing' }); goTo(16); };
  const rows = board?.rows ?? [];
  const rival = rows.find((r) => !r.me);
  const contender = (mood: Avatar, color: string, label: string) => (
    <View style={{ alignItems: 'center', gap: 6 }}>
      <Text style={styles.crown}>👑</Text>
      <Face mood={mood} size={104} color={color} />
      <Text style={styles.small}>{label}</Text>
    </View>
  );
  return (
    <RefreshScroll scrollRef={scroll} style={styles.scroll} contentContainerStyle={styles.pad} header={<Header back={10} />}>
      <View>
        <Text style={styles.title}>{'Less scroll,\nmore life'}</Text>
        <Text style={styles.sub}>{'Compete with your friends\nand reach the top!'}</Text>
      </View>
      {rival && (
        <View style={styles.versus}>
          {contender(me, '#AEF5F7', 'You')}
          <Text style={styles.vs}>VS</Text>
          {contender((rival.avatar || 'panda') as Avatar, '#FFE680', rival.name)}
        </View>
      )}
      <Tabs items={SCOPES} value={scope} onPick={(s) => pick(s, period)} />
      <Tabs items={PERIODS} value={period} onPick={(p) => pick(scope, p)} />

      {!failed && !!note && note !== 'Loading…' && <EmptyState title="Nothing on this board yet" text={note} mood="fox" />}
      {(failed || note === 'Loading…') && (
        <View style={styles.card}>
          {!!note && <Text style={[styles.small, styles.note]}>{note}</Text>}
          {failed && <Press onPress={() => setAttempt(attempt + 1)}><Text style={styles.more}>Try again</Text></Press>}
        </View>
      )}
      {!!board?.mine && (
        <View style={[styles.card, { flexDirection: 'row', alignItems: 'center', gap: 10 }]}>
          <Text style={[styles.name, { flex: 1 }]}>{`You are #${board.mine.rank} of ${board.total}`}</Text>
          <ShareButton label="Share rank" card={{ kind: 'rank', rank: board.mine.rank, total: board.total, board: SCOPES.find(([k]) => k === scope)![1], period: PERIODS.find(([k]) => k === period)![1], value: fmtMins(Math.round(board.mine.value)), measure: 'A DAY' }} />
        </View>
      )}
      {!!rows.length && (
        <Ranks key={scope + period} title="Leaderboard" sub="Average time a day, lower is better" scroll={scroll} empty=""
          rows={rows.map((r) => ({ lead: String(r.rank), name: r.name, avatar: r.avatar, me: r.me, value: fmtMins(Math.round(r.value)), onPress: r.me ? () => goTo(9) : undefined }))} />
      )}
      {!board?.sharing && <Press onPress={sharing} style={styles.share}><Ionicons name="eye-outline" size={20} color="#00AFC4" /><Text style={[styles.small, { flex: 1 }]}>Choose what you share</Text><Ionicons name="chevron-forward" size={20} color="#00AFC4" /></Press>}

      {scope === 'friends' && <Press onPress={() => { set({ page: 'friends' }); goTo(16); }} style={styles.share}><Ionicons name="person-add-outline" size={20} color="#00AFC4" /><Text style={[styles.small, { flex: 1 }]}>Add or remove friends</Text><Ionicons name="chevron-forward" size={20} color="#00AFC4" /></Press>}

      <View style={[styles.card, { gap: 12 }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
          <Trophy size={48} gold />
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>Weekly Challenge</Text>
            <Text style={styles.small}>{`Stay under ${fmtMins(state.dailyLimitMinutes)} daily this week!`}</Text>
          </View>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={styles.track}><View style={[styles.fill, { width: `${(under / 7) * 100}%` }]} /></View>
          <Text style={styles.small}>{`${under} / 7 days`}</Text>
        </View>
      </View>

      <TealButton label="Invite a partner →" onPress={() => goTo(4)} />
    </RefreshScroll>
  );
};

const card = { backgroundColor: '#FFFFFF', borderRadius: 24, padding: 14, boxShadow: '0px 6px 18px rgba(20,150,170,0.08)' } as const;
const styles = StyleSheet.create({
  scroll: { flex: 1 },
  pad: { paddingHorizontal: 20, paddingBottom: 28, gap: 14 },
  icon: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 25, lineHeight: 30, fontWeight: '900', color: INK, textAlign: 'center' },
  sub: { fontSize: 15, lineHeight: 21, fontWeight: '500', color: SOFT, textAlign: 'center', marginTop: 8 },
  squad: { ...card, padding: 0, overflow: 'hidden' },
  scene: { height: 150, backgroundColor: '#B9ECF8' },
  cloud: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  squadName: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 16 },
  name: { fontSize: 16, fontWeight: '800', color: INK },
  small: { fontSize: 13.5, fontWeight: '600', color: SOFT },
  head: { fontSize: 17, fontWeight: '800', color: INK },
  share: { ...card, flexDirection: 'row', alignItems: 'center', gap: 10 },
  versus: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-evenly' },
  vs: { fontSize: 30, fontWeight: '900', color: INK },
  crown: { fontSize: 22, marginBottom: -12, zIndex: 1 },
  card,
  tabs: { flexDirection: 'row', gap: 6, backgroundColor: '#EAF6F8', borderRadius: 20, padding: 4 },
  tab: { flex: 1, paddingVertical: 8, borderRadius: 16, alignItems: 'center' },
  tabOn: { backgroundColor: '#01C3CC' },
  tabText: { fontSize: 13.5, fontWeight: '800', color: INK },
  note: { textAlign: 'center', paddingVertical: 12 },
  more: { textAlign: 'center', paddingVertical: 10, fontWeight: '800', color: '#009D9D' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 7, paddingHorizontal: 10, borderRadius: 14, marginTop: 4 },
  mine: { backgroundColor: '#DBF3FD' },
  rank: { width: 14, fontSize: 16, fontWeight: '900' },
  rowName: { flex: 1, fontSize: 15, fontWeight: '800', color: INK },
  track: { flex: 1, height: 12, borderRadius: 6, backgroundColor: '#F0F1F6', overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 6, backgroundColor: '#01C3CC' },
});
