import React, { useEffect, useRef, useState } from 'react';
import Svg, { Defs, LinearGradient as SvgGradient, Stop, Text as SvgText } from 'react-native-svg';
import { Animated, Easing, View, FlatList, Image, StyleSheet } from 'react-native';
import { Text, TextInput } from '../components/Text';
import Usage from '../../modules/momi-usage';
import { useMomi, fmtMins } from '../context/MomiContext';
import { BackButton, TealButton, SplashDrops } from '../components/Common';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Momi, Mood } from '../components/Momi';
import { Check, HeroClouds, HeroMist } from '../components/Decor';
import { Loader } from '../components/Loader';
import { Wave } from '../components/Wave';
import { ScreenId } from '../types';
import { CharacterType } from '../components/CharacterAvatar';
import { Page } from '../components/Page';
import { Press, Rise, AnimatedBars, CountUp, AutoNext, Timer } from '../components/Motion';
import { PERMS, Picked, allGranted, usePermissions } from '../usage';
import { styles } from './Screens';
import { reply, shock } from '../messages';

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

const INK = '#0C1A4B';
const SOFT = '#35436C';

const OPTION_ICONS: Record<string, React.ComponentProps<typeof Ionicons>['name']> = {
  Woman: 'female', Man: 'male', 'Non-binary': 'male-female', 'Prefer not to say': 'eye-off',
  Student: 'school', Working: 'briefcase', 'Self-employed': 'rocket', 'At home': 'home', Other: 'ellipsis-horizontal',
  'A few times a day': 'sunny', 'Every hour': 'time', 'Every few minutes': 'timer', Constantly: 'flash',
  Easy: 'happy', 'A bit hard': 'trending-up', 'Very hard': 'barbell', "I can't stop": 'alert-circle',
  'Waking up': 'alarm', 'At work or school': 'laptop', Evenings: 'partly-sunny', 'In bed': 'bed',
  Sleep: 'moon', Focus: 'eye', 'Time with people': 'people', Exercise: 'walk', Calm: 'leaf',
};

/** Momi standing in the soft cloud that sits behind her all through sign-up. */
function Hero({ mood, size, height }: { mood: Mood; size: number; height: number }) {
  return (
    <View style={[local.hero, { height }]}>
      <HeroClouds scale={Math.min(1, (height + 30) / 210)} />
      <Momi mood={mood} size={size} />
      <HeroMist />
    </View>
  );
}

const Head = ({ title, sub }: { title: string; sub?: string }) => (
  <Rise>
    <Text style={local.title}>{title}</Text>
    {!!sub && <Text style={local.sub}>{sub}</Text>}
  </Rise>
);

const top = (back: ScreenId, right?: React.ReactNode) => (
  <View style={local.top}><BackButton fallback={back} />{right ?? <SplashDrops />}</View>
);

