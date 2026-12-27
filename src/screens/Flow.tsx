import React, { useEffect, useState } from 'react';
import { View, ScrollView, FlatList, Image, KeyboardAvoidingView, StyleSheet } from 'react-native';
import { Text, TextInput } from '../components/Text';
import Usage from '../../modules/momi-usage';
import { useMomi, fmtMins } from '../context/MomiContext';
import { BackButton, TealButton, SplashDrops, CloudFooter, AmbientBlobs, COLORS } from '../components/Common';
import { CharacterAvatar, CharacterType } from '../components/CharacterAvatar';
import { Press, Rise, AnimatedBars, CountUp, AutoNext } from '../components/Motion';
import { PERMS, Picked, allGranted, usePermissions } from '../usage';
import { styles } from './Screens';

type Question = {
  key: string; title: string; sub: string; options?: string[]; multi?: boolean; numeric?: boolean; placeholder?: string;
  char: CharacterType; say: (value: any, name: string) => string;
};

export const QUESTIONS: Question[] = [
  { key: 'name', title: 'What should we call you?', sub: 'So your crew knows who to cheer for.', placeholder: 'Your name', char: 'mamaMomi',
    say: (v) => `Hey ${v}! I'm Momi. So happy you're here.` },
  { key: 'age', title: 'How old are you?', sub: 'We use it to work out your numbers.', placeholder: 'Age', numeric: true, char: 'panda',
    say: (v, n) => `${v} looks good on you, ${n}. Lots of life left to win back!` },
  { key: 'gender', title: 'How do you identify?', sub: 'Pick one.', options: ['Woman', 'Man', 'Non-binary', 'Prefer not to say'], char: 'peacock',
    say: (_, n) => `Got it, ${n}. You're doing great already.` },
  { key: 'country', title: 'Where do you live?', sub: 'Your country.', placeholder: 'Country', char: 'polarBear',
    say: (v, n) => `${v}! I bet there's plenty to do there with your phone down, ${n}.` },
  { key: 'occupation', title: 'What do you do?', sub: 'Pick what fits best.', options: ['Student', 'Working', 'Self-employed', 'At home', 'Other'], char: 'octopus',
    say: (_, n) => `Busy life, ${n}. Your time is worth guarding.` },
  { key: 'hours', title: 'Daily phone time?', sub: 'Your best guess, in hours.', options: ['1', '2', '3', '4', '5', '6', '8', '10', '12'], char: 'refereeBear',
    say: (v, n) => `${v} ${v === '1' ? 'hour' : 'hours'} a day. Thanks for being honest, ${n}.` },
  { key: 'checks', title: 'How often do you pick it up to scroll?', sub: 'No judging here.', options: ['A few times a day', 'Every hour', 'Every few minutes', 'Constantly'], char: 'monkey',
    say: (v, n) => (v === 'Constantly' ? `Those apps are built to pull you back, ${n}. It's not just you.` : `Noted, ${n}. We'll make each pick-up count.`) },
  { key: 'hardness', title: 'How hard is it to stop?', sub: 'Be real with me.', options: ['Easy', 'A bit hard', 'Very hard', "I can't stop"], char: 'sloth',
    say: (v, n) => (v === 'Easy' ? `Nice, ${n}. A little structure will go a long way.` : `That's okay, ${n}. When time's up, I'll step in with you.`) },
  { key: 'times', title: 'When do you scroll most?', sub: 'Pick all that apply.', options: ['Waking up', 'At work or school', 'Evenings', 'In bed'], multi: true, char: 'fox',
    say: (_, n) => `I see you, ${n}. Those are the moments we'll protect.` },
  { key: 'goals', title: 'What do you want back?', sub: 'Pick all that apply.', options: ['Sleep', 'Focus', 'Time with people', 'Exercise', 'Calm'], multi: true, char: 'mamaMomi',
    say: (v, n) => `${v.join(', ')}. Let's go get it, ${n}!` },
];

