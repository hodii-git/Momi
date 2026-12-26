import React, { useEffect, useState } from 'react';
import { AppState, ScrollView, View } from 'react-native';
import Usage from '../modules/momi-usage';
import { AppPicker, Input } from './parts';
import { Bar, Button, C, Card, Char, F, Float, Press, Row, T, Title } from './ui';
import { TRIAL_DAYS, DAY, trialEnd } from './store';

const mins = (m) => `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m`;

function useUsage() {
  const [days, setDays] = useState([]);
  useEffect(() => {
    const read = () => Usage.usage(7).then(setDays).catch(() => {});
    read();
    const timer = setInterval(read, 30000);
    const sub = AppState.addEventListener('change', (s) => s === 'active' && read());
    return () => { clearInterval(timer); sub.remove(); };
  }, []);
  return days;
}

export default function Main({ data, update }) {
  const [tab, setTab] = useState('Home');
  const days = useUsage();
  const total = (day = {}) => data.apps.reduce((n, a) => n + (day[a.pkg] || 0), 0);
  const used = total(days[0]);
  const left = data.limit - used;
  const names = [...Array(7)].map((_, i) => new Date(Date.now() - i * DAY).toLocaleDateString('en', { weekday: 'short' }));
  const max = Math.max(data.limit, ...days.map(total), 1);

  const screens = {
    Home: <>
      <Title>Hi {data.profile.name} ✨</Title>
      <View style={{ alignItems: 'center' }}><Float><Char type="mamaMomi" size={170} opts={{ showPhone: true }} /></Float></View>
      <Card><T s={40} f={F.display} style={{ textAlign: 'center' }}>{mins(used)}</T><T c={C.slate} style={{ textAlign: 'center', marginBottom: 10 }}>of {mins(data.limit)} today</T>
        <Bar pct={Math.min(100, used / data.limit * 100)} colors={left > 0 ? ['#1FE0E0', '#009D9D'] : ['#FF5E57', '#DC2626']} />
        <T f={F.black} c={left > 0 ? '#16A34A' : '#DC2626'} style={{ textAlign: 'center', marginTop: 8 }}>{left > 0 ? `${mins(left)} remaining` : 'Limit reached. Your apps are blocked.'}</T></Card>
      <Card>{data.apps.map((a) => <Row key={a.pkg} style={{ justifyContent: 'space-between', paddingVertical: 6 }}><T f={F.bold}>{a.label}</T><T f={F.bold}>{mins(days[0]?.[a.pkg] || 0)}</T></Row>)}</Card>
    </>,
    Progress: <>
      <Title>Your week</Title>
      <Card>{days.map((d, i) => <View key={i} style={{ marginBottom: 10 }}><Row style={{ justifyContent: 'space-between' }}><T f={F.bold}>{i ? names[i] : 'Today'}</T><T c={C.slate}>{mins(total(d))}</T></Row><Bar pct={total(d) / max * 100} /></View>)}</Card>
      <Card><T s={28} f={F.display} c="#16A34A" style={{ textAlign: 'center' }}>{mins(Math.max(0, data.habits.hours * 60 - used))}</T><T c={C.slate} style={{ textAlign: 'center' }}>under your usual day so far today, on the apps you limit</T></Card>
      <T s={12} c={C.slate}>Android keeps only a few days of detailed history, so older days may show as zero.</T>
    </>,
    Community: <>
      <Title>Your circle</Title>
      <View style={{ alignItems: 'center' }}><Char type="togetherDuo" size={240} /></View>
      <Card><T f={F.bold} style={{ textAlign: 'center' }}>Leaderboards, referees and challenges arrive when online sync is added.</T></Card>
    </>,
    Profile: <>
      <Title>Your profile</Title>
      <Input value={data.profile.name} onChangeText={(name) => update({ profile: { ...data.profile, name } })} />
      <Card><T f={F.bold}>{data.profile.age} · {data.profile.gender} · {data.profile.country} · {data.profile.occupation}</T>
        <T c={C.slate}>Free trial: {Math.max(0, Math.ceil((trialEnd(data) - Date.now()) / DAY))} of {TRIAL_DAYS} days left</T></Card>
      <Card><T f={F.black}>Daily limit: {mins(data.limit)}</T><Row style={{ marginTop: 8 }}>{[-15, 15].map((d) => <View key={d} style={{ flex: 1 }}><Button outline label={d < 0 ? '− 15 min' : '+ 15 min'} onPress={() => update({ limit: Math.max(15, Math.min(300, data.limit + d)) })} /></View>)}</Row></Card>
      <Button label="Change limited apps" onPress={() => setTab('Apps')} />
    </>,
  };
  return (
    <View style={{ flex: 1 }}>
      {tab === 'Apps' ? <View style={{ flex: 1, padding: 20, gap: 12 }}><AppPicker value={data.apps} onChange={(apps) => update({ apps })} /><Button label="Done" onPress={() => setTab('Profile')} /></View>
        : <ScrollView key={tab} contentContainerStyle={{ padding: 20, gap: 14 }}>{screens[tab]}</ScrollView>}
      <Row style={{ justifyContent: 'space-around', paddingVertical: 10, backgroundColor: '#FFFFFFD9' }}>
        {['Home', 'Community', 'Progress', 'Profile'].map((n) => <Press key={n} onPress={() => setTab(n)}><T f={F.black} s={12} c={tab === n ? C.dark : '#7A8B9C'}>{n}</T></Press>)}
      </Row>
    </View>);
}