export const ScreenQuestions: React.FC = () => {
  const { state, set, goTo, step, cheer } = useMomi();
  const i = state.question;
  const q = QUESTIONS[i];
  const value: any = state.answers[q.key] ?? (q.multi ? [] : '');
  const answer = (v: any) => set({ answers: { ...state.answers, [q.key]: v } });
  const age = Number(value);
  const ok = q.key === 'age' ? age >= 13 && age < 120 : q.multi ? value.length > 0 : String(value).trim().length > 1 || (!!q.options && !!value);
  const next = (v: any = value) => cheer(reply(q.key, { ...state.answers, [q.key]: typeof v === 'string' ? v.trim() : v }), q.char, () => {
    if (i < QUESTIONS.length - 1) step(i + 1);
    else goTo(12);
  });
  const grid = q.key === 'hours';
  const long = (q.options?.length ?? 0) > 4;

  return (
    <Page clouds plain footerStyle={local.footer} footer={<TealButton big label="Continue →" disabled={!ok} onPress={() => next()} />}
      top={<>
        {top(1)}
        <View style={local.track}><View style={[local.fill, { width: `${((i + 1) / QUESTIONS.length) * 100}%` }]} /></View>
      </>}>
      <View key={q.key} style={{ gap: long ? 10 : 14 }}>
        <Head title={q.title} sub={q.sub} />
        <Rise delay={80}><Hero mood={MOODS[i % MOODS.length]} size={long ? 130 : 190} height={long ? 112 : 176} /></Rise>
        {!q.options ? (
          <Rise delay={160}>
            <TextInput value={value} onChangeText={(t) => answer(q.numeric ? t.replace(/\D/g, '') : t)} placeholder={q.placeholder} placeholderTextColor="#8C98B5"
              keyboardType={q.numeric ? 'number-pad' : 'default'} returnKeyType="go" onSubmitEditing={() => ok && next()} maxLength={q.numeric ? 3 : 30} style={local.input} />
          </Rise>
        ) : (
          <View style={grid ? local.grid : { gap: long ? 8 : 10 }}>
            {q.options.map((o, n) => {
              const on = q.multi ? value.includes(o) : value === o;
              return (
                <Rise key={o} delay={140 + n * 45} style={grid && local.cell}>
                  <Press onPress={() => { if (q.multi) return answer(on ? value.filter((x: string) => x !== o) : [...value, o]); answer(o); setTimeout(() => next(o), 350); }}
                    style={[grid ? local.hour : local.option, long && !grid && { height: 52 }, on && local.on]}>
                    {grid ? <Text style={local.hourText}>{o}h</Text> : <>
                      <View style={[local.optionIcon, on && { backgroundColor: '#05BFC9' }]}><Ionicons name={OPTION_ICONS[o] ?? 'ellipse'} size={19} color={on ? '#FFF' : '#05AFBD'} /></View>
                      <Text style={local.optionText}>{o}</Text>
                      {on ? <Check size={24} /> : <View style={local.radio} />}
                    </>}
                  </Press>
                </Rise>
              );
            })}
          </View>
        )}
        {!ok && !!value && (q.key === 'age' || q.key === 'name') && <Text style={local.sub}>{q.key === 'age' ? 'MOMI is for ages 13 and up.' : 'Use at least two letters.'}</Text>}
      </View>
    </Page>
  );
};

/** A large number on a coloured card. */
function Figure({ colors, icon, to, suffix, caption }: { colors: [string, string]; icon: React.ComponentProps<typeof Ionicons>['name']; to: number; suffix: string; caption: string }) {
  return (
    <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={local.figure}>
      <View style={local.figureIcon}><Ionicons name={icon} size={26} color="#FFF" /></View>
      <View style={{ flex: 1 }}>
        <CountUp to={to} suffix={suffix} style={local.figureValue} />
        <Text style={local.figureCaption}>{caption}</Text>
      </View>
    </LinearGradient>
  );
}

/** The number that should stop them. */
export const ScreenProjection: React.FC = () => {
  const { state, goTo, wentBack } = useMomi();
  const [working, setWorking] = useState(!wentBack.current);
  const { hello, number, unit, line } = shock(state.answers);
  const next = () => goTo(2);
  if (working) {
    return (
      <View style={local.working}>
        <Hero mood="scroll" size={260} height={250} />
        <Loader size={18} />
        <Timer after={2600} onDone={() => setWorking(false)} />
        <View style={local.waveBottom}><Wave /></View>
      </View>
    );
  }
  return (
    <Page clouds plain center footerStyle={local.footer} top={top(11)}
      footer={<><AutoNext after={8000} paused={wentBack.current} onDone={next} /><TealButton big label="Oh no, fix that for me →" onPress={next} /></>}>
      <Rise><Text style={local.shockLine}>{hello}</Text></Rise>
      <Rise delay={500}>
        <Svg width="100%" height={210} viewBox="0 0 350 210">
          <Defs><SvgGradient id="teal" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#1FE0E0" /><Stop offset="1" stopColor="#008C9D" /></SvgGradient></Defs>
          <SvgText fontFamily="Inter" x="175" y="130" textAnchor="middle" fontSize="150" fontWeight="900" fill="url(#teal)">{number}</SvgText>
          <SvgText fontFamily="Inter" x="175" y="192" textAnchor="middle" fontSize="54" fontWeight="900" fill="url(#teal)">{unit}</SvgText>
        </Svg>
      </Rise>
      <Rise delay={1100}><Text style={local.shockLine}>{line}</Text></Rise>
      <Rise delay={1500}><Hero mood="sad" size={170} height={155} /></Rise>
    </Page>
  );
};

