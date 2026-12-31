// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
/** The cards people share (P5-05): a streak, a leaderboard rank or a badge, drawn to be saved as a picture. */
import React, { useRef, useState } from 'react';
import { Image, Modal, Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Defs, G, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { Text } from './Text';
import { Frame } from './Frame';
import { TealButton } from './Common';
import { Press, Rise } from './Motion';
import { Medal } from './Art';
import { picture, type Avatar } from './avatars';
import { Momi } from './Momi';
import { useMomi } from '../context/MomiContext';
import { shareCard } from '../share';

/** Still drawings of every profile picture: the live avatar is a web view, which cannot be photographed. */
const ART: Record<string, number> = {
  idle: require('../../assets/share/idle.png'),
  hi: require('../../assets/share/hi.png'),
  happy: require('../../assets/share/happy.png'),
  great: require('../../assets/share/great.png'),
  clap: require('../../assets/share/clap.png'),
  talk: require('../../assets/share/talk.png'),
  wink: require('../../assets/share/wink.png'),
  wow: require('../../assets/share/wow.png'),
  sleep: require('../../assets/share/sleep.png'),
  sad: require('../../assets/share/sad.png'),
  moody: require('../../assets/share/moody.png'),
  congrats: require('../../assets/share/congrats.png'),
  hooray: require('../../assets/share/hooray.png'),
  deer: require('../../assets/share/deer.png'),
  hippo: require('../../assets/share/hippo.png'),
  lion: require('../../assets/share/lion.png'),
  bear: require('../../assets/share/bear.png'),
  peacock: require('../../assets/share/peacock.png'),
  octopus: require('../../assets/share/octopus.png'),
  panda: require('../../assets/share/panda.png'),
  monkey: require('../../assets/share/monkey.png'),
  polarBear: require('../../assets/share/polarBear.png'),
  owl: require('../../assets/share/owl.png'),
  fox: require('../../assets/share/fox.png'),
};

export type Card =
  | { kind: 'streak'; streak: number; best: number; wins: number; level: number; app?: string }
  | { kind: 'rank'; rank: number; total: number; board: string; period: string; value: string; measure: string }
  | { kind: 'award'; rank: 1 | 2 | 3; title: string; where: string; when: string };

const W = 320, H = 400;
const THEMES = {
  streak: ['#FFA21F', '#F2416B', '#361570'],
  rank: ['#08D3CE', '#0A7DB8', '#141F5C'],
  1: ['#FFC531', '#E4700C', '#551B60'],
  2: ['#AFC3DD', '#5A6DA3', '#1A2254'],
  3: ['#F0A06A', '#B14C38', '#361A45'],
} as const;
const CONFETTI = ['#FFE45C', '#7CF2E4', '#FFFFFF', '#FF9EC4', '#B9A4FF'];
const PLACE = { 1: '1ST PLACE', 2: '2ND PLACE', 3: '3RD PLACE' } as const;

/** Light rays and a glow behind the character, with confetti that falls the same way every time. */
function Backdrop({ cy }: { cy: number }) {
  const cx = W / 2;
  const ray = (i: number) => {
    const at = (a: number) => `${cx + 420 * Math.cos(a)} ${cy + 420 * Math.sin(a)}`;
    const a = (i / 14) * Math.PI * 2;
    return `M${cx} ${cy}L${at(a)}L${at(a + 0.2)}Z`;
  };
  return (
    <Svg width={W} height={H} style={StyleSheet.absoluteFill}>
      <Defs>
        <RadialGradient id="glow" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.75" />
          <Stop offset="0.55" stopColor="#FFF6C9" stopOpacity="0.22" />
          <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <G opacity={0.08}>{Array.from({ length: 14 }, (_, i) => <Path key={i} d={ray(i)} fill="#FFFFFF" />)}</G>
      <Circle cx={cx} cy={cy} r={132} fill="url(#glow)" />
      {Array.from({ length: 46 }, (_, i) => {
        // Kept between the header and the words, so no text is crossed out
        const x = (i * 137.5) % W, y = 48 + ((i * 89.3 + (i % 5) * 31) % 160);
        if (Math.abs(x - cx) < 78 && Math.abs(y - cy) < 80) return null;
        const color = CONFETTI[i % CONFETTI.length];
        return i % 3 === 0
          ? <Path key={i} d={`M${x} ${y - 6}l1.6 4.4 4.4 1.6-4.4 1.6-1.6 4.4-1.6-4.4-4.4-1.6 4.4-1.6z`} fill={color} opacity={0.9} />
          : <Rect key={i} x={x} y={y} width={4} height={9} rx={2} fill={color} opacity={0.75} transform={`rotate(${(i * 47) % 180} ${x + 2} ${y + 4.5})`} />;
      })}
    </Svg>
  );
}

const Stats = ({ items }: { items: [string, string][] }) => (
  <View style={s.stats}>
    {items.map(([label, value], i) => (
      <View key={label} style={[s.stat, i > 0 && s.divider]}>
        <Text style={s.statValue} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
        <Text style={s.statLabel}>{label}</Text>
      </View>
    ))}
  </View>
);

export const ShareCardArt = React.forwardRef<React.ComponentRef<typeof View>, { card: Card; mood: string; name: string; live?: boolean }>(({ card, mood, name, live }, ref) => {
  const theme = THEMES[card.kind === 'award' ? card.rank : card.kind];
  const tag = card.kind === 'streak' ? (card.app ? `${card.app.toUpperCase()} STREAK` : 'STREAK') : card.kind === 'rank' ? 'LEADERBOARD' : 'BADGE EARNED';
  return (
    <View ref={ref} collapsable={false} style={s.card}>
      <LinearGradient colors={theme} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={StyleSheet.absoluteFill} />
      <Backdrop cy={126} />
      <View style={s.top}>
        <Text style={s.brand}>MOMI</Text>
        <View style={s.tag}><Text style={s.tagText} numberOfLines={1}>{tag}</Text></View>
      </View>

      <View style={s.stage}>
        <View style={s.halo}><View style={s.disc} /></View>
        {live ? <Momi mood={mood as Avatar} size={150} /> : <Image source={ART[mood] ?? ART.happy} style={s.art} resizeMode="contain" />}
        {card.kind === 'award' && <View style={s.medal}><Medal rank={card.rank} size={82} /></View>}
        {card.kind === 'streak' && <Text style={s.flame}>🔥</Text>}
        {card.kind === 'rank' && card.rank <= 3 && <Text style={s.crown}>👑</Text>}
      </View>

      <View style={{ alignItems: 'center' }}>
        {card.kind === 'streak' && <>
          <Text style={s.huge}>{card.streak}</Text>
          <Text style={s.caption}>{card.streak === 1 ? 'DAY UNDER MY LIMIT' : 'DAYS IN A ROW UNDER MY LIMIT'}</Text>
        </>}
        {card.kind === 'rank' && <>
          <Text style={s.huge}>{`#${card.rank.toLocaleString('en')}`}</Text>
          <Text style={s.caption}>{`OF ${card.total.toLocaleString('en')} ${card.total === 1 ? 'PERSON' : 'PEOPLE'}`}</Text>
        </>}
        {card.kind === 'award' && <>
          <Text style={s.big}>{PLACE[card.rank]}</Text>
          <Text style={s.title} numberOfLines={2} adjustsFontSizeToFit>{card.title}</Text>
        </>}
      </View>

      <Stats items={card.kind === 'streak' ? [['BEST', `${card.best}`], ['LEVEL', `${card.level}`], ['DAYS WON', `${card.wins}`]]
        : card.kind === 'rank' ? [['BOARD', card.board], ['PERIOD', card.period], [card.measure, card.value]]
          : [['WON IN', card.where], ['WHEN', card.when.replace('Week of ', '')]]} />
      <Text style={s.foot} numberOfLines={1}>{name ? `${name} · scrolling less with MOMI` : 'Scrolling less with MOMI'}</Text>
    </View>
  );
});

export const CARD = { width: W, height: H };

/** The still copy that gets shared, kept off screen: the moving character is a web view and cannot be photographed. */
export const Still = React.forwardRef<React.ComponentRef<typeof View>, { card: Card; mood: string; name: string }>((props, ref) => (
  <View style={{ position: 'absolute', left: -10000, top: 0 }} pointerEvents="none" aria-hidden importantForAccessibility="no-hide-descendants">
    <ShareCardArt ref={ref} {...props} />
  </View>
));

/** The card over the screen, with the button that sends it. Tapping outside closes it. */
export function ShareSheet({ card, onClose }: { card: Card; onClose: () => void }) {
  const { state, showToast } = useMomi();
  const shot = useRef<React.ComponentRef<typeof View>>(null);
  const [busy, setBusy] = useState(false);
  const name = String(state.answers.name || '').trim().split(' ')[0];
  const send = async () => {
    setBusy(true);
    try {
      await shareCard(shot);
    } catch (e) {
      showToast((e as Error).message || 'Could not share the card');
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: 'rgba(8,12,40,0.82)' }}>
        <Frame clear>
          <View style={s.shade}>
            <Pressable accessibilityLabel="Close" style={StyleSheet.absoluteFill} onPress={onClose} />
            <Press accessibilityRole="button" accessibilityLabel="Close card" onPress={onClose} style={s.close}><Ionicons name="close" size={26} color="#FFFFFF" /></Press>
            <Rise style={{ alignItems: 'center', gap: 16 }}>
              <Still ref={shot} card={card} mood={picture(state.featuredCrewId)} name={name} />
              <View style={s.lift}><ShareCardArt live card={card} mood={picture(state.featuredCrewId)} name={name} /></View>
              <TealButton big label={busy ? 'Preparing…' : 'Share'} disabled={busy} onPress={send} style={{ width: W }} />
            </Rise>
          </View>
        </Frame>
      </View>
    </Modal>
  );
}

