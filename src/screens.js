import React from 'react';
import { TextInput, View } from 'react-native';
import Slider from '@react-native-community/slider';
import Svg, { Circle, Path } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { CREW_GRID } from './art';
import { AppIcon, Badge, Banner, Bar, Button, C, Card, Char, Chevron, F, Float, Press, Round, Row, Sub, T, TEAL, Title } from './ui';

const mins = (m) => `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m`;
const APPS = { tiktok: 'TikTok', instagram: 'Instagram', youtube: 'YouTube' };
const Logo = ({ s = 36 }) => <T s={s} f={F.display} c={C.teal}>MOMI</T>;
const Pad = (p) => <View {...p} style={[{ paddingHorizontal: 20, marginTop: 14 }, p.style]} />;
const Header = ({ back, right }) => <Pad style={{ marginTop: 4 }}><Row style={{ justifyContent: 'space-between' }}><Round icon="chevron-back" label="Back" onPress={back} />{right}</Row></Pad>;
const H = ({ children }) => <T f={F.black} s={15} style={{ marginBottom: 8 }}>{children}</T>;
const Check = () => <Badge colors={TEAL} size={22}><Ionicons name="checkmark" size={14} color={C.white} /></Badge>;

function Splash({ go }) {
  return <>
    <View style={{ alignItems: 'center' }}><Logo s={40} /></View>
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><Float><Char type="mamaMomi" size={262} opts={{ cloudHalo: true }} /></Float></View>
    <Pad style={{ gap: 12, paddingBottom: 20 }}>
      <Title s={33}>{'Make time\nyours again'}</Title>
      <Sub>{'Track. Limit. Get help.\nBuild better habits.'}</Sub>
      <Button label="Sign up →" onPress={() => go(2)} />
      <Button outline label="Log in" onPress={() => go(5)} />
    </Pad>
  </>;
}

function Mode({ go, back, s, set }) {
  const modes = [['own', 'On my own', 'Set limits and track progress.', 'mamaMomi'], ['together', 'Together', 'Compete and support each other.', 'togetherDuo'], ['referee', 'With a referee', 'Let someone you trust keep you accountable.', 'refereeBear']];
  return <>
    <Header back={() => back(1)} right={<Press onPress={() => go(5)}><T f={F.bold} c={C.teal}>skip</T></Press>} />
    <Pad><Title>{'How do you want\nto make a change?'}</Title><Sub>Pick what works for you:</Sub></Pad>
    <Pad style={{ gap: 12 }}>{modes.map(([id, title, desc, char]) => (
      <Card key={id} onPress={() => set({ mode: id })} style={s.mode === id && { borderColor: C.teal, borderWidth: 2 }}>
        <Row><Char type={char} size={78} still />
          <View style={{ flex: 1 }}><T s={16} f={F.black}>{title}</T><T s={12.5} c={C.slate}>{desc}</T></View>
          {s.mode === id ? <Check /> : <Chevron />}</Row>
      </Card>))}</Pad>
    <Pad><Button label="Continue →" onPress={() => go(3)} /></Pad>
  </>;
}

function Limits({ go, back, s, set, toast }) {
  const step = (d) => set({ limit: Math.max(30, Math.min(300, s.limit + d)) });
  return <>
    <Header back={() => back(2)} />
    <Pad><Title>Set your limits</Title><Sub>{'Choose the apps you want\nto monitor and set a daily goal.'}</Sub></Pad>
    <Pad><Row style={{ justifyContent: 'space-around' }}>{Object.entries(APPS).map(([id, name]) => (
      <Press key={id} onPress={() => set({ apps: { ...s.apps, [id]: !s.apps[id] } })} style={{ alignItems: 'center', gap: 6, opacity: s.apps[id] ? 1 : 0.45 }}>
        <AppIcon id={id} size={58} /><T f={F.bold} s={12.5}>{name}</T>{s.apps[id] && <View style={{ position: 'absolute', top: -6, right: -6 }}><Check /></View>}
      </Press>))}</Row></Pad>
    <Pad><Button outline label="+ Add more" onPress={() => toast('More apps coming soon!')} /></Pad>
    <Pad><Card><T f={F.bold} c={C.slate} style={{ textAlign: 'center' }}>Daily limit</T>
      <Row style={{ justifyContent: 'space-between', marginVertical: 10 }}>
        <Round icon="remove" label="Less time" onPress={() => step(-15)} /><T s={32} f={F.display}>{mins(s.limit)}</T><Round icon="add" label="More time" onPress={() => step(15)} />
      </Row>
      <Slider minimumValue={30} maximumValue={300} step={15} value={s.limit} onValueChange={(limit) => set({ limit })} minimumTrackTintColor={C.teal} maximumTrackTintColor="#DDF3F4" thumbTintColor={C.dark} />
      <Row style={{ justifyContent: 'space-between' }}>{['30m', '2h 30m', '5h'].map((x) => <T key={x} s={11} c="#94A3B8">{x}</T>)}</Row>
    </Card></Pad>
    <Pad><Button label="Next →" onPress={() => go(4)} /></Pad>
  </>;
}

