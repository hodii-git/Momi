// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
/** The Wall of Shame (P4-25) and one person's page on it (P4-26). Locked until you share your own stats. */
import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '../components/Text';
import { RefreshScroll } from '../components/Refresh';
import { Header } from '../components/Header';
import { TealButton } from '../components/Common';
import { Press } from '../components/Motion';
import { Momi } from '../components/Momi';
import { Avatar, picture } from '../components/avatars';
import { useMomi, fmtMins } from '../context/MomiContext';
import { API, wall, wallPerson, type WallData, type WallPerson } from '../api';
import { headline, pace, theirs, visit } from '../shameText';
import { dayKey } from '../history';

const INK = '#0C1A4B';
const SOFT = '#35436C';
type Tab = 'most' | 'worse' | 'apps';
const TABS: [Tab, string][] = [['most', 'Most time'], ['worse', 'Getting worse'], ['apps', 'By app']];
const SAYS: Record<Tab, string> = {
  most: 'Average time a day, last ranked week.',
  worse: 'More a day than their own two weeks before.',
  apps: 'Most time a day in each app.',
};

const Face = ({ mood, size }: { mood: Avatar; size: number }) => (
  <View style={[s.face, { width: size + 2, height: size + 2, borderRadius: size }]}><Momi mood={mood} size={size} /></View>
);

export const ScreenWall: React.FC = () => {
  const { goTo, state, set } = useMomi();
  const [data, setData] = useState<WallData | 'locked' | null>(API ? null : 'locked');
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [tab, setTab] = useState<Tab>('most');
  useEffect(() => {
    if (!API) return;
    let current = true;
    setError('');
    wall().then((w) => current && setData(w)).catch((e: Error) => current && setError(e.message));
    return () => { current = false; };
  }, [attempt]);

  const sharing = () => { set({ page: 'sharing' }); goTo(16); };
  const row = (r: WallData['most'][number], lead: string, text: string) => (
    <Press key={`${lead}${r.userId}`} accessibilityRole="button" onPress={() => { set({ page: r.userId }); goTo(26); }} style={[s.row, r.me && s.mine]}>
      <Text style={s.lead}>{lead}</Text>
      <Face mood={r.me ? picture(state.featuredCrewId) : ((r.avatar || 'panda') as Avatar)} size={36} />
      <Text style={s.name} numberOfLines={1}>{r.me ? 'You' : r.name}</Text>
      <Text style={s.value}>{text}</Text>
      <Ionicons name="chevron-forward" size={18} color="#00AFC4" />
    </Press>
  );
  let body: React.ReactNode;
  if (error) body = <Press onPress={() => setAttempt(attempt + 1)}><Text style={s.note}>{`${error} Try again`}</Text></Press>;
  else if (!data) body = <Text style={s.note}>Loading…</Text>;
  else if (data === 'locked') body = (
    <>
      <View style={{ alignItems: 'center', gap: 8 }}>
        <Ionicons name="lock-closed" size={34} color="#00AFC4" />
        <Text style={s.note}>Share your own stats to see other people’s. You can switch it off at any time.</Text>
      </View>
      <TealButton label="Choose what you share" onPress={sharing} />
    </>
  );
  else {
    const list = tab === 'apps'
      ? data.apps.map((a) => row(a.rows[0], a.app, fmtMins(Math.round(a.rows[0].value))))
      : data[tab].map((r, i) => row(r, String(i + 1), `${tab === 'worse' ? '+' : ''}${fmtMins(Math.round(r.value))}`));
    body = (
      <>
        <View style={s.tabs}>
          {TABS.map(([key, label]) => (
            <Press key={key} accessibilityRole="tab" accessibilityState={{ selected: key === tab }} onPress={() => setTab(key)} style={[s.tab, key === tab && s.tabOn]}>
              <Text style={[s.tabText, key === tab && { color: '#FFFFFF' }]}>{label}</Text>
            </Press>
          ))}
        </View>
        <Text style={s.small}>{SAYS[tab]}</Text>
        {list.length ? list : <Text style={s.note}>Nobody is on this list yet.</Text>}
        <Press onPress={sharing}><Text style={s.more}>Change what you share</Text></Press>
      </>
    );
  }
  return (
    <RefreshScroll style={{ flex: 1 }} contentContainerStyle={s.pad} header={<Header back={10} title="Wall of Shame" />}>
      <View style={s.card}>{body}</View>
    </RefreshScroll>
  );
};

const Line = ({ label, value }: { label: string; value: string }) => (
  <View style={s.line}><Text style={s.small}>{label}</Text><Text style={s.value}>{value}</Text></View>
);

