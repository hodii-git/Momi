// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
/** One award: what it was, when, the rank and the numbers at that moment (P4-22). */
import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../components/Text';
import { RefreshScroll } from '../components/Refresh';
import { Header } from '../components/Header';
import { Press } from '../components/Motion';
import { Medal } from '../components/Art';
import { ShareButton } from '../components/ShareCard';
import { useMomi } from '../context/MomiContext';
import { myAwards, type Award } from '../api';
import { PLACES, metricOf, periodText, sourceText } from '../awardText';
import { score } from '../challengeText';

const INK = '#0C1A4B';
const SOFT = '#35436C';
const WHAT = { leastTime: 'Average time a day', mostImproved: 'Change a day', streak: 'Longest run' } as const;

export const ScreenAward: React.FC = () => {
  const { state } = useMomi();
  const [award, setAward] = useState<Award | null>(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const id = state.page;

  useEffect(() => {
    let current = true;
    setError('');
    myAwards()
      .then((all) => {
        const found = all?.awards.find((a) => a.id === id);
        if (current) found ? setAward(found) : setError('This badge is not here any more.');
      })
      .catch((e: Error) => current && setError(e.message));
    return () => { current = false; };
  }, [id, attempt]);

  const rows = award ? [
    ['Where', sourceText(award)],
    ['When', periodText(award.period)],
    ['Rank', `${award.rank} of ${award.stats.ranked}`],
    [WHAT[metricOf(award)], score(metricOf(award), award.stats.value)],
  ] : [];

  return (
    <RefreshScroll style={{ flex: 1 }} contentContainerStyle={s.pad} header={<Header back={6} title="Your badge" />}>
      {!award && !error && <Text style={s.note}>Loading…</Text>}
      {!!error && (
        <View style={s.card}>
          <Text style={s.note}>{error}</Text>
          <Press onPress={() => setAttempt(attempt + 1)}><Text style={s.more}>Try again</Text></Press>
        </View>
      )}
      {award && (
        <>
          <View style={[s.card, { alignItems: 'center' }]}>
            <Medal rank={award.rank} size={140} />
            <Text style={s.big}>{PLACES[award.rank]}</Text>
            <Text style={s.name}>{award.title}</Text>
            <ShareButton label="Share this badge" card={{ kind: 'award', rank: award.rank, title: award.title, where: sourceText(award), when: periodText(award.period) }} />
          </View>
          <View style={s.card}>
            {rows.map(([name, value]) => (
              <View key={name} style={s.row}><Text style={s.label}>{name}</Text><Text style={s.name}>{value}</Text></View>
            ))}
          </View>
        </>
      )}
    </RefreshScroll>
  );
};

const s = StyleSheet.create({
  pad: { paddingHorizontal: 20, paddingBottom: 28, gap: 14 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 24, padding: 18, gap: 10, boxShadow: '0px 6px 18px rgba(20,150,170,0.08)' },
  big: { fontSize: 26, fontWeight: '900', color: INK },
  name: { fontSize: 15.5, fontWeight: '800', color: INK },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 32 },
  label: { fontSize: 14.5, fontWeight: '700', color: SOFT },
  note: { fontSize: 14, fontWeight: '600', color: SOFT, textAlign: 'center', paddingVertical: 10 },
  more: { textAlign: 'center', paddingVertical: 8, fontWeight: '800', color: '#009D9D' },
});