export const ScreenQuestions: React.FC = () => {
  const { state, set, goTo, cheer } = useMomi();
  const i = state.question;
  const q = QUESTIONS[i];
  const value: any = state.answers[q.key] ?? (q.multi ? [] : '');
  const answer = (v: any) => set({ answers: { ...state.answers, [q.key]: v } });
  const age = Number(value);
  const ok = q.key === 'age' ? age >= 13 && age < 120 : q.multi ? value.length > 0 : String(value).trim().length > 1 || (!!q.options && !!value);
  const next = (v: any = value) => cheer(q.say(typeof v === 'string' ? v.trim() : v, (state.answers.name || '').trim()), q.char, () => {
    if (i < QUESTIONS.length - 1) set({ question: i + 1 });
    else goTo(12);
  });

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.screen}>
      <AmbientBlobs />
      <View style={styles.topRow}>
        {i === 0 ? <BackButton fallback={1} /> : <Press onPress={() => set({ question: i - 1 })} style={local.back}><Text style={styles.skip}>‹ Back</Text></Press>}
        <SplashDrops />
      </View>
      <View style={local.track}><View style={[local.fill, { width: `${((i + 1) / QUESTIONS.length) * 100}%` }]} /></View>
      <ScrollView contentContainerStyle={{ paddingBottom: 12 }} keyboardShouldPersistTaps="handled">
        <Rise key={q.key}>
          <Text style={styles.titleMd}>{q.title}</Text>
          <Text style={styles.subtitle}>{q.sub}</Text>
          <View style={{ alignItems: 'center', marginTop: 10 }}><CharacterAvatar type={q.char} size={130} showPhone={false} /></View>
          <View style={styles.px24}>
            {!q.options ? (
              <TextInput value={value} onChangeText={(t) => answer(q.numeric ? t.replace(/\D/g, '') : t)} placeholder={q.placeholder} placeholderTextColor="#94A3B8"
                keyboardType={q.numeric ? 'number-pad' : 'default'} maxLength={q.numeric ? 3 : 30} style={styles.input} />
            ) : (
              <View style={[styles.relGrid, { marginTop: 18 }]}>
                {q.options.map((o) => {
                  const on = q.multi ? value.includes(o) : value === o;
                  return (
                    <Press key={o} onPress={() => { if (q.multi) return answer(on ? value.filter((x: string) => x !== o) : [...value, o]); answer(o); setTimeout(() => next(o), 350); }} style={[styles.relChip, on && styles.relChipActive]}>
                      <Text style={[styles.relText, on && { color: COLORS.tealDark }]}>{q.key === 'hours' ? `${o}h` : o}</Text>
                    </Press>
                  );
                })}
              </View>
            )}
          </View>
        </Rise>
      </ScrollView>
      {!ok && !!value && (q.key === 'age' || q.key === 'name') && <Text style={styles.subtitle}>{q.key === 'age' ? 'MOMI is for ages 13 and up.' : 'Use at least two letters.'}</Text>}
      <View style={[styles.px24, { paddingBottom: 16, opacity: ok ? 1 : 0.4 }]}><TealButton label="Continue →" onPress={() => ok && next()} /></View>
    </KeyboardAvoidingView>
  );
};