/** What the chosen limit wins back. */
export const ScreenPlan: React.FC = () => {
  const { state, goTo, goBack, wentBack } = useMomi();
  const now = Number(state.answers.hours || 4) * 60;
  const goal = state.dailyLimitMinutes;
  const saved = Math.max(0, Math.round(((now - goal) * 365) / 60));
  const most = Math.max(now, goal);
  const go = () => goTo(state.selectedMode === 'own' ? 14 : 4);
  const tooHigh = goal >= now;
  return (
    <Page clouds plain footerStyle={local.footer} top={top(3)}
      footer={tooHigh
        ? <><TealButton big label="Pick a lower limit" onPress={() => goBack(3)} /><Press onPress={go}><Text style={local.sub}>Keep it anyway</Text></Press></>
        : <><AutoNext after={6000} paused={wentBack.current} onDone={go} /><TealButton big label="Continue →" onPress={go} /></>}>
      <Head title={`Your year, ${state.answers.name || 'friend'}`} sub="Daily time now against your goal" />
      <Rise delay={80}><Hero mood="happy" size={180} height={165} /></Rise>
      <Rise delay={180} style={local.card}>
        <AnimatedBars bars={[{ d: 'Now', h: (now / most) * 100, color: '#FF8A4C', value: fmtMins(now) }, { d: 'Goal', h: (goal / most) * 100, color: '#05BFC9', value: fmtMins(goal) }]} />
      </Rise>
      <Rise delay={340}>{tooHigh
        ? <View style={local.card}><Text style={local.shockLine}>{`That limit is ${goal > now ? 'more than' : 'the same as'} what you use now, so it wins you nothing back.`}</Text></View>
        : <Figure colors={['#12D0B0', '#05AFC0']} icon="trophy" to={saved} suffix=" hours" caption="back in a year if you stick to it" />}</Rise>
    </Page>
  );
};

const PERM_ICONS = { usage: 'stats-chart', overlay: 'layers', battery: 'battery-charging', notify: 'notifications' } as const;

export const ScreenPermissions: React.FC = () => {
  const { state, goTo, cheer, wentBack } = useMomi();
  const { perms, ask } = usePermissions();
  const ok = allGranted(perms);
  const [at, setAt] = useState<number | null>(null);
  const x = useRef(new Animated.Value(1)).current;
  const done = () => (state.onboarded ? goTo(5, false) : cheer(`All set, ${state.answers.name || 'friend'}. I'll catch you when the scrolling runs long.`, 'refereeBear', () => goTo(13, false)));
  // Slide the old card out to the left, then bring the next one in from the right
  const show = (n: number) => Animated.timing(x, { toValue: -1, duration: 260, easing: Easing.in(Easing.cubic), useNativeDriver: true }).start(() => { setAt(n); x.setValue(1); });
  useEffect(() => {
    if (at !== null) Animated.spring(x, { toValue: 0, friction: 7, tension: 50, useNativeDriver: true }).start();
  }, [at]);
  useEffect(() => {
    if (!perms) return;
    const missing = PERMS.findIndex(([k]) => !perms[k]);
    if (at === null) return setAt(missing < 0 ? 0 : missing);
    if (!perms[PERMS[at][0]] || wentBack.current) return;
    const t = setTimeout(() => (missing < 0 ? done() : show(missing)), 800);
    return () => clearTimeout(t);
  }, [perms]);
  const item = at === null ? null : PERMS[at];
  return (
    <Page clouds plain center footerStyle={local.footer} top={top(4)} footer={ok ? <TealButton big label="Continue →" onPress={done} /> : undefined}>
      <Head title="Allow MOMI to work" sub={at === null ? '' : `${at + 1} of ${PERMS.length}`} />
      {!perms || !item ? <Loader /> : (
        <Animated.View style={[local.bigCard, { opacity: x.interpolate({ inputRange: [-1, 0, 1], outputRange: [0, 1, 0] }), transform: [
          { translateX: x.interpolate({ inputRange: [-1, 0, 1], outputRange: [-380, 0, 380] }) },
          { rotate: x.interpolate({ inputRange: [-1, 0, 1], outputRange: ['-8deg', '0deg', '8deg'] }) },
        ] }]}>
          <View style={local.bigIcon}><Ionicons name={perms[item[0]] ? 'checkmark' : PERM_ICONS[item[0]]} size={54} color="#05AFBD" /></View>
          <Text style={local.bigTitle}>{item[1]}</Text>
          <Text style={local.bigWhy}>{item[2]}</Text>
          <View style={{ alignSelf: 'stretch', marginTop: 14 }}>
            <TealButton big label={perms[item[0]] ? 'Allowed ✓' : 'Allow'} onPress={() => !perms[item[0]] && ask(item[0])} />
          </View>
        </Animated.View>
      )}
      <View style={local.dots}>{PERMS.map(([k], i) => (
        <Press key={k} onPress={() => perms?.[k] && i !== at && show(i)} style={[local.dot, i === at && { width: 26 }, (perms?.[k] || i === at) && { backgroundColor: '#05BFC9' }]} />))}</View>
    </Page>
  );
};