/** A small button that opens the card. */
export function ShareButton({ card, label = 'Share', light }: { card: Card; label?: string; light?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Press accessibilityRole="button" accessibilityLabel={label} onPress={() => setOpen(true)} style={[s.button, light && { backgroundColor: '#FFFFFF' }]}>
        <Ionicons name="share-social" size={15} color={light ? '#B45309' : '#FFFFFF'} />
        <Text style={[s.buttonText, light && { color: '#B45309' }]}>{label}</Text>
      </Press>
      {open && <ShareSheet card={card} onClose={() => setOpen(false)} />}
    </>
  );
}

const s = StyleSheet.create({
  card: { width: W, height: H, overflow: 'hidden', paddingHorizontal: 16, paddingTop: 14 },
  lift: { borderRadius: 26, overflow: 'hidden', boxShadow: '0px 18px 40px rgba(0,0,0,0.45)' },
  close: { position: 'absolute', top: 20, right: 20, zIndex: 2, width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' },
  shade: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brand: { color: '#FFFFFF', fontSize: 20, fontWeight: '900', letterSpacing: 3 },
  tag: { maxWidth: 180, backgroundColor: 'rgba(255,255,255,0.2)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.45)', borderRadius: 999, paddingHorizontal: 11, paddingVertical: 4 },
  tagText: { color: '#FFFFFF', fontSize: 10.5, fontWeight: '900', letterSpacing: 1.2 },
  stage: { height: 172, alignItems: 'center', justifyContent: 'center', marginTop: 2 },
  halo: { position: 'absolute', width: 158, height: 158, borderRadius: 79, borderWidth: 2, borderColor: 'rgba(255,255,255,0.55)', alignItems: 'center', justifyContent: 'center' },
  disc: { width: 138, height: 138, borderRadius: 69, backgroundColor: 'rgba(255,255,255,0.22)' },
  art: { width: 172, height: 172 },
  medal: { position: 'absolute', right: 34, bottom: -6 },
  flame: { position: 'absolute', right: 56, bottom: 0, fontSize: 46 },
  crown: { position: 'absolute', top: -4, fontSize: 34 },
  huge: { color: '#FFFFFF', fontSize: 76, lineHeight: 82, fontWeight: '900', textShadowColor: 'rgba(0,0,0,0.22)', textShadowOffset: { width: 0, height: 4 }, textShadowRadius: 10 },
  big: { color: '#FFFFFF', fontSize: 38, lineHeight: 46, fontWeight: '900', letterSpacing: 1 },
  title: { color: '#FFFFFF', fontSize: 16, lineHeight: 21, fontWeight: '700', textAlign: 'center', height: 42, paddingHorizontal: 12 },
  caption: { color: 'rgba(255,255,255,0.94)', fontSize: 11.5, fontWeight: '900', letterSpacing: 1.6 },
  stats: { position: 'absolute', left: 16, right: 16, bottom: 36, flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.14)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.28)', borderRadius: 18, paddingVertical: 9 },
  stat: { flex: 1, alignItems: 'center', paddingHorizontal: 6, gap: 1 },
  divider: { borderLeftWidth: 1, borderLeftColor: 'rgba(255,255,255,0.28)' },
  statValue: { color: '#FFFFFF', fontSize: 16, fontWeight: '900' },
  statLabel: { color: 'rgba(255,255,255,0.75)', fontSize: 9, fontWeight: '900', letterSpacing: 1.1 },
  foot: { position: 'absolute', left: 16, right: 16, bottom: 12, textAlign: 'center', color: 'rgba(255,255,255,0.8)', fontSize: 11, fontWeight: '700' },
  button: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#01B7C2', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 },
  buttonText: { color: '#FFFFFF', fontSize: 13, fontWeight: '900' },
});
