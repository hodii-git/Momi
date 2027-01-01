// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
/** Stars and badges on the profile (P4-21). The counts are the server's, never worked out here. */
import { EmptyState } from './EmptyState';
import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from './Text';
import { Press, Rise } from './Motion';
import { Medal } from './Art';
import { useMomi } from '../context/MomiContext';
import { myAwards, type Awards } from '../api';
import { PLACES, periodText } from '../awardText';

const INK = '#0C1A4B';
const SOFT = '#35436C';
const SHOWN = 3;

export function AwardsCard() {
  const { set, goTo } = useMomi();
  const [data, setData] = useState<Awards | null>(null);
  const [failed, setFailed] = useState(false);
  const [all, setAll] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let current = true;
    setFailed(false);
    myAwards().then((a) => current && setData(a)).catch(() => current && setFailed(true));
    return () => { current = false; };
  }, [attempt]);

  const list = data?.awards ?? [];
  const open = (id: string) => { set({ page: id }); goTo(23); };
  return (
    <Rise delay={60} style={s.card}>
      <View style={s.head}>
        <Text style={s.title}>Stars and badges</Text>
        {!!data?.stars && <Text style={s.stars}>{`★ ${data.stars}`}</Text>}
      </View>
      {!!data?.stars && (
        <View style={s.counts}>
          {([[1, data.first], [2, data.second], [3, data.third]] as const).map(([rank, n]) => (
            <View key={rank} style={s.count} accessibilityLabel={`${n} of ${PLACES[rank]}`}>
              <Medal rank={rank} size={40} />
              <Text style={s.title}>{n}</Text>
            </View>
          ))}
        </View>
      )}
      {failed ? (
        <Press onPress={() => setAttempt(attempt + 1)}><Text style={s.note}>Could not load your badges. Try again</Text></Press>
      ) : !list.length ? (
        <EmptyState title="No badges yet" text="Finish in the top three of a leaderboard or a challenge to earn your first star." mood="lion.happy" />
      ) : (
        <View style={s.grid}>
          {(all ? list : list.slice(0, SHOWN)).map((a) => (
            <Press key={a.id} accessibilityRole="button" onPress={() => open(a.id)} style={s.tile}>
              <Medal rank={a.rank} size={40} />
              <Text numberOfLines={2} style={s.name}>{a.title}</Text>
              <Text numberOfLines={2} style={s.small}>{`${PLACES[a.rank]} · ${periodText(a.period)}`}</Text>
            </Press>
          ))}
        </View>
      )}
      {list.length > SHOWN && <Press onPress={() => setAll(!all)}><Text style={s.more}>{all ? 'Show fewer' : `Show all ${list.length}`}</Text></Press>}
    </Rise>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: '#FFFFFF', borderRadius: 24, padding: 16, gap: 10, boxShadow: '0px 6px 18px rgba(20,150,170,0.08)' },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 17, fontWeight: '800', color: INK },
  stars: { fontSize: 17, fontWeight: '900', color: '#E89A00' },
  counts: { flexDirection: 'row', justifyContent: 'space-around' },
  count: { alignItems: 'center', gap: 2 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tile: { width: '31.5%', alignItems: 'center', gap: 4, backgroundColor: '#F5FBFD', borderRadius: 18, paddingVertical: 12, paddingHorizontal: 6 },
  name: { fontSize: 12.5, fontWeight: '800', color: INK, textAlign: 'center' },
  small: { fontSize: 11, fontWeight: '600', color: SOFT, textAlign: 'center' },
  note: { fontSize: 13.5, fontWeight: '600', color: SOFT, textAlign: 'center', paddingVertical: 4 },
  more: { textAlign: 'center', fontWeight: '800', color: '#009D9D', paddingVertical: 4 },
});