function Invite({ go, back, s, set, toast }) {
  return <>
    <Header back={() => back(3)} />
    <Pad><Title s={26}>{'A little backup\nhelps'}</Title><Sub>{'Invite a friend, parent or anyone\nyou trust to be your referee.'}</Sub></Pad>
    <Pad><Card><TextInput value={s.email} onChangeText={(email) => set({ email })} placeholder="Enter their email address" placeholderTextColor="#94A3B8" keyboardType="email-address" autoCapitalize="none" style={{ fontFamily: F.body, color: C.navy, padding: 0 }} /></Card></Pad>
    <Pad><H>Relationship</H><Row style={{ flexWrap: 'wrap' }}>{['Friend', 'Parent', 'Partner', 'Other'].map((r) => (
      <Card key={r} onPress={() => set({ rel: r })} style={[{ width: '47%', alignItems: 'center' }, s.rel === r && { borderColor: C.teal, backgroundColor: '#E8FBFB' }]}><T f={F.bold} c={s.rel === r ? C.dark : C.navy}>{r}</T></Card>))}</Row></Pad>
    <Pad style={{ marginTop: 28 }}><Button label="Send Invitation →" onPress={() => { toast(`Invite sent (${s.rel})! 🎉`); setTimeout(() => go(5), 550); }} /><Sub>{"They'll get a simple invite\nto join Momi."}</Sub></Pad>
  </>;
}

