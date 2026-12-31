// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
/** The Wall of Shame (P4-25) and one person's page on it (P4-26). Locked until you share your own stats. */
import { EmptyState } from '../components/EmptyState';
import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '../components/Text';
import { RefreshScroll } from '../components/Refresh';
import { Header } from '../components/Header';
import { TealButton } from '../components/Common';
import { Press } from '../components/Motion';
import { Momi } from '../components/Momi';
import { Ranks, type Rank } from '../components/Ranks';
import { Avatar, picture } from '../components/avatars';
import { useMomi, fmtMins } from '../context/MomiContext';
import { Confirm, type Ask } from '../components/Confirm';
import { API, blockedPeople, blockPerson, reportPerson, unblockPerson, wall, wallPerson, type WallData, type WallPerson } from '../api';
import { headline, pace, quiet, theirs, visit } from '../shameText';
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
  const [app, setApp] = useState('');
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  useEffect(() => {
    if (!API) return;
    let current = true;
    setError('');
    wall().then((w) => current && setData(w)).catch((e: Error) => current && setError(e.message));
    return () => { current = false; };
  }, [attempt]);

  const [blocked, setBlocked] = useState<{ userId: string; name: string }[]>([]);
  useEffect(() => { blockedPeople().then(setBlocked).catch(() => {}); }, [attempt]);
  const unblock = (id: string) => unblockPerson(id).then(() => setAttempt(attempt + 1)).catch(() => {});
  const sharing = () => { set({ page: 'sharing' }); goTo(16); };
  const open = (id: string) => () => { set({ page: id }); goTo(26); };
  const to = (r: WallData['most'][number], lead: number, value: string, note?: string): Rank => ({ lead: String(lead), name: r.name, avatar: r.avatar, me: r.me, value, note, noteColor: '#C2410C', onPress: open(r.userId) });
  let body: React.ReactNode;
  if (error) body = <Press onPress={() => setAttempt(attempt + 1)} style={s.card}><Text style={s.note}>{`${error} Try again`}</Text></Press>;
  else if (!data) body = <Text style={s.note}>Loading…</Text>;
  else if (data === 'locked') body = (
    <View style={s.card}>
      <View style={{ alignItems: 'center', gap: 8 }}>
        <Ionicons name="lock-closed" size={34} color="#00AFC4" />
        <Text style={s.note}>Share your own stats to see other people’s. You can switch it off at any time.</Text>
      </View>
      <TealButton label="Choose what you share" onPress={sharing} />
    </View>
  );
  else {
    const apps = data.apps;
    const chosen = apps.find((a) => a.app === app) ?? apps[0];
    const rows = tab === 'apps'
      ? (chosen?.rows ?? []).map((r, i) => to(r, i + 1, fmtMins(Math.round(r.value)), 'a day on it'))
      : data[tab].map((r, i) => to(r, i + 1, `${tab === 'worse' ? '+' : ''}${fmtMins(Math.round(r.value))}`, tab === 'worse' ? 'more a day than before' : 'a day'));
    const total = data.most.reduce((n, r) => n + r.value, 0);
    body = (
      <>
        <View style={s.stats}>
          {([['On the wall', String(data.people ?? data.most.length)], ['Getting worse', String(data.worse.length)], ['Average a day', data.most.length ? fmtMins(Math.round(total / data.most.length)) : '–']] as const).map(([k, v]) => (
            <View key={k} style={s.stat}><Text style={s.statNumber}>{v}</Text><Text style={s.statLabel}>{k}</Text></View>
          ))}
        </View>
        <View style={s.tabs}>
          {TABS.map(([key, label]) => (
            <Press key={key} accessibilityRole="tab" accessibilityState={{ selected: key === tab }} onPress={() => setTab(key)} style={[s.tab, key === tab && s.tabOn]}>
              <Text style={[s.tabText, key === tab && { color: '#FFFFFF' }]}>{label}</Text>
            </Press>
          ))}
        </View>
        {tab === 'apps' && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.appBar} contentContainerStyle={s.appTabs}>
            {apps.map((a) => (
              <Press key={a.app} onPress={() => setApp(a.app)} style={[s.tab, s.appTab, a.app === chosen?.app && s.tabOn]}><Text style={[s.tabText, a.app === chosen?.app && { color: '#FFFFFF' }]}>{a.app}</Text></Press>
            ))}
          </ScrollView>
        )}
        <Ranks key={tab + (tab === 'apps' ? chosen?.app : '')} title={tab === 'apps' && chosen ? chosen.app : TABS.find((t) => t[0] === tab)![1]} sub={SAYS[tab]} rows={rows} empty="Nobody is on this list yet." scroll={scroll} />
        {(data.left ?? []).map((l) => (
          <Press key={l.userId} onPress={open(l.userId)} style={s.gone}>
            <Face mood={picture(l.avatar)} size={44} />
            <Text style={s.goneText}>{quiet(l.name, l.since, l.improved)}</Text>
          </Press>
        ))}
        <Press onPress={sharing}><Text style={s.more}>Change what you share</Text></Press>
      </>
    );
  }
  return (
    <RefreshScroll scrollRef={scroll} style={{ flex: 1 }} contentContainerStyle={s.pad} header={<Header back={10} title="Wall of Shame" />}>
      <View style={s.cast}>
        <Momi mood="octopus.happy" size={96} />
        <Momi mood="toomuch" size={140} />
        <Momi mood="monkey" size={96} />
      </View>
      {body}
      {blocked.map((b) => (
        <View key={b.userId} style={s.moderate}>
          <Text style={s.small}>{`Blocked: ${b.name}`}</Text>
          <Press onPress={() => unblock(b.userId)}><Text style={s.more}>Unblock</Text></Press>
        </View>
      ))}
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
  const { goTo, showToast } = useMomi();
  const [ask, setAsk] = useState<Ask | null>(null);
  const [reporting, setReporting] = useState(false);
  const report = (reason: string) => reportPerson(id, reason).then(() => { setReporting(false); showToast('Reported. Thank you.'); }).catch((e: Error) => showToast(e.message));
  const block = () => setAsk({ title: `Block ${person?.name}?`, body: 'You will not see each other anywhere, and any connection between you ends.', action: 'Block', run: () => blockPerson(id).then(() => goTo(25, false)).catch((e: Error) => showToast(e.message)) });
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
          ) : <EmptyState title="No recent days" text="Nothing has arrived from their phone in the last few days." mood="monkey" />}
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
      {person && !person.me && (
        <View style={s.moderate}>
          <Press onPress={() => setReporting(!reporting)}><Text style={s.more}>Report</Text></Press>
          <Press onPress={block}><Text style={[s.more, { color: '#C2410C' }]}>Block</Text></Press>
        </View>
      )}
      {reporting && <View style={s.card}>{['Offensive name', 'Harassment', 'Something else'].map((r) => <Press key={r} onPress={() => report(r)}><Text style={s.more}>{r}</Text></Press>)}</View>}
      {ask && <Confirm ask={ask} onClose={() => setAsk(null)} />}
    </RefreshScroll>
  );
};

const s = StyleSheet.create({
  gone: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#FFFFFF', borderRadius: 20, padding: 14, marginTop: 10 },
  goneText: { flex: 1, color: INK, fontSize: 13 },
  moderate: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 28 },
  pad: { paddingHorizontal: 20, paddingBottom: 28, gap: 14 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 24, padding: 16, gap: 10, boxShadow: '0px 6px 18px rgba(20,150,170,0.08)' },
  cast: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center' },
  stats: { flexDirection: 'row', gap: 10 },
  stat: { flex: 1, backgroundColor: '#FFFFFF', borderRadius: 20, paddingVertical: 12, alignItems: 'center' },
  statNumber: { fontSize: 20, fontWeight: '900', color: INK },
  statLabel: { fontSize: 12, fontWeight: '700', color: SOFT },
  appBar: { flexGrow: 0, borderRadius: 20, backgroundColor: '#EAF6F8' },
  appTabs: { padding: 4, gap: 6, flexGrow: 1 },
  appTab: { flex: 0, flexGrow: 1, paddingHorizontal: 16 },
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