const PERKS = [
  ['hand-left', 'Limits that really stop you'],
  ['stats-chart', 'Your real screen time, app by app'],
  ['people', 'Reports for your referee'],
  ['trophy', 'Streaks and time you win back'],
] as const;

export const ScreenPaywall: React.FC = () => {
  const { state, startTrial, locked, showToast } = useMomi();
  const [plan, setPlan] = useState('Yearly');
  return (
    <Page clouds plain footerStyle={local.footer} top={locked ? <View style={{ height: 12 }} /> : top(14, <View />)}
      footer={<TealButton big label={locked ? `Subscribe ${plan.toLowerCase()}` : 'Start 7 days free'} onPress={() => (locked ? showToast('Payments are not switched on yet.') : startTrial())} />}>
      <Rise>
        <LinearGradient colors={['#1B2A6B', '#0A6E8C', '#05BFC9']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={local.banner}>
          <View style={local.pill}><Ionicons name="star" size={13} color="#4A2E00" /><Text style={local.pillText}>PREMIUM</Text></View>
          <Text style={local.bannerTitle}>{locked ? 'Your free week\nhas ended' : 'Get your time\nback for good'}</Text>
          <View style={local.bannerMomi}><Momi mood={locked ? 'sad' : 'congrats'} size={158} /></View>
        </LinearGradient>
      </Rise>
      <Rise delay={120} style={local.card}>
        {PERKS.map(([icon, text]) => (
          <View key={text} style={local.perk}>
            <View style={local.perkIcon}><Ionicons name={icon} size={17} color="#05AFBD" /></View>
            <Text style={local.perkText}>{text}</Text>
            <Ionicons name="checkmark" size={20} color="#05BFC9" />
          </View>
        ))}
      </Rise>
      <View style={{ flexDirection: 'row', gap: 12, marginTop: 6 }}>
        {([['Yearly', '$29.99', 'a year', '$2.50 a month'], ['Monthly', '$4.99', 'a month', 'Billed monthly']] as const).map(([name, price, per, note], i) => (
          <Rise key={name} delay={220 + i * 110} style={{ flex: 1 }}>
            <Press onPress={() => setPlan(name)} style={[local.plan, plan === name && local.planOn]}>
              <Text style={local.planName}>{name}</Text>
              <Text style={local.planPrice}>{price}</Text>
              <Text style={local.planPer}>{per}</Text>
              <Text style={local.planNote}>{note}</Text>
              {plan === name && <View style={local.planCheck}><Check size={24} /></View>}
            </Press>
            {name === 'Yearly' && <View style={local.save} pointerEvents="none"><Text style={local.saveText}>SAVE 50%</Text></View>}
          </Rise>
        ))}
      </View>
      {!state.trialStart && <Text style={local.small}>We remind you the day before it ends. Nothing is charged automatically.</Text>}
    </Page>
  );
};

/** The searchable list of installed apps. */
export const AppList: React.FC<{ value: Picked[]; onChange: (apps: Picked[]) => void }> = ({ value, onChange }) => {
  const [apps, setApps] = useState<Picked[] | null>(null);
  const [q, setQ] = useState('');
  useEffect(() => { Usage.apps().then(setApps).catch(() => setApps([])); }, []);
  const chosen = new Set(value.map((a) => a.pkg));
  return (
    <View style={{ flex: 1, gap: 12 }}>
      <TextInput placeholder="Search your apps" placeholderTextColor="#94A3B8" value={q} onChangeText={setQ} style={[styles.input, { marginTop: 0 }]} />
      {!apps ? <View style={{ flex: 1, justifyContent: 'center' }}><Loader size={16} /></View> : (
        <FlatList style={{ flex: 1 }} data={apps.filter((a) => a.label.toLowerCase().includes(q.toLowerCase()))} keyExtractor={(a) => a.pkg} extraData={value} keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => (
            <Press onPress={() => onChange(chosen.has(item.pkg) ? value.filter((a) => a.pkg !== item.pkg) : [...value, item])} style={[styles.modeCard, { marginBottom: 8 }, chosen.has(item.pkg) && styles.modeCardActive]}>
              <Image source={{ uri: item.icon }} style={{ width: 40, height: 40 }} />
              <Text style={[styles.cardTitle, { flex: 1 }]}>{item.label}</Text>
              <Text style={styles.skip}>{chosen.has(item.pkg) ? '✓' : '+'}</Text>
            </Press>
          )} />
      )}
    </View>
  );
};

