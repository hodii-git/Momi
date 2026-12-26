import React, { useEffect, useRef } from 'react';
import { Animated, KeyboardAvoidingView, ScrollView, View } from 'react-native';
import Slider from '@react-native-community/slider';
import { AppPicker, Choice, CountUp, Input, Paywall, Permissions, allGranted } from './parts';
import { Bar, Button, C, Card, Char, F, Float, Press, Sub, T, Title } from './ui';
import { remindTrial } from './store';

const mins = (m) => `${Math.floor(m / 60)}h ${m % 60}m`;

function Range({ value, min, max, step, onChange, label }) {
  return <View><T s={40} f={F.display} c={C.dark} style={{ textAlign: 'center' }}>{label}</T>
    <Slider minimumValue={min} maximumValue={max} step={step} value={value} onSlidingComplete={onChange} minimumTrackTintColor={C.teal} thumbTintColor={C.dark} /></View>;
}

function Analysing({ next }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(v, { toValue: 1, duration: 2600, useNativeDriver: false }).start(({ finished }) => finished && next()); }, []);
  return <View style={{ gap: 20, alignItems: 'center' }}>
    <Float><Char type="refereeBear" size={180} /></Float>
    <Title>Working out your numbers</Title>
    <View style={{ width: '100%', height: 12, borderRadius: 9, backgroundColor: '#DDF3F4', overflow: 'hidden' }}>
      <Animated.View style={{ height: 12, backgroundColor: C.teal, width: v.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }} /></View>
  </View>;
}

export default function Onboarding({ data, update, perms, refresh }) {
  const { profile: p, habits: h, step } = data;
  const profile = (patch) => update({ profile: { ...p, ...patch } });
  const habits = (patch) => update({ habits: { ...h, ...patch } });
  const go = (n) => update({ step: n });
  const next = () => go(step + 1);
  const daysPerYear = Math.round(h.hours * 365 / 24);
  const saved = Math.max(0, Math.round((h.hours * 60 - data.limit) * 365 / 60));
  const age = Number(p.age);

  // [title, body, can continue, button label]
  const steps = [
    ['Make time yours again', <Float><View style={{ alignItems: 'center' }}><Char type="mamaMomi" size={260} opts={{ cloudHalo: true }} /></View></Float>, true, 'Get started'],
    ['What should we call you?', <Input placeholder="Your name" value={p.name} onChangeText={(name) => profile({ name })} />, p.name.trim().length > 1],
    ['How old are you?', <Input placeholder="Age" keyboardType="number-pad" maxLength={3} value={p.age} onChangeText={(a) => profile({ age: a.replace(/\D/g, '') })} />, age >= 13 && age < 120],
    ['How do you identify?', <Choice options={['Woman', 'Man', 'Non-binary', 'Prefer not to say']} value={p.gender} onChange={(gender) => profile({ gender })} />, !!p.gender],
    ['A bit about you', <View style={{ gap: 12 }}><Input placeholder="Country" value={p.country} onChangeText={(country) => profile({ country })} />
      <Choice options={['Student', 'Working', 'Self-employed', 'At home', 'Other']} value={p.occupation} onChange={(occupation) => profile({ occupation })} /></View>, !!p.country.trim() && !!p.occupation],
    ['How long are you on your phone each day?', <Range value={h.hours} min={1} max={12} step={1} onChange={(hours) => habits({ hours })} label={`${h.hours}h`} />, true],
    ['How often do you pick it up to scroll?', <Choice options={['A few times a day', 'Every hour', 'Every few minutes', 'Constantly']} value={h.checks} onChange={(checks) => habits({ checks })} />, !!h.checks],
    ['How hard is it to stop?', <Choice options={['Easy', 'A bit hard', 'Very hard', 'I can’t stop']} value={h.hardness} onChange={(hardness) => habits({ hardness })} />, !!h.hardness],
    ['When do you scroll most?', <Choice multi options={['Waking up', 'At work or school', 'Evenings', 'In bed']} value={h.times} onChange={(times) => habits({ times })} />, h.times.length > 0],
    ['What do you want back?', <Choice multi options={['Sleep', 'Focus', 'Time with people', 'Exercise', 'Calm']} value={h.goals} onChange={(goals) => habits({ goals })} />, h.goals.length > 0],
    ['', <Analysing next={next} />, false],
    [`${p.name}, at this pace`, <View style={{ gap: 14 }}>
      <Card><CountUp to={daysPerYear} suffix=" days" c="#DC2626" /><Sub>of the next year on your phone</Sub></Card>
      <Card><CountUp to={Math.round(h.hours / 24 * Math.max(1, 80 - age) * 10) / 10} suffix=" years" /><Sub>of your life up to age 80</Sub></Card></View>, true],
    ['Pick your daily goal', <View style={{ gap: 14 }}>
      <Range value={data.limit} min={15} max={300} step={15} onChange={(limit) => update({ limit })} label={mins(data.limit)} />
      <Card><CountUp to={saved} suffix=" hours" c="#16A34A" /><Sub>saved in a year if you stick to it</Sub>
        <T s={12} c={C.slate}>Now</T><Bar pct={100} colors={['#FF7A33', '#FFC83D']} />
        <T s={12} c={C.slate}>Goal</T><Bar pct={Math.min(100, data.limit / (h.hours * 60) * 100)} /></Card></View>, true],
    ['Allow MOMI to work', <Permissions perms={perms} refresh={refresh} />, allGranted(perms)],
    ['Which apps should we limit?', <AppPicker value={data.apps} onChange={(apps) => update({ apps })} />, data.apps.length > 0],
    ['Who keeps you honest?', <View style={{ gap: 12 }}><Input placeholder="Their email (optional)" keyboardType="email-address" autoCapitalize="none" value={data.referee.email} onChangeText={(email) => update({ referee: { ...data.referee, email } })} />
      <Choice options={['Friend', 'Parent', 'Partner', 'Other']} value={data.referee.relationship} onChange={(relationship) => update({ referee: { ...data.referee, relationship } })} />
      <Sub>Saved on your phone. Invites are not sent yet.</Sub></View>, true],
    ['', <Paywall onStart={() => { const now = Date.now(); update({ trialStart: now, lastSeen: now, onboarded: true }); remindTrial(now).catch(() => {}); }} />, false],
  ];
  const [title, body, ok, label = 'Continue'] = steps[Math.min(step, steps.length - 1)];
  const fade = useRef(new Animated.Value(0)).current;
  useEffect(() => { fade.setValue(0); Animated.spring(fade, { toValue: 1, useNativeDriver: true }).start(); }, [step]);
  const list = step === 14;
  const Body = list ? View : ScrollView;

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, padding: 20, gap: 14 }}>
      {step > 0 && <View style={{ gap: 8 }}><Bar pct={(step / (steps.length - 1)) * 100} height={7} />
        <Press onPress={() => go(step === 11 ? 9 : step - 1)}><T f={F.bold} c={C.teal}>‹ Back</T></Press></View>}
      <Animated.View style={{ flex: 1, opacity: fade, transform: [{ translateX: fade.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) }] }}>
        {!!title && <View style={{ marginBottom: 18 }}><Title>{title}</Title></View>}
        <Body style={{ flex: 1 }} {...(!list && { contentContainerStyle: { flexGrow: 1, justifyContent: 'center' }, keyboardShouldPersistTaps: 'handled' })}>{body}</Body>
      </Animated.View>
      {![10, steps.length - 1].includes(step) && <View style={{ opacity: ok ? 1 : 0.4 }}><Button label={label} onPress={() => ok && next()} /></View>}
    </KeyboardAvoidingView>);
}
