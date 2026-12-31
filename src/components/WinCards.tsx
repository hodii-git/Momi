// Plan and rules: BUILD_PLAN.md at the repository root (P5-05). Read it before changing this file.
/** "Your win cards" on Home: small versions of the share cards. Nothing to show means no section at all. */
import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Text } from './Text';
import { Press, Rise } from './Motion';
import { CARD, ShareCardArt, ShareSheet, type Card } from './ShareCard';
import { picture } from './avatars';
import { useMomi, fmtMins } from '../context/MomiContext';
import { stats } from '../history';
import { leaderboard, myAwards, type Award, type BoardPage } from '../api';
import { periodText, sourceText } from '../awardText';

const SCALE = 0.46;
const BADGES = 6;

export function WinCards() {
  const { state } = useMomi();
  const [rank, setRank] = useState<BoardPage | null>(null);
  const [awards, setAwards] = useState<Award[]>([]);
  const [open, setOpen] = useState<Card | null>(null);
  // Offline or not joined: those cards are simply left out, and Home carries on
  useEffect(() => {
    let current = true;
    leaderboard('world', 'week').then((b) => current && setRank(b)).catch(() => {});
    myAwards().then((a) => current && setAwards(a?.awards ?? [])).catch(() => {});
    return () => { current = false; };
  }, []);

  const won = stats(state.log, null);
  const cards: { key: string; card: Card }[] = [
    ...(won.streak > 0 ? [{ key: 'streak', card: { kind: 'streak', streak: won.streak, best: won.best, wins: won.wins, level: won.level } as Card }] : []),
    ...(rank?.mine ? [{ key: 'rank', card: { kind: 'rank', rank: rank.mine.rank, total: rank.total, board: 'World', period: 'Week', value: fmtMins(Math.round(rank.mine.value)), measure: 'A DAY' } as Card }] : []),
    ...[...awards].sort((a, b) => b.earnedAt.localeCompare(a.earnedAt)).slice(0, BADGES)
      .map((a) => ({ key: a.id, card: { kind: 'award', rank: a.rank, title: a.title, where: sourceText(a), when: periodText(a.period) } as Card })),
  ];
  if (!cards.length) return null;
  const name = String(state.answers.name || '').trim().split(' ')[0];

  return (
    <Rise delay={400} style={{ gap: 8 }}>
      <Text style={s.head}>Your win cards</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
        {cards.map(({ key, card }) => (
          <Press key={key} accessibilityRole="button" accessibilityLabel={card.kind === 'streak' ? 'Streak card' : card.kind === 'rank' ? 'Leaderboard card' : `Badge card, ${card.title}`} onPress={() => setOpen(card)} style={s.thumb}>
            <View style={s.full} pointerEvents="none"><ShareCardArt card={card} mood={picture(state.featuredCrewId)} name={name} /></View>
          </Press>
        ))}
      </ScrollView>
      {open && <ShareSheet card={open} onClose={() => setOpen(null)} />}
    </Rise>
  );
}

const s = StyleSheet.create({
  head: { fontSize: 15, fontWeight: '800', color: '#35436C' },
  thumb: { width: CARD.width * SCALE, height: CARD.height * SCALE, borderRadius: 14, overflow: 'hidden' },
  full: { width: CARD.width, height: CARD.height, transformOrigin: 'top left', transform: [{ scale: SCALE }] },
});