/** Where the time goes if nothing changes. */
export const ScreenProjection: React.FC = () => {
  const { state, goTo, wentBack } = useMomi();
  const [working, setWorking] = useState(!wentBack.current);
  const hours = Number(state.answers.hours || 4);
  const age = Number(state.answers.age || 25);
  const perYear = Math.round((hours * 365) / 24);
  const spans = [1, 5, 10, 20];
  if (working) {
    return (
      <View style={[styles.screen, { justifyContent: 'center', padding: 32, gap: 20 }]}>
        <AmbientBlobs />
        <Rise style={{ alignItems: 'center' }}><CharacterAvatar type="refereeBear" size={220} mood="scroll" /></Rise>
        <Text style={styles.titleMd}>{`Working out your numbers, ${state.answers.name}`}</Text>
        <AutoNext after={2600} onDone={() => setWorking(false)} />
      </View>
    );
  }
  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollPad}>
      <AmbientBlobs />
      <BackButton fallback={11} />
      <Text style={styles.titleMd}>{`${state.answers.name}, at this pace`}</Text>
      <Text style={styles.subtitle}>Days spent scrolling and on your phone</Text>
      <Rise style={styles.chartCard}>
        <AnimatedBars bars={spans.map((y, i) => ({ d: `${y}y`, h: (y / 20) * 100, color: i === 3 ? COLORS.orangeShades : COLORS.teal, value: `${perYear * y}d` }))} />
      </Rise>
      <Rise delay={300} style={styles.redBanner}>
        <CountUp to={perYear} suffix=" days" style={local.big} />
        <Text style={styles.redSub}>of the next year on your phone</Text>
      </Rise>
      <Rise delay={500} style={styles.glassCard}>
        <CountUp to={Math.round((hours / 24) * Math.max(1, 80 - age))} suffix=" years" style={local.big} />
        <Text style={[styles.cardDesc, { textAlign: 'center' }]}>of your life from now to age 80</Text>
      </Rise>
      <AutoNext after={7000} paused={wentBack.current} onDone={() => goTo(2)} />
      <TealButton label="Change that →" onPress={() => goTo(2)} />
    </ScrollView>
  );
};

/** What the chosen limit wins back. */
export const ScreenPlan: React.FC = () => {
  const { state, goTo, wentBack } = useMomi();
  const now = Number(state.answers.hours || 4) * 60;
  const goal = state.dailyLimitMinutes;
  const saved = Math.max(0, Math.round(((now - goal) * 365) / 60));
  const top = Math.max(now, goal);
  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollPad}>
      <AmbientBlobs />
      <BackButton fallback={3} />
      <Text style={styles.titleMd}>{`Your year, ${state.answers.name}`}</Text>
      <Text style={styles.subtitle}>Daily time now against your goal</Text>
      <Rise style={styles.chartCard}>
        <AnimatedBars bars={[{ d: 'Now', h: (now / top) * 100, color: COLORS.orangeShades, value: fmtMins(now) }, { d: 'Goal', h: (goal / top) * 100, color: COLORS.teal, value: fmtMins(goal) }]} />
      </Rise>
      <Rise delay={300} style={styles.greenBanner}>
        <CountUp to={saved} suffix=" hours" style={local.big} />
        <Text style={styles.greenBannerTitle}>back in a year if you stick to it</Text>
      </Rise>
      <AutoNext after={6000} paused={wentBack.current} onDone={() => goTo(state.selectedMode === 'own' ? 14 : 4)} />
      <TealButton label="Continue →" onPress={() => goTo(state.selectedMode === 'own' ? 14 : 4)} />
    </ScrollView>
  );
};

export const ScreenPermissions: React.FC = () => {
  const { state, goTo, cheer } = useMomi();
  const { perms, ask } = usePermissions();
  const ok = allGranted(perms);
  const done = () => (state.onboarded ? goTo(5, false) : cheer(`All set, ${state.answers.name || 'friend'}. I can watch your back now.`, 'refereeBear', () => goTo(13, false)));
  useEffect(() => {
    if (!ok) return;
    const t = setTimeout(done, 700);
    return () => clearTimeout(t);
  }, [ok]);
  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollPad}>
      <AmbientBlobs />
      <Text style={[styles.titleMd, { marginTop: 20 }]}>Allow MOMI to work</Text>
      <Text style={styles.subtitle}>Your phone asks you to switch these on.</Text>
      {PERMS.map(([k, title, why], i) => (
        <Rise key={k} delay={i * 90}>
          <Press onPress={() => !perms?.[k] && ask(k)} style={[styles.modeCard, perms?.[k] && styles.modeCardActive]}>
            <View style={{ flex: 1 }}><Text style={styles.cardTitle}>{title}</Text><Text style={styles.cardDesc}>{why}</Text></View>
            <Text style={styles.skip}>{perms?.[k] ? '✓' : 'Allow'}</Text>
          </Press>
        </Rise>
      ))}
      <View style={{ opacity: ok ? 1 : 0.4 }}>
        <TealButton label="Continue →" onPress={() => ok && done()} />
      </View>
    </ScrollView>
  );
};

