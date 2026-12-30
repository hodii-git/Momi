// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
/** The Wall of Shame on Community (P4-25). Locked until you share your own stats. */
import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '../components/Text';
import { TealButton } from '../components/Common';
import { Press } from '../components/Motion';
import { Momi } from '../components/Momi';
import { Avatar, picture } from '../components/avatars';
import { useMomi, fmtMins } from '../context/MomiContext';
import { API, wall, type WallData } from '../api';

const INK = '#0C1A4B';
const SOFT = '#35436C';
type Tab = 'most' | 'worse' | 'apps';
const TABS: [Tab, string][] = [['most', 'Most time'], ['worse', 'Getting worse'], ['apps', 'By app']];
const SAYS: Record<Tab, string> = {
  most: 'Average time a day, last ranked week.',
  worse: 'More a day than their own two weeks before.',
  apps: 'Most time a day in each app.',
};

export function WallSection() {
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
    <View key={`${lead}${r.userId}`} style={[s.row, r.me && s.mine]}>
      <Text style={s.lead}>{lead}</Text>
      <View style={s.face}><Momi mood={r.me ? picture(state.featuredCrewId) : ((r.avatar || 'panda') as Avatar)} size={32} /></View>
      <Text style={s.name} numberOfLines={1}>{r.me ? 'You' : r.name}</Text>
      <Text style={s.value}>{text}</Text>
    </View>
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
  return <View style={s.card}>{body}</View>;
}

const s = StyleSheet.create({
  card: { backgroundColor: '#FFFFFF', borderRadius: 24, padding: 14, gap: 10, boxShadow: '0px 6px 18px rgba(20,150,170,0.08)' },
  tabs: { flexDirection: 'row', gap: 6, backgroundColor: '#EAF6F8', borderRadius: 20, padding: 4 },
  tab: { flex: 1, paddingVertical: 8, borderRadius: 16, alignItems: 'center' },
  tabOn: { backgroundColor: '#01C3CC' },
  tabText: { fontSize: 13, fontWeight: '800', color: INK },
  note: { fontSize: 14, fontWeight: '600', color: SOFT, textAlign: 'center', paddingVertical: 6 },
  small: { fontSize: 13, fontWeight: '600', color: SOFT, textAlign: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6, paddingHorizontal: 8, borderRadius: 14 },
  mine: { backgroundColor: '#DBF3FD' },
  more: { textAlign: 'center', paddingVertical: 6, fontWeight: '800', color: '#009D9D' },
  lead: { minWidth: 18, fontSize: 14, fontWeight: '900', color: SOFT },
  face: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#EAF9FC', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  name: { flex: 1, fontSize: 15, fontWeight: '800', color: INK },
  value: { fontSize: 15, fontWeight: '800', color: INK },
});
