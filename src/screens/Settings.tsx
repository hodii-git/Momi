import React, { useState } from 'react';
import { View, ScrollView, Alert, Share, Switch, StyleSheet } from 'react-native';
import * as Notifications from 'expo-notifications';
import { Text, TextInput } from '../components/Text';
import { useMomi, CREW_GRID, fmtMins } from '../context/MomiContext';
import { BackButton, TealButton, OutlineButton, AmbientBlobs, COLORS } from '../components/Common';
import { CharacterAvatar, CharacterType } from '../components/CharacterAvatar';
import { Press, Rise } from '../components/Motion';
import { PERMS, usePermissions, email, knownId } from '../usage';
import { DAY, trialEnd } from '../store';
import { AppPicker, QUESTIONS } from './Flow';
import { styles, useStreak } from './Screens';
import { LimitEditor } from '../components/Limits';
import { RelationshipType } from '../types';

const AVATARS = [{ id: 'mamaMomi', name: 'Mama Momi' }, ...CREW_GRID];
const clock = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const daysLeft = (start: number) => Math.max(0, Math.ceil((trialEnd(start) - Date.now()) / DAY));

const Row: React.FC<{ icon: string; title: string; value?: string; onPress: () => void; danger?: boolean }> = ({ icon, title, value, onPress, danger }) => (
  <Press onPress={onPress} style={local.row}>
    <View style={local.icon}><Text style={{ fontSize: 16 }}>{icon}</Text></View>
    <View style={{ flex: 1 }}>
      <Text style={[styles.usageName, danger && { color: COLORS.redFg }]}>{title}</Text>
      {!!value && <Text style={styles.cardDesc}>{value}</Text>}
    </View>
    <Text style={styles.cardDesc}>›</Text>
  </Press>
);

const Group: React.FC<{ title: string; delay: number; children: React.ReactNode }> = ({ title, delay, children }) => (
  <Rise delay={delay} style={local.card}><Text style={styles.cardTitle}>{title}</Text>{children}</Rise>
);