export const AppPickerPage: React.FC<{ value: Picked[]; onChange: (apps: Picked[]) => void; onDone: () => void }> = ({ value, onChange, onDone }) => (
  <Page scroll={false} footer={<TealButton label="Done" onPress={onDone} />}
    top={<View style={{ paddingVertical: 12 }}><Text style={styles.titleMd}>Add more apps</Text></View>}>
    <AppList value={value} onChange={onChange} />
  </Page>
);

const MOODS: Mood[] = ['hi', 'happy', 'wow', 'talk', 'clap', 'great', 'wink', 'happy', 'bored', 'hi'];

const card = { backgroundColor: '#FFFFFF', borderRadius: 22, borderWidth: 1.5, borderColor: '#E6F5FA', boxShadow: '0px 8px 20px rgba(20,150,170,0.07)' } as const;
const local = StyleSheet.create({
  bigCard: { ...card, alignItems: 'center', paddingHorizontal: 24, paddingVertical: 36, gap: 14, borderRadius: 32 },
  bigIcon: { width: 112, height: 112, borderRadius: 56, backgroundColor: '#E1F8FB', alignItems: 'center', justifyContent: 'center' },
  bigTitle: { fontSize: 24, fontWeight: '900', color: INK, textAlign: 'center' },
  bigWhy: { fontSize: 16, lineHeight: 23, color: SOFT, textAlign: 'center' },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginTop: 8 },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#CFE9EC' },
  shockLine: { fontSize: 24, lineHeight: 31, fontWeight: '800', color: INK, textAlign: 'center' },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingTop: 16, minHeight: 56 },
  footer: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 56 },
  title: { fontSize: 29, lineHeight: 36, fontWeight: '800', letterSpacing: -0.5, color: INK, textAlign: 'center' },
  sub: { fontSize: 16, lineHeight: 23, fontWeight: '500', color: SOFT, textAlign: 'center', marginTop: 6 },
  track: { height: 10, marginHorizontal: 30, marginTop: 4, marginBottom: 10, borderRadius: 999, backgroundColor: '#DCF2F7', overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 999, backgroundColor: '#05BFC9' },
  hero: { alignItems: 'center', justifyContent: 'flex-end', marginHorizontal: -20 },
  input: { ...card, height: 66, paddingHorizontal: 20, fontSize: 20, fontWeight: '700', color: INK, textAlign: 'center' },
  option: { ...card, height: 60, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, borderRadius: 20 },
  on: { borderColor: '#14CFE0', backgroundColor: '#EDFCFE' },
  optionIcon: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#E1F8FB', alignItems: 'center', justifyContent: 'center' },
  optionText: { flex: 1, fontSize: 16, fontWeight: '700', color: INK },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: '#CBE6EE' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  cell: { width: 110 },
  hour: { ...card, height: 62, alignItems: 'center', justifyContent: 'center' },
  hourText: { fontSize: 20, fontWeight: '800', color: INK },
  card: { ...card, padding: 14, gap: 8 },
  figure: { flexDirection: 'row', alignItems: 'center', gap: 16, borderRadius: 24, padding: 18 },
  figureIcon: { width: 52, height: 52, borderRadius: 26, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  figureValue: { fontSize: 34, fontWeight: '900', color: '#FFFFFF' },
  figureCaption: { fontSize: 14, fontWeight: '600', color: 'rgba(255,255,255,0.92)' },
  working: { flex: 1, backgroundColor: '#F7FEFF', justifyContent: 'center', gap: 30, paddingHorizontal: 20 },
  waveBottom: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  perm: { ...card, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 },
  permIcon: { width: 44, height: 44, borderRadius: 15, backgroundColor: '#E1F8FB', alignItems: 'center', justifyContent: 'center' },
  permTitle: { fontSize: 15.5, fontWeight: '800', color: INK },
  permWhy: { fontSize: 12.5, lineHeight: 17, fontWeight: '500', color: SOFT, marginTop: 2 },
  allow: { backgroundColor: '#05BFC9', borderRadius: 999, paddingHorizontal: 16, paddingVertical: 8 },
  allowText: { color: '#FFFFFF', fontWeight: '800', fontSize: 14 },
  banner: { height: 172, borderRadius: 28, padding: 20, overflow: 'hidden' },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start', backgroundColor: '#FFD25A', borderRadius: 999, paddingHorizontal: 11, paddingVertical: 5 },
  pillText: { fontSize: 12, fontWeight: '900', color: '#4A2E00', letterSpacing: 1 },
  bannerTitle: { fontSize: 25, lineHeight: 31, fontWeight: '900', color: '#FFFFFF', marginTop: 24 },
  bannerMomi: { position: 'absolute', right: -6, bottom: -8 },
  perk: { flexDirection: 'row', alignItems: 'center', gap: 12, height: 34 },
  perkIcon: { width: 30, height: 30, borderRadius: 10, backgroundColor: '#E1F8FB', alignItems: 'center', justifyContent: 'center' },
  perkText: { flex: 1, fontSize: 15, fontWeight: '600', color: INK },
  plan: { ...card, borderWidth: 2, alignItems: 'center', paddingVertical: 14 },
  planOn: { borderColor: '#05BFC9', backgroundColor: '#EDFCFE' },
  planName: { fontSize: 14, fontWeight: '700', color: SOFT },
  planPrice: { fontSize: 28, fontWeight: '900', color: INK, marginTop: 4 },
  planPer: { fontSize: 12.5, fontWeight: '600', color: SOFT },
  planNote: { fontSize: 12, fontWeight: '700', color: '#05919D', marginTop: 8 },
  planCheck: { position: 'absolute', top: 8, right: 8 },
  save: { position: 'absolute', top: -10, alignSelf: 'center', backgroundColor: '#FF5C8A', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  saveText: { color: '#FFFFFF', fontSize: 11, fontWeight: '900', letterSpacing: 0.5 },
  small: { fontSize: 12.5, fontWeight: '600', color: SOFT, textAlign: 'center' },
});
