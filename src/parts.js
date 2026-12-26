import React, { useEffect, useRef, useState } from 'react';
import { AppState, FlatList, Image, TextInput, View } from 'react-native';
import * as Notifications from 'expo-notifications';
import Usage from '../modules/momi-usage';
import { Button, C, Card, F, Press, Row, T } from './ui';

export const Input = (p) => (
  <Card style={{ paddingVertical: 10 }}><TextInput placeholderTextColor="#94A3B8" {...p} style={{ fontFamily: F.bold, fontSize: 17, color: C.navy, padding: 4 }} /></Card>
);

export const Choice = ({ options, value, onChange, multi }) => (
  <View style={{ gap: 10 }}>{options.map((o) => {
    const on = multi ? value.includes(o) : value === o;
    return (
      <Card key={o} onPress={() => onChange(multi ? (on ? value.filter((x) => x !== o) : [...value, o]) : o)} style={on && { borderColor: C.teal, borderWidth: 2, backgroundColor: '#E8FBFB' }}>
        <T f={F.bold} c={on ? C.dark : C.navy}>{on ? '✓  ' : ''}{o}</T>
      </Card>);
  })}</View>
);

const PERMS = [
  ['usage', 'Usage access', 'Lets MOMI read how long you spend in each app.'],
  ['overlay', 'Display over other apps', 'Shows the stop screen when your limit is reached.'],
  ['battery', 'Run in the background', 'Stops your phone from switching the limit off.'],
  ['notify', 'Notifications', 'Trial reminders and the limit watcher.'],
];
async function readPerms() {
  const n = await Notifications.getPermissionsAsync();
  return { ...Usage.permissions(), notify: n.granted };
}
export const allGranted = (p) => !!p && PERMS.every(([k]) => p[k]);

export function usePermissions() {
  const [p, setP] = useState(null);
  const refresh = () => readPerms().then(setP);
  useEffect(() => {
    refresh();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && refresh());
    return () => sub.remove();
  }, []);
  return [p, refresh];
}

export function Permissions({ perms, refresh }) {
  const ask = async (k) => {
    if (k !== 'notify') return Usage.request(k);
    await Notifications.setNotificationChannelAsync('default', { name: 'Reminders', importance: Notifications.AndroidImportance.DEFAULT });
    await Notifications.requestPermissionsAsync();
    refresh();
  };
  return <View style={{ gap: 10 }}>{PERMS.map(([k, title, why]) => (
    <Card key={k} onPress={perms?.[k] ? undefined : () => ask(k)}>
      <Row><View style={{ flex: 1 }}><T f={F.black}>{title}</T><T s={12.5} c={C.slate}>{why}</T></View><T f={F.black} c={perms?.[k] ? '#16A34A' : C.teal}>{perms?.[k] ? '✓' : 'Allow'}</T></Row>
    </Card>))}</View>;
}

export function AppPicker({ value, onChange }) {
  const [apps, setApps] = useState(null);
  const [q, setQ] = useState('');
  useEffect(() => { Usage.apps().then(setApps).catch(() => setApps([])); }, []);
  if (!apps) return <T c={C.slate}>Reading the apps on your phone…</T>;
  const chosen = new Set(value.map((a) => a.pkg));
  return (
    <View style={{ flex: 1, gap: 10 }}>
      <Input placeholder="Search your apps" value={q} onChangeText={setQ} />
      <FlatList data={apps.filter((a) => a.label.toLowerCase().includes(q.toLowerCase()))} keyExtractor={(a) => a.pkg} extraData={value}
        renderItem={({ item }) => (
          <Press onPress={() => onChange(chosen.has(item.pkg) ? value.filter((a) => a.pkg !== item.pkg) : [...value, { pkg: item.pkg, label: item.label }])}>
            <Row style={{ padding: 8, borderRadius: 16, backgroundColor: chosen.has(item.pkg) ? '#DDF6F6' : 'transparent' }}>
              <Image source={{ uri: item.icon }} style={{ width: 40, height: 40 }} /><T f={F.bold} style={{ flex: 1 }}>{item.label}</T><T f={F.black} c={C.teal}>{chosen.has(item.pkg) ? '✓' : '+'}</T>
            </Row>
          </Press>)} />
    </View>);
}

export function CountUp({ to, suffix = '', s = 44, c = C.navy }) {
  const [n, setN] = useState(0);
  const frame = useRef();
  useEffect(() => {
    const start = Date.now();
    const step = () => {
      const t = Math.min(1, (Date.now() - start) / 1400);
      setN(Math.round(to * (1 - (1 - t) ** 3)));
      if (t < 1) frame.current = requestAnimationFrame(step);
    };
    step();
    return () => cancelAnimationFrame(frame.current);
  }, [to]);
  return <T s={s} f={F.display} c={c} style={{ textAlign: 'center' }}>{n.toLocaleString()}{suffix}</T>;
}

const PLANS = [['Yearly', '$29.99 a year'], ['Monthly', '$4.99 a month']];
export function Paywall({ locked, onStart }) {
  const [plan, setPlan] = useState('Yearly');
  const [note, setNote] = useState('');
  return (
    <View style={{ gap: 12 }}>
      <T s={28} f={F.display} style={{ textAlign: 'center' }}>{locked ? 'Your free week has ended' : 'MOMI Premium'}</T>
      {['Limits that actually stop you', 'Your real screen time, day by day', 'Progress and time saved'].map((x) => <T key={x} f={F.bold}>✓  {x}</T>)}
      {PLANS.map(([name, price]) => (
        <Card key={name} onPress={() => setPlan(name)} style={plan === name && { borderColor: C.teal, borderWidth: 2 }}>
          <Row style={{ justifyContent: 'space-between' }}><T f={F.black}>{name}</T><T c={C.slate}>{price}</T></Row>
        </Card>))}
      {!locked && <Button label="Start 7 days free" onPress={onStart} />}
      {!locked && <T s={12} c={C.slate} style={{ textAlign: 'center' }}>We remind you the day before it ends. Nothing is charged automatically.</T>}
      {locked && <Button label={`Subscribe ${plan.toLowerCase()}`} onPress={() => setNote('Payments are not switched on yet.')} />}
      {!!note && <T f={F.bold} c="#DC2626" style={{ textAlign: 'center' }}>{note}</T>}
    </View>);
}
