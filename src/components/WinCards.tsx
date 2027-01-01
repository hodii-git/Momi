// Plan and rules: BUILD_PLAN.md at the repository root (P5-05). Read it before changing this file.
/** "Your win cards" on Home: small versions of the share cards. Nothing to show means no section at all. */
import React, { useEffect, useRef, useState } from 'react';
import { AppState, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { shareCard } from '../share';
import { Text } from './Text';
import { Press, Rise } from './Motion';
import { CARD, ShareCardArt, ShareSheet, Still, type Card } from './ShareCard';
import { picture } from './avatars';
import { useMomi, fmtMins } from '../context/MomiContext';
import { stats } from '../history';
import { leaderboard, myAwards, type Award, type BoardPage } from '../api';
import { periodText, sourceText } from '../awardText';

const BADGES = 6;

export function useWinCards() {
  const { state } = useMomi();
  const [rank, setRank] = useState<BoardPage | null>(null);
  const [awards, setAwards] = useState<Award[]>([]);
  const [open, setOpen] = useState<Card | null>(null);
  // Offline or not joined: those cards are simply left out, and Home carries on
  useEffect(() => {
    let current = true;
    const load = () => {
      leaderboard('world', 'week').then((b) => current && setRank(b)).catch(() => {});
      myAwards().then((a) => current && setAwards(a?.awards ?? [])).catch(() => {});
    };
    load();
    // Reopening the app can bring new wins
    const sub = AppState.addEventListener('change', (st) => { if (st === 'active') load(); });
    return () => { current = false; sub.remove(); };
  }, []);

  const won = stats(state.log, null);
  const cards: { key: string; card: Card }[] = [
    ...(won.streak > 0 ? [{ key: 'streak', card: { kind: 'streak', streak: won.streak, best: won.best, wins: won.wins, level: won.level } as Card }] : []),
    ...(rank?.mine ? [{ key: 'rank', card: { kind: 'rank', rank: rank.mine.rank, total: rank.total, board: 'World', period: 'Week', value: fmtMins(Math.round(rank.mine.value)), measure: 'A DAY' } as Card }] : []),
    ...[...awards].sort((a, b) => b.earnedAt.localeCompare(a.earnedAt)).slice(0, BADGES)
      .map((a) => ({ key: a.id, card: { kind: 'award', rank: a.rank, title: a.title, where: sourceText(a), when: periodText(a.period) } as Card })),
  ];
  return cards;
}

function WinCard({ card, name, mood, width, onOpen }: { card: Card; name: string; mood: string; width: number; onOpen: () => void }) {
  const { showToast } = useMomi();
  const shot = useRef<React.ComponentRef<typeof View>>(null);
  const scale = width / CARD.width;
  const label = card.kind === 'streak' ? 'Streak card' : card.kind === 'rank' ? 'Leaderboard card' : `Badge card, ${card.title}`;
  const send = () => shareCard(shot).catch((e) => showToast((e as Error).message || 'Could not share the card'));
  return (
    <View style={[s.thumb, { width, height: CARD.height * scale }]}>
      <Still ref={shot} card={card} mood={mood} name={name} />
      <Press accessibilityRole="button" accessibilityLabel={label} onPress={onOpen}>
        <View style={[s.full, { transform: [{ scale }] }]} pointerEvents="none"><ShareCardArt live card={card} mood={mood} name={name} /></View>
      </Press>
      <Press accessibilityRole="button" accessibilityLabel={`Share ${label}`} onPress={send} style={s.icon} hitSlop={8}>
        <Ionicons name="share-social" size={13} color="#FFFFFF" />
      </Press>
    </View>
  );
}

/** Three across, then onto the next row. */
export function WinCards() {
  const { state } = useMomi();
  const cards = useWinCards();
  const [open, setOpen] = useState<Card | null>(null);
  const [width, setWidth] = useState(0);
  if (!cards.length) return null;
  const name = String(state.answers.name || '').trim().split(' ')[0];

  return (
    <Rise delay={400} style={{ gap: 8 }}>
      <Text style={s.head}>Your win cards</Text>
      <View style={s.grid} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {width > 0 && cards.map(({ key, card }) => (
          <WinCard key={key} card={card} name={name} mood={picture(state.featuredCrewId)} width={(width - 16) / 3} onOpen={() => setOpen(card)} />
        ))}
      </View>
      {open && <ShareSheet card={open} onClose={() => setOpen(null)} />}
    </Rise>
  );
}

const s = StyleSheet.create({
  head: { fontSize: 15, fontWeight: '800', color: '#35436C' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  thumb: { borderRadius: 14, overflow: 'hidden' },
  full: { width: CARD.width, height: CARD.height, transformOrigin: 'top left' },
  icon: { position: 'absolute', right: 4, top: 26, width: 24, height: 24, borderRadius: 12, backgroundColor: 'rgba(0,0,0,0.35)', alignItems: 'center', justifyContent: 'center' },
});