export const ScreenWallPerson: React.FC = () => {
  const { state } = useMomi();
  const [person, setPerson] = useState<WallPerson | null>(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const id = state.page;
  useEffect(() => {
    let current = true;
    setError('');
    wallPerson(id).then((p) => current && setPerson(p)).catch((e: Error) => current && setError(e.message));
    return () => { current = false; };
  }, [id, attempt]);

  const stats = person?.stats;
  const name = person?.me ? 'You' : person?.name ?? '';
  return (
    <RefreshScroll style={{ flex: 1 }} contentContainerStyle={s.pad} header={<Header back={25} title={person ? (person.me ? 'Your page' : person.name) : 'Wall of Shame'} />}>
      {!person && !error && <Text style={s.note}>Loading…</Text>}
      {!!error && <Press onPress={() => setAttempt(attempt + 1)} style={s.card}><Text style={s.note}>{`${error} Try again`}</Text></Press>}
      {person && (
        <View style={[s.card, { alignItems: 'center' }]}>
          <Face mood={person.me ? picture(state.featuredCrewId) : ((person.avatar || 'panda') as Avatar)} size={110} />
          {stats ? (
            <>
              <Text style={s.shout}>{headline(name, person.me, stats, dayKey(new Date()))}</Text>
              <Text style={s.pace}>{pace(person.me, person.gender, stats)}</Text>
            </>
          ) : <Text style={s.note}>Nothing has arrived from their phone in the last few days.</Text>}
        </View>
      )}
      {person && stats && (
        <View style={s.card}>
          <Text style={s.head}>{`${theirs(person.me, person.gender)} stats`}</Text>
          <Text style={[s.small, { textAlign: 'left' }]}>{`Top ${stats.apps.length === 1 ? 'app' : `${stats.apps.length} apps`}, last ${stats.days} ${stats.days === 1 ? 'day' : 'days'}. ${fmtMins(stats.averageMinutes)} a day on average.`}</Text>
          {stats.apps.map((a, i) => (
            <View key={a.app} style={s.app}>
              <View style={s.line}><Text style={s.appName}>{`${i + 1}. ${a.name}`}</Text><Text style={s.total}>{fmtMins(a.minutes)}</Text></View>
              <Line label="Times opened" value={String(a.opens)} />
              <Line label="Average each time" value={visit(a.averageSecs)} />
              <Line label="Longest sitting" value={visit(a.longest)} />
            </View>
          ))}
        </View>
      )}
    </RefreshScroll>
  );
};

const s = StyleSheet.create({
  pad: { paddingHorizontal: 20, paddingBottom: 28, gap: 14 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 24, padding: 16, gap: 10, boxShadow: '0px 6px 18px rgba(20,150,170,0.08)' },
  tabs: { flexDirection: 'row', gap: 6, backgroundColor: '#EAF6F8', borderRadius: 20, padding: 4 },
  tab: { flex: 1, paddingVertical: 8, borderRadius: 16, alignItems: 'center' },
  tabOn: { backgroundColor: '#01C3CC' },
  tabText: { fontSize: 13, fontWeight: '800', color: INK },
  note: { fontSize: 14, fontWeight: '600', color: SOFT, textAlign: 'center', paddingVertical: 6 },
  small: { fontSize: 13, fontWeight: '600', color: SOFT, textAlign: 'center' },
  more: { textAlign: 'center', paddingVertical: 6, fontWeight: '800', color: '#009D9D' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6, paddingHorizontal: 8, borderRadius: 14 },
  mine: { backgroundColor: '#DBF3FD' },
  lead: { minWidth: 18, fontSize: 14, fontWeight: '900', color: SOFT },
  face: { backgroundColor: '#EAF9FC', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  name: { flex: 1, fontSize: 15, fontWeight: '800', color: INK },
  value: { fontSize: 15, fontWeight: '800', color: INK },
  shout: { fontSize: 20, lineHeight: 27, fontWeight: '900', color: INK, textAlign: 'center' },
  pace: { fontSize: 15, lineHeight: 21, fontWeight: '700', color: '#C2410C', textAlign: 'center' },
  head: { fontSize: 18, fontWeight: '900', color: INK },
  app: { gap: 4, paddingTop: 10, borderTopWidth: 1.5, borderTopColor: '#EEF4F7' },
  appName: { fontSize: 16, fontWeight: '900', color: INK },
  total: { fontSize: 18, fontWeight: '900', color: '#C2410C' },
  line: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