function Home({ go }) {
  const r = 58, len = 2 * Math.PI * r;
  return <>
    <Pad style={{ marginTop: 4 }}><Row style={{ justifyContent: 'space-between' }}><Logo s={28} />
      <View><Round icon="notifications-outline" label="View Alex's alert" onPress={() => go(8)} /><View style={{ position: 'absolute', right: 0, top: 0, width: 11, height: 11, borderRadius: 6, backgroundColor: '#EF4444' }} /></View></Row>
      <T s={22} f={F.display} style={{ marginTop: 8 }}>Your day, your time ✨</T></Pad>
    <Pad><Row style={{ justifyContent: 'space-between' }}>
      <View style={{ width: 150, height: 150, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={150} height={150} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
          <Circle cx={75} cy={75} r={r} stroke="#DFF3F4" strokeWidth={13} fill="#FFFFFF88" />
          <Circle cx={75} cy={75} r={r} stroke={C.teal} strokeWidth={13} fill="none" strokeLinecap="round" strokeDasharray={len} strokeDashoffset={len * (1 - 108 / 120)} />
        </Svg>
        <T s={24} f={F.display}>1h 48m</T><T s={12} c={C.slate}>of 2h 00m</T>
      </View>
      <Float distance={4}><Char type="mamaMomi" size={164} opts={{ showPhone: true }} /></Float></Row></Pad>
    <Pad><Card><H>App Usage Today</H>{[['tiktok', '1h 12m'], ['instagram', '24m'], ['youtube', '12m']].map(([id, time]) => (
      <Press key={id} onPress={() => go(9)}><Row style={{ paddingVertical: 7 }}><AppIcon id={id} /><T f={F.bold} style={{ flex: 1 }}>{APPS[id]}</T><T f={F.bold}>{time}</T><Chevron /></Row></Press>))}</Card></Pad>
    <Pad><Banner bg="#D6F5E3"><Row><Badge colors={['#34D399', '#16A34A']}><Ionicons name="time-outline" size={20} color={C.white} /></Badge>
      <View><T f={F.black} c="#14532D">12m remaining</T><T s={12} c="#166534">You're on track!</T></View></Row></Banner></Pad>
    <Pad><Button label="View progress →" onPress={() => go(9)} /></Pad>
  </>;
}

function Crew({ back, s, set, toast }) {
  const feat = CREW_GRID.find((c) => c.id === s.crew) || { id: 'mamaMomi', name: 'Mama Momi', rarity: 'Rare' };
  return <>
    <Header back={() => back(5)} />
    <Pad style={{ marginTop: 0 }}><Title s={23}>Your character crew</Title><Sub>Collect, unlock and grow your crew!</Sub></Pad>
    <Pad style={{ alignItems: 'center' }}><Card style={{ width: 190, alignItems: 'center', backgroundColor: '#E6F7F7' }}>
      <Float distance={4}><Char type={feat.id} size={126} /></Float><T f={F.black}>{feat.name}</T><T s={12} f={F.bold} c={C.dark}>{feat.rarity} · Unlocked ✓</T></Card></Pad>
    <Pad><Row style={{ flexWrap: 'wrap', justifyContent: 'space-between', gap: 10 }}>{CREW_GRID.map((c) => (
      <Card key={c.id} accessibilityLabel={c.name} onPress={() => c.unlocked ? set({ crew: c.id }) : toast('Keep your streak going to unlock! 🔒')} style={[{ width: '31%', aspectRatio: 1, padding: 6, alignItems: 'center', justifyContent: 'center' }, s.crew === c.id && { borderColor: C.teal, borderWidth: 2 }]}>
        <Char type={c.id} size={78} still /></Card>))}</Row></Pad>
    <Pad><Card><T f={F.black} c="#B45309" style={{ marginBottom: 6 }}>🔥 7 Day Streak</T><Bar pct={76} colors={['#FF9F1C', '#FFC83D']} track="#FDECC8" /></Card></Pad>
  </>;
}

function Leaderboard({ go, back }) {
  const rows = [[1, 'Alex', '3h 12m', 'panda', 8], [2, 'You', '3h 28m', 'mamaMomi', 9], [3, 'Mwende', '4h 05m', 'sloth', 7]];
  return <>
    <Header back={() => back(10)} />
    <Pad style={{ marginTop: 0 }}><Title s={24}>{'Less scroll,\nmore life'}</Title><Sub>{'Compete with your partner\nand reach the top!'}</Sub></Pad>
    <Pad><Row style={{ justifyContent: 'space-around' }}>
      <View style={{ alignItems: 'center' }}><Float distance={4}><Char type="mamaMomi" size={96} /></Float><T f={F.bold}>You</T></View>
      <T s={25} f={F.display}>VS</T>
      <View style={{ alignItems: 'center' }}><Float><Char type="panda" size={96} opts={{ crown: true }} /></Float><T f={F.bold}>Alex</T></View></Row></Pad>
    <Pad><Card><H>Weekly Leaderboard</H>{rows.map(([rank, name, time, char, to]) => (
      <Press key={name} onPress={() => go(to)}><Row style={{ padding: 8, borderRadius: 16, backgroundColor: name === 'You' ? '#E6F7F7' : 'transparent' }}>
        <T f={F.black}>{rank}</T><Char type={char} size={32} still /><T f={F.bold} style={{ flex: 1 }}>{name}</T><T f={F.bold}>{time}</T></Row></Press>))}</Card></Pad>
    <Pad><Card><T f={F.black}>🏆 Weekly Challenge</T><T s={12.5} c={C.slate} style={{ marginBottom: 10 }}>Stay under 3h daily this week!</T><Bar pct={57} /><T s={12.5} f={F.bold} style={{ textAlign: 'right' }}>4 / 7 days</T></Card></Pad>
    <Pad><Button label="Invite a partner →" onPress={() => go(4)} /></Pad>
  </>;
}

function Alert({ back, toast }) {
  const pts = [72, 68, 58, 48, 42, 32, 16];
  const line = pts.map((y, i) => `${i ? 'L' : 'M'}${12 + i * 46},${y}`).join(' ');
  return <>
    <Header back={() => back(5)} right={<Round icon="calendar-outline" label="Week" onPress={() => toast('Week: Mon, Dec 29 – Sun, Jan 4')} />} />
    <Pad><Row><Char type="mamaMomi" size={48} still /><View><T s={21} f={F.display}>Alex's progress</T><T s={12.5} c={C.slate}>Mon, Dec 29 – Sun, Jan 4</T></View></Row></Pad>
    <Pad><Banner bg="#FEE8E8"><T f={F.black} c="#DC2626">❗ Limit exceeded</T><T s={12.5} f={F.bold} c="#7F1D1D">4h 16m · Limit: 2h 00m</T></Banner></Pad>
    <Pad><H>App Usage</H>{[['tiktok', '4h 16m · 83%'], ['instagram', '32m · 11%'], ['youtube', '18m · 6%']].map(([id, text]) => <Row key={id} style={{ marginBottom: 8 }}><AppIcon id={id} /><T f={F.bold}>{text}</T></Row>)}</Pad>
    <Pad><Card><Svg width="100%" height={92} viewBox="0 0 300 92">
      <Path d={`${line} L288,82 L12,82 Z`} fill="#00B8B822" /><Path d={line} fill="none" stroke={C.teal} strokeWidth={3.2} />
      {pts.map((y, i) => <Circle key={i} cx={12 + i * 46} cy={y} r={i === 6 ? 6 : 4} fill={i === 6 ? '#EF4444' : C.teal} />)}</Svg>
      <Row style={{ justifyContent: 'space-between' }}>{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <T key={d} s={11} c={C.slate}>{d}</T>)}</Row></Card></Pad>
    <Pad><Banner bg="#EDF6FF"><T s={12.5} f={F.bold}>✉️ Alex is spending <T s={12.5} f={F.black}>2h 16m</T> more than their limit.</T></Banner></Pad>
    <Pad><Button label="Send reminder" onPress={() => toast('Friendly reminder sent to Alex! 💌')} /></Pad>
  </>;
}

function Week({ back }) {
  return <>
    <Header back={() => back(5)} />
    <Pad style={{ marginTop: 0 }}><Title s={23}>Your week in focus</Title></Pad>
    <Pad><Row style={{ alignItems: 'flex-end', height: 170, gap: 8 }}>
      <View style={{ height: 150, justifyContent: 'space-between', marginBottom: 18 }}>{['3h', '2h', '1h', '0h'].map((h) => <T key={h} s={11} c={C.slate}>{h}</T>)}</View>
      {[68, 54, 74, 58, 62, 66, 86].map((p, i) => <View key={i} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: 170 }}>
        <View style={{ width: 22, height: p * 1.5, borderRadius: 11, backgroundColor: i === 6 ? '#FF7A33' : C.teal }} /><T s={11} c={C.slate}>{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i]}</T></View>)}</Row></Pad>
    <Pad><Banner bg="#D6F5E3" style={{ alignItems: 'center' }}><T s={26} f={F.display}>🏆 12h 34m</T><T f={F.bold} c="#166534">Time saved</T><T s={11.5} c="#15803D">(+5h vs last week)</T></Banner></Pad>
    <Pad style={{ gap: 12 }}><H>App Breakdown</H>{[['tiktok', 42, TEAL], ['instagram', 33, ['#F59E0B', '#FCD34D']], ['youtube', 25, ['#16A34A', '#4ADE80']]].map(([id, p, colors]) => (
      <Row key={id}><AppIcon id={id} /><View style={{ flex: 1 }}><Bar pct={p * 1.9} colors={colors} height={12} track="#FFFFFF" /></View><T f={F.black}>{p}%</T></Row>))}</Pad>
    <Pad><Banner bg="#D6F5E3" style={{ alignItems: 'center' }}><T s={16} f={F.black}>Great progress! 🎉</T></Banner></Pad>
  </>;
}