export const ProfileHub: React.FC<{ streak: number }> = ({ streak }) => {
  const { state, set, goTo, reset } = useMomi();
  const open = (page: string) => { set({ page }); goTo(16); };
  const paused = state.pausedUntil > Date.now();
  const me = AVATARS.find((a) => a.id === state.featuredCrewId) || AVATARS[0];
  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollPad}>
      <AmbientBlobs />
      <BackButton fallback={5} />
      <Text style={styles.titleMd}>Your profile</Text>
      <Rise style={styles.spotlight}>
        <CharacterAvatar profile type={me.id as CharacterType} size={120} showPhone={false} />
        <Text style={styles.cardTitle}>{state.answers.name || 'Your name'}</Text>
        <Text style={styles.badgePill}>{state.trialStart ? `Free trial: ${daysLeft(state.trialStart)} days left` : 'Not started yet'}</Text>
        <OutlineButton label="Edit profile" onPress={() => open('edit')} style={{ marginTop: 10, alignSelf: 'stretch' }} />
      </Rise>
      <View style={local.card}>
        <Text style={styles.cardTitle}>🔥 {streak} Day Streak</Text>
        <View style={styles.streakTrack}><View style={[styles.streakFill, { width: `${(Math.min(7, streak) / 7) * 100}%` }]} /></View>
      </View>
      <Group title="Screen time" delay={80}>
        <Row icon="⏱️" title="Time limits" value={`${fmtMins(state.dailyLimitMinutes)} total`} onPress={() => open('limit')} />
        <Row icon="📱" title="Limited apps" value={`${state.apps.length} chosen`} onPress={() => open('apps')} />
        <Row icon="⏸️" title="Pause blocking" value={paused ? `Paused until ${new Date(state.pausedUntil).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : 'Off'} onPress={() => open('pause')} />
        <Row icon="🌙" title="Bedtime" value={state.bedtime.on ? `${clock(state.bedtime.start)} to ${clock(state.bedtime.end)}` : 'Off'} onPress={() => open('bedtime')} />
        <Row icon="🏖️" title="Days off" value={state.offDays.length ? state.offDays.map((d) => DAYS[d]).join(', ') : 'None'} onPress={() => open('days')} />
      </Group>
      <Group title="Account" delay={160}>
        <Row icon="💎" title="Subscription" value={`${state.plan} plan selected`} onPress={() => open('plan')} />
        <Row icon="🤝" title="Referee" value={state.refereeEmail || 'No one yet'} onPress={() => open('referee')} />
        <Row icon="🎯" title="My habits and goals" value="Your answers from sign up" onPress={() => open('habits')} />
      </Group>
      <Group title="App" delay={240}>
        <Row icon="🔔" title="Daily reminder" value={state.reminder.on ? clock(state.reminder.time) : 'Off'} onPress={() => open('reminder')} />
        <Row icon="🔐" title="Permissions" value="What MOMI is allowed to do" onPress={() => open('permissions')} />
        <Row icon="🛡️" title="Privacy and my data" value="Export or erase" onPress={() => open('privacy')} />
        <Row icon="❓" title="How MOMI works" onPress={() => open('help')} />
        <Row icon="👋" title="Log out" value="Back to the welcome screen" onPress={() => goTo(1)} />
        <Row icon="🗑️" title="Erase everything" danger onPress={() => Alert.alert('Erase everything?', 'Your profile, settings and history on this phone are removed.', [{ text: 'Cancel' }, { text: 'Erase', style: 'destructive', onPress: reset }])} />
      </Group>
    </ScrollView>
  );
};

const Stepper: React.FC<{ label: string; value: string; onStep: (d: number) => void }> = ({ label, value, onStep }) => (
  <View style={local.card}>
    <Text style={styles.limitCaption}>{label}</Text>
    <View style={styles.stepperRow}>
      <Press onPress={() => onStep(-1)} style={styles.stepBtn}><Text style={styles.stepText}>−</Text></Press>
      <Text style={styles.limitValue}>{value}</Text>
      <Press onPress={() => onStep(1)} style={styles.stepBtn}><Text style={styles.stepText}>+</Text></Press>
    </View>
  </View>
);

const Chips: React.FC<{ options: string[]; on: (o: string) => boolean; pick: (o: string) => void }> = ({ options, on, pick }) => (
  <View style={styles.relGrid}>
    {options.map((o) => (
      <Press key={o} onPress={() => pick(o)} style={[styles.relChip, on(o) && styles.relChipActive]}>
        <Text style={[styles.relText, on(o) && { color: COLORS.tealDark }]}>{o}</Text>
      </Press>
    ))}
  </View>
);

const Toggle: React.FC<{ label: string; value: boolean; onChange: (v: boolean) => void }> = ({ label, value, onChange }) => (
  <View style={[local.card, local.toggle]}><Text style={styles.cardTitle}>{label}</Text><Switch value={value} onValueChange={onChange} trackColor={{ true: COLORS.teal }} thumbColor="#FFFFFF" /></View>
);

export const Settings: React.FC = () => {
  const { state, set, goBack, showToast } = useMomi();
  const { perms, ask } = usePermissions();
  const streak = useStreak();
  const answers = state.answers;
  const answer = (k: string, v: any) => set({ answers: { ...answers, [k]: v } });
  const wrap = (t: number) => (t + 1440) % 1440;

  const remind = async (on: boolean, time: number) => {
    await Notifications.cancelScheduledNotificationAsync('daily');
    set({ reminder: { on, time } });
    if (!on) return;
    await Notifications.scheduleNotificationAsync({
      identifier: 'daily',
      content: { title: 'MOMI', body: 'How did your screen time go today?' },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: Math.floor(time / 60), minute: time % 60 },
    });
  };

  if (state.page === 'apps') return <AppPicker onDone={() => goBack(6)} />;

  const question = (key: string) => {
    const q = QUESTIONS.find((x) => x.key === key)!;
    const value = answers[key] ?? (q.multi ? [] : '');
    return (
      <View key={key} style={local.card}>
        <Text style={styles.cardTitle}>{q.title}</Text>
        {q.options ? (
          <Chips options={q.options} on={(o) => (q.multi ? value.includes(o) : value === o)}
            pick={(o) => answer(key, q.multi ? (value.includes(o) ? value.filter((x: string) => x !== o) : [...value, o]) : o)} />
        ) : (
          <TextInput value={value} onChangeText={(t) => answer(key, q.numeric ? t.replace(/\D/g, '') : t)} keyboardType={q.numeric ? 'number-pad' : 'default'}
            placeholder={q.placeholder} placeholderTextColor="#94A3B8" style={[styles.input, { marginTop: 0 }]} />
        )}
      </View>
    );
  };

  const pages: Record<string, [string, React.ReactNode]> = {
    edit: ['Edit profile', <>
      <View style={styles.spotlight}><CharacterAvatar profile type={state.featuredCrewId as CharacterType} size={120} showPhone={false} /><Text style={styles.cardTitle}>Choose your profile picture</Text></View>
      <View style={styles.crewGrid}>
        {AVATARS.filter((c) => c.id !== 'locked').concat(AVATARS.filter((c) => c.id === 'locked')).map((c) => (
          <Press key={c.id} onPress={() => (c.id === 'locked' && streak < 6 ? showToast('Stay under your limit 6 days running to unlock! 🔒') : set({ featuredCrewId: c.id }))}
            style={[styles.crewCell, state.featuredCrewId === c.id && styles.modeCardActive]}>
            <CharacterAvatar profile type={c.id as CharacterType} size={74} showPhone={false} interactive={false} />
          </Press>
        ))}
      </View>
      {['name', 'age', 'gender', 'country', 'occupation'].map(question)}
    </>],
    habits: ['My habits', <>{['hours', 'checks', 'hardness', 'times', 'goals'].map(question)}</>],
    limit: ['Time limits', <LimitEditor saveLabel="Save limits" onSaved={() => goBack(6)} />],
    pause: ['Pause blocking', <>
      <Text style={styles.subtitle}>{state.pausedUntil > Date.now() ? `Paused until ${new Date(state.pausedUntil).toLocaleString()}` : 'The stop screen is active.'}</Text>
      {([['15 minutes', 15], ['30 minutes', 30], ['1 hour', 60], ['Rest of today', 0]] as const).map(([label, mins]) => (
        <OutlineButton key={label} label={label} onPress={() => { set({ pausedUntil: mins ? Date.now() + mins * 60000 : new Date().setHours(24, 0, 0, 0) }); showToast('Blocking paused'); }} />
      ))}
      <TealButton label="Resume now" onPress={() => { set({ pausedUntil: 0 }); showToast('Blocking is back on'); }} />
    </>],
    bedtime: ['Bedtime', <>
      <Toggle label="Block limited apps at night" value={state.bedtime.on} onChange={(on) => set({ bedtime: { ...state.bedtime, on } })} />
      <Stepper label="Starts" value={clock(state.bedtime.start)} onStep={(d) => set({ bedtime: { ...state.bedtime, start: wrap(state.bedtime.start + d * 30) } })} />
      <Stepper label="Ends" value={clock(state.bedtime.end)} onStep={(d) => set({ bedtime: { ...state.bedtime, end: wrap(state.bedtime.end + d * 30) } })} />
    </>],
    days: ['Days off', <>
      <Text style={styles.subtitle}>No daily limit on these days. Bedtime still applies.</Text>
      <Chips options={DAYS} on={(d) => state.offDays.includes(DAYS.indexOf(d))}
        pick={(d) => { const i = DAYS.indexOf(d); set({ offDays: state.offDays.includes(i) ? state.offDays.filter((x) => x !== i) : [...state.offDays, i] }); }} />
    </>],
    reminder: ['Daily reminder', <>
      <Toggle label="Remind me every day" value={state.reminder.on} onChange={(on) => remind(on, state.reminder.time)} />
      <Stepper label="Time" value={clock(state.reminder.time)} onStep={(d) => remind(state.reminder.on, wrap(state.reminder.time + d * 30))} />
    </>],
    plan: ['Subscription', <>
      <View style={styles.greenBanner}><Text style={styles.greenBannerTitle}>{state.trialStart ? `Free trial: ${daysLeft(state.trialStart)} days left` : 'Free trial not started'}</Text></View>
      {([['Yearly', '$29.99 a year'], ['Monthly', '$4.99 a month']] as const).map(([name, price]) => (
        <Press key={name} onPress={() => set({ plan: name })} style={[styles.modeCard, state.plan === name && styles.modeCardActive]}>
          <Text style={[styles.cardTitle, { flex: 1 }]}>{name}</Text><Text style={styles.cardDesc}>{price}</Text>
        </Press>
      ))}
      <Text style={styles.subtitle}>Payments are not switched on yet, so nothing is charged.</Text>
    </>],
    referee: ['Referee', <>
      <TextInput value={state.refereeEmail} onChangeText={(refereeEmail) => set({ refereeEmail })} placeholder="Their email address" placeholderTextColor="#94A3B8"
        keyboardType="email-address" autoCapitalize="none" style={styles.input} />
      <Chips options={['Friend', 'Parent', 'Partner', 'Other']} on={(o) => state.relationship === o} pick={(o) => set({ relationship: o as RelationshipType })} />
      <TealButton label="Send invitation →" onPress={() => (/^\S+@\S+\.\S+$/.test(state.refereeEmail.trim()) ? (set({ selectedMode: 'referee' }), email(state.refereeEmail.trim(), 'Be my MOMI referee', `Will you keep me honest? My limit is ${fmtMins(state.dailyLimitMinutes)} a day.`).catch(() => showToast('No email app found'))) : showToast('Enter a valid email first'))} />
      <OutlineButton label="Remove referee" onPress={() => { set({ refereeEmail: '', selectedMode: 'own' }); showToast('Referee removed. You are on your own now.'); }} />
    </>],
    permissions: ['Permissions', <>
      {PERMS.map(([k, title, why]) => (
        <Press key={k} onPress={() => ask(k)} style={[styles.modeCard, perms?.[k] && styles.modeCardActive]}>
          <View style={{ flex: 1 }}><Text style={styles.cardTitle}>{title}</Text><Text style={styles.cardDesc}>{why}</Text></View>
          <Text style={styles.skip}>{perms?.[k] ? '✓' : 'Allow'}</Text>
        </Press>
      ))}
    </>],
    privacy: ['Privacy and data', <>
      <View style={local.card}><Text style={styles.cardDesc}>Everything stays on this phone. Nothing is uploaded.</Text></View>
      <TealButton label="Export my data" onPress={() => Share.share({ message: JSON.stringify({ answers, apps: state.apps.map((a) => a.label), dailyLimitMinutes: state.dailyLimitMinutes, refereeEmail: state.refereeEmail }, null, 2) })} />
    </>],
    help: ['How MOMI works', <>
      {[['Limits', 'Time in your limited apps is added up. At your limit, a stop screen covers them.'], ['Streaks', 'Each finished day under your limit adds one.'], ['Referee', 'Reports open in your email app, and you press send.']].map(([t, d]) => (
        <View key={t} style={local.card}><Text style={styles.cardTitle}>{t}</Text><Text style={styles.cardDesc}>{d}</Text></View>
      ))}
    </>],
  };
  const [title, body] = pages[state.page] || pages.edit;
  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollPad} keyboardShouldPersistTaps="handled">
      <AmbientBlobs />
      <BackButton fallback={6} />
      <Text style={styles.titleMd}>{title}</Text>
      {body}
    </ScrollView>
  );
};

const local = StyleSheet.create({
  card: { backgroundColor: 'rgba(255,255,255,0.88)', borderRadius: 22, borderWidth: 1.5, borderColor: '#E8F3F5', padding: 16, gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
  icon: { width: 36, height: 36, borderRadius: 12, backgroundColor: '#E6F7F7', alignItems: 'center', justifyContent: 'center' },
  toggle: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