export const ScreenPaywall: React.FC = () => {
  const { state, startTrial, locked, showToast } = useMomi();
  const [plan, setPlan] = useState('Yearly');
  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollPad}>
      <AmbientBlobs />
      <View style={{ alignItems: 'center', marginTop: 16 }}><CharacterAvatar type="mamaMomi" size={180} mood={locked ? 'sad' : 'happy'} /></View>
      <Text style={styles.titleMd}>{locked ? 'Your free week has ended' : 'MOMI Premium'}</Text>
      <Text style={styles.subtitle}>{'Limits that stop you, real screen time\nand your time saved.'}</Text>
      {[['Yearly', '$29.99 a year'], ['Monthly', '$4.99 a month']].map(([name, price], i) => (
        <Rise key={name} delay={200 + i * 150}><Press onPress={() => setPlan(name)} style={[styles.modeCard, plan === name && styles.modeCardActive]}>
          <Text style={[styles.cardTitle, { flex: 1 }]}>{name}</Text><Text style={styles.cardDesc}>{price}</Text>
        </Press></Rise>
      ))}
      <TealButton label={locked ? `Subscribe ${plan.toLowerCase()}` : 'Start 7 days free'} onPress={() => (locked ? showToast('Payments are not switched on yet.') : startTrial())} />
      {!state.trialStart && <Text style={styles.subtitle}>We remind you the day before it ends. Nothing is charged automatically.</Text>}
    </ScrollView>
  );
};

export const AppPicker: React.FC<{ onDone: () => void }> = ({ onDone }) => {
  const { state, set } = useMomi();
  const [apps, setApps] = useState<Picked[] | null>(null);
  const [q, setQ] = useState('');
  useEffect(() => { Usage.apps().then(setApps).catch(() => setApps([])); }, []);
  const chosen = new Set(state.apps.map((a) => a.pkg));
  return (
    <View style={[styles.screen, { padding: 20, gap: 12 }]}>
      <Text style={styles.titleMd}>Add more apps</Text>
      <TextInput placeholder="Search your apps" placeholderTextColor="#94A3B8" value={q} onChangeText={setQ} style={[styles.input, { marginTop: 0 }]} />
      {!apps ? <Text style={styles.subtitle}>Reading the apps on your phone…</Text> : (
        <FlatList style={{ flex: 1 }} data={apps.filter((a) => a.label.toLowerCase().includes(q.toLowerCase()))} keyExtractor={(a) => a.pkg} extraData={state.apps}
          renderItem={({ item }) => (
            <Press onPress={() => set({ apps: chosen.has(item.pkg) ? state.apps.filter((a) => a.pkg !== item.pkg) : [...state.apps, item] })} style={[styles.modeCard, { marginBottom: 8 }, chosen.has(item.pkg) && styles.modeCardActive]}>
              <Image source={{ uri: item.icon }} style={{ width: 40, height: 40 }} />
              <Text style={[styles.cardTitle, { flex: 1 }]}>{item.label}</Text>
              <Text style={styles.skip}>{chosen.has(item.pkg) ? '✓' : '+'}</Text>
            </Press>
          )} />
      )}
      <TealButton label="Done" onPress={onDone} />
    </View>
  );
};

const local = StyleSheet.create({
  back: { height: 36, justifyContent: 'center' },
  track: { height: 10, marginHorizontal: 24, marginTop: 6, borderRadius: 999, backgroundColor: '#DFF3F4', overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 999, backgroundColor: COLORS.teal },
  big: { fontSize: 36, fontWeight: '900', color: COLORS.navy, textAlign: 'center' },
});