function Community({ go, back }) {
  const trio = (types) => <Row style={{ justifyContent: 'center', alignItems: 'flex-end', gap: 0 }}>{types.map((t, i) => <Float key={t} distance={i === 1 ? 4 : 7}><Char type={t} size={i === 1 ? 104 : 90} /></Float>)}</Row>;
  return <>
    <Header back={() => back(5)} right={<Round icon="trophy" label="Leaderboard" onPress={() => go(7)} />} />
    <Pad style={{ marginTop: 0 }}><Title s={22}>{'Find your\naccountability circle'}</Title><Sub>{'Join a community, take on\nchallenges and grow together.'}</Sub></Pad>
    <Pad><Card>{trio(['panda', 'mamaMomi', 'peacock'])}<Press onPress={() => go(7)}><Row style={{ justifyContent: 'space-between' }}><View><T s={15.5} f={F.black}>Momi Squad</T><T s={12} c={C.slate}>12.4k members</T></View><Chevron color={C.navy} /></Row></Press></Card></Pad>
    <Pad><H>Community Challenges</H><Banner bg="#EDE9FE" onPress={() => go(7)}><Row><Badge colors={['#A78BFA', '#7C3AED']}><Ionicons name="star" size={20} color="#FDE047" /></Badge>
      <View style={{ flex: 1 }}><T f={F.black}>7-Day Focus</T><T s={12} f={F.bold} c="#5B21B6">Stay under 2h daily</T></View><Chevron color="#4C1D95" /></Row></Banner></Pad>
    <View style={{ flex: 1, justifyContent: 'flex-end', paddingTop: 16 }}>{trio(['refereeBear', 'octopus', 'panda'])}</View>
  </>;
}

export const SCREENS = { 1: Splash, 2: Mode, 3: Limits, 4: Invite, 5: Home, 6: Crew, 7: Leaderboard, 8: Alert, 9: Week, 10: Community };
