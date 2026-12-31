/** A full ranking: everyone, a page at a time, with a button that takes you straight to your own row. */
import { EmptyState } from './EmptyState';
import React, { useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from './Text';
import { Press } from './Motion';
import { MomiGrid } from './Momi';
import { picture, type Avatar } from './avatars';
import { useMomi } from '../context/MomiContext';

export type Rank = { lead: string; name: string; avatar: string; me: boolean; value: string; note?: string; noteColor?: string; onPress?: () => void };
const PAGE = 20;
const ROW = 56;
const FACE = 44;

export function Ranks({ title, sub, rows, empty, scroll }: { title: string; sub?: string; rows: Rank[]; empty: string; scroll: React.RefObject<React.ComponentRef<typeof ScrollView> | null> }) {
  const { state } = useMomi();
  const [shown, setShown] = useState(PAGE);
  const cardY = useRef(0), blockY = useRef<number | null>(null), wanted = useRef(false);
  const mine = rows.findIndex((r) => r.me);
  const jump = () => scroll.current?.scrollTo({ y: cardY.current + (blockY.current ?? 0) + (mine % PAGE) * ROW - 220, animated: true });
  const arrived = () => { if (wanted.current) { wanted.current = false; setTimeout(jump, 50); } };
  const find = () => {
    if (mine < shown && blockY.current !== null) return jump();
    wanted.current = true;
    setShown(Math.ceil((mine + 1) / PAGE) * PAGE);
  };
  return (
    <View style={s.card} onLayout={(e) => { cardY.current = e.nativeEvent.layout.y; }}>
      <View style={s.top}>
        <View style={{ flex: 1 }}>
          <Text style={s.head}>{title}</Text>
          <Text style={s.small}>{[`${rows.length} ${rows.length === 1 ? 'person' : 'people'}`, sub].filter(Boolean).join(' · ')}</Text>
        </View>
        {mine >= 0 && (
          <Press accessibilityLabel="Find me" onPress={find} style={s.find}><Ionicons name="locate" size={16} color="#FFFFFF" /><Text style={s.findText}>Find me</Text></Press>
        )}
      </View>
      {!rows.length && !!empty && <EmptyState title={empty} text="Check back soon." mood="panda" />}
      {/* One view draws a whole page of faces: a view for each row would be more than a phone can run at once */}
      {Array.from({ length: Math.ceil(Math.min(shown, rows.length) / PAGE) }, (_, page) => {
        const part = rows.slice(page * PAGE, Math.min(shown, (page + 1) * PAGE));
        return (
          <View key={page} onLayout={(e) => { if (page === Math.floor(mine / PAGE)) { blockY.current = e.nativeEvent.layout.y; arrived(); } }}>
            {part.map((r, i) => (
              <Press key={i} onPress={r.onPress} style={[s.row, r.me && s.mine]}>
                <Text style={s.lead}>{r.lead}</Text>
                <View style={{ width: FACE }} />
                <View style={{ flex: 1 }}>
                  <Text style={s.name} numberOfLines={1}>{r.me ? `${state.answers.name || r.name || 'You'} (You)` : r.name}</Text>
                  {!!r.note && <Text style={[s.note, { color: r.noteColor }]} numberOfLines={1}>{r.note}</Text>}
                </View>
                <Text style={s.value}>{r.value}</Text>
                {!!r.onPress && <Ionicons name="chevron-forward" size={16} color="#00AFC4" />}
              </Press>
            ))}
            <View pointerEvents="none" style={s.faces}>
              <MomiGrid moods={part.map((r) => (r.me ? picture(state.featuredCrewId) : ((r.avatar || 'panda') as Avatar)))} cols={1} width={FACE} cell={ROW} />
            </View>
          </View>
        );
      })}
      {rows.length > shown && <Press onPress={() => setShown(shown + PAGE)}><Text style={s.more}>{`Show more (${rows.length - shown} left)`}</Text></Press>}
    </View>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: '#FFFFFF', borderRadius: 24, padding: 14, gap: 4, boxShadow: '0px 6px 18px rgba(20,150,170,0.08)' },
  top: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 6 },
  head: { fontSize: 17, fontWeight: '900', color: '#0C1A4B' },
  small: { fontSize: 13, fontWeight: '600', color: '#35436C' },
  find: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#01B7C2', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 9 },
  findText: { color: '#FFFFFF', fontWeight: '900', fontSize: 13 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, height: ROW, paddingHorizontal: 8, borderRadius: 16, borderWidth: 2, borderColor: 'transparent' },
  mine: { backgroundColor: '#DBF3FD', borderColor: '#01B7C2' },
  lead: { width: 24, fontSize: 14, fontWeight: '900', color: '#35436C', textAlign: 'center' },
  // Row border, padding, the number and the gap after it
  faces: { position: 'absolute', left: 44, top: 0 },
  name: { fontSize: 15, fontWeight: '800', color: '#0C1A4B' },
  note: { fontSize: 12, fontWeight: '800' },
  value: { fontSize: 14.5, fontWeight: '800', color: '#0C1A4B' },
  more: { textAlign: 'center', paddingVertical: 10, fontWeight: '800', color: '#009D9D' },
});
