import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, View, ScrollView, StyleSheet, Image, Modal } from 'react-native';
import { Text, TextInput } from '../components/Text';
import Svg, { Circle, Path } from 'react-native-svg';
import { Press, AnimatedBars, Rise } from '../components/Motion';
import { useUsage, knownId, minutesOf, email } from '../usage';
import { won, stats, keyAgo } from '../history';
import { HabitTracker, WeekDots } from '../components/Habits';
import { useLimitEditor, Icon, ROW } from '../components/Limits';
import { DAY } from '../store';
import { AppPickerPage } from './Flow';
import { Frame } from '../components/Frame';
import { ProfileHub } from './Settings';
import { useMomi, fmtMins } from '../context/MomiContext';
import {
  MomiLogo,
  SplashDrops,
  CloudFooter,
  BackButton,
  TealButton,
  OutlineButton,
  AmbientBlobs,
  AppIcon,
  COLORS,
} from '../components/Common';
import { CharacterAvatar, CharacterType } from '../components/CharacterAvatar';
import { Momi, MomiGrid } from '../components/Momi';
import { Ionicons } from '@expo/vector-icons';
import { CoachText, LiveGreeting } from '../components/Coach';
import { RefreshScroll } from '../components/Refresh';
import { Header, Bell } from '../components/Header';
import { LinearGradient } from 'expo-linear-gradient';
import { Check, Chevron, HeroClouds, HeroMist, Sparks, useSway } from '../components/Decor';
import { Page } from '../components/Page';
import { AppId, RelationshipType } from '../types';

function greeting(name?: string) {
  const h = new Date().getHours();
  const hi = h < 5 ? 'Still awake' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : h < 21 ? 'Good evening' : 'Winding down';
  return `${hi}${name ? `, ${name}` : ''} ${h >= 5 && h < 17 ? '☀️' : '🌙'}`;
}

const AnimatedPath = Animated.createAnimatedComponent(Path);

function useWeek() {
  const { state } = useMomi();
  const days = useUsage();
  const totals = days.map((d) => state.apps.reduce((n, a) => n + minutesOf(d, a.pkg), 0));
  const under = [0, 1, 2, 3, 4, 5, 6].filter((ago) => won(state.log[keyAgo(ago)], null)).length;
  return { days, totals, streak: stats(state.log, null).streak, under };
}

function useToday() {
  const { state } = useMomi();
  const days = useUsage();
  const rows = state.apps.map((a) => ({ ...a, minutes: minutesOf(days[0], a.pkg) }));
  const used = rows.reduce((n, r) => n + r.minutes, 0);
  return { rows, used, limit: state.dailyLimitMinutes, left: state.dailyLimitMinutes - used };
}

export const Screen1Welcome: React.FC = () => {
  const { goTo, state, set, showToast, cheer } = useMomi();
  const signUp = () => cheer("Hi, I'm Momi! A few quick questions and your time is yours again.", 'mamaMomi', () => { set({ question: 0 }); goTo(11); });
  const logIn = () => { if (state.onboarded) goTo(5); else { showToast('No account on this phone yet. Let’s set one up.'); signUp(); } };
  return (
    <Page clouds plain scroll={false} footerStyle={look.welcomeFooter} footer={<>
      <Rise delay={420}><TealButton big label="Sign up →" onPress={signUp} /></Rise>
      <Rise delay={500}><OutlineButton label="Log in" onPress={logIn} style={look.logIn} textStyle={{ fontSize: 20, fontWeight: '700' }} /></Rise>
    </>}>
      <LinearGradient colors={['#E6FBFD', '#F7FEFF']} style={look.sky} pointerEvents="none" />
      <Rise style={look.logo}><MomiLogo fontSize={38} /></Rise>
      <View style={look.hero}>
        <HeroClouds />
        <Rise delay={120} style={{ marginLeft: 14 }}><Momi mood="welcome" size={355} /></Rise>
        <HeroMist />
        <Sparks />
      </View>
      <Rise delay={260}>
        <Text style={look.headline}>{'Make time\nyours again'}</Text>
        <Text style={look.pitch}>{'Track. Limit. Get help.\nBuild better habits.'}</Text>
      </Rise>
    </Page>
  );
};

export const Screen2Mode: React.FC = () => {
  const { state, setSelectedMode, goTo, cheer } = useMomi();
  const next = (mode = state.selectedMode) => cheer(mode === 'own' ? `Solo mission, ${state.answers.name}. I believe in you.` : mode === 'together' ? `Teamwork, ${state.answers.name}! Better together.` : `Smart, ${state.answers.name}. A referee keeps it honest.`, mode === 'referee' ? 'refereeBear' : 'mamaMomi', () => goTo(3));
  const modes: { id: 'own' | 'together' | 'referee'; title: string; desc: string }[] = [
    { id: 'own', title: 'On my own', desc: 'Set limits and\ntrack progress.' },
    { id: 'together', title: 'Together', desc: 'Compete and\nsupport each other.' },
    { id: 'referee', title: 'With a referee', desc: 'Let someone you\ntrust keep you\naccountable.' },
  ];
  const art = {
    own: <Momi mood="welcome" size={132} />,
    together: <View style={look.duo}><View style={look.duoLeft}><Momi mood="welcome" size={104} /></View><View style={look.duoRight}><Momi mood="happy" size={98} /></View></View>,
    referee: <Momi mood="clap" size={132} />,
  };

  return (
    <Page clouds plain footerStyle={look.footer} footer={<TealButton big label="Continue →" onPress={() => next()} />}
      top={<View style={[styles.topRow, look.topRow]}>
        <BackButton fallback={1} />
        <Press onPress={() => { setSelectedMode('own'); goTo(3); }}>
          <Text style={look.skip}>skip</Text>
        </Press>
      </View>}>
      <Rise>
        <Text style={look.title}>{'How do you want\nto make a change?'}</Text>
        <Text style={look.sub}>Pick what works for you:</Text>
      </Rise>
      <View style={{ gap: 16, marginTop: 8 }}>
        {modes.map((m, i) => {
          const active = state.selectedMode === m.id;
          return (
            <Rise key={m.id} delay={90 + i * 90}>
              <Press
                onPress={() => { setSelectedMode(m.id); setTimeout(() => next(m.id), 350); }}
                style={[look.mode, active && look.modeOn]}
                activeOpacity={0.85}
              >
                <LinearGradient colors={['#C6F5FD', '#DDF9FD']} style={look.tile}>{art[m.id]}</LinearGradient>
                <View style={{ flex: 1 }}>
                  <Text style={look.modeTitle}>{m.title}</Text>
                  <Text style={look.modeDesc}>{m.desc}</Text>
                </View>
                {active ? <View style={look.badge}><Check size={32} /></View> : <Chevron />}
              </Press>
            </Rise>
          );
        })}
      </View>
    </Page>
  );
};

export const Screen3Limits: React.FC = () => {
  const { state, set, toggleApp, goTo, cheer } = useMomi();
  const [picking, setPicking] = useState(false);
  const next = (total: number) => cheer(`${fmtMins(total)} a day it is, ${state.answers.name}. Look what that wins you.`, 'panda', () => goTo(15));
  const limits = useLimitEditor(next);
  const apps: { id: AppId; name: string }[] = [
    { id: 'tiktok', name: 'TikTok' },
    { id: 'instagram', name: 'Instagram' },
    { id: 'youtube', name: 'YouTube' },
  ];

  return (
    <Page clouds plain footerStyle={look.footer} footer={<TealButton big label="Next →" disabled={!state.apps.length} onPress={() => limits.save()} />}
      top={<View style={[styles.topRow, look.topRow]}><BackButton fallback={2} /><SplashDrops /></View>}>
      <Rise>
        <Text style={[look.title, { fontSize: 30 }]}>Set your limits</Text>
        <Text style={look.sub}>{'Choose the apps you want\nto monitor and set a daily goal.'}</Text>
      </Rise>
      <Rise delay={90} style={look.apps}>
        {apps.map((a) => {
          const on = state.apps.some((x) => knownId(x.pkg) === a.id);
          return (
            <Press key={a.id} onPress={() => toggleApp(a.id)} style={look.appCol}>
              <View style={look.appTile}><AppIcon type={a.id} size={66} /></View>
              <Text style={look.appName}>{a.name}</Text>
              {on && <View style={look.appCheck}><Check /></View>}
            </Press>
          );
        })}
        {state.apps.filter((a) => !knownId(a.pkg)).map((a) => (
          <Press key={a.pkg} onPress={() => setPicking(true)} style={look.appCol}>
            <View style={look.appTile}><Icon app={a} size={66} /></View>
            <Text style={look.appName} numberOfLines={1}>{a.label}</Text>
            <View style={look.appCheck}><Check /></View>
          </Press>
        ))}
      </Rise>
      <Rise delay={180}>
        <Press onPress={() => setPicking(true)} style={look.addMore}>
          <Text style={look.addMoreText}>＋  Add more</Text>
        </Press>
      </Rise>
      <Rise delay={270}>{limits.dial}</Rise>
      <Rise delay={360}>{limits.perApp}</Rise>
      {limits.popups}
      <Modal visible={picking} animationType="slide" onRequestClose={() => setPicking(false)}>
        <Frame><AppPickerPage value={state.apps} onChange={(apps) => set({ apps })} onDone={() => setPicking(false)} /></Frame>
      </Modal>
    </Page>
  );
};

export const Screen4Referee: React.FC = () => {
  const { state, setRefereeEmail, setRelationship, goTo, showToast, cheer } = useMomi();
  const required = state.selectedMode === 'referee';
  const to = state.refereeEmail.trim();
  const valid = /^\S+@\S+\.\S+$/.test(to);
  const ok = valid || (!required && !to);
  const invite = async () => {
    if (!ok) return showToast(to ? 'That email doesn’t look right' : 'Add your referee’s email to continue');
    if (to) await email(to, 'Be my MOMI referee', `Hi! I'm keeping my screen time under ${fmtMins(state.dailyLimitMinutes)} a day. Will you keep me honest?`).catch(() => showToast('No email app found'));
    if (state.onboarded) return goTo(5);
    cheer(to ? `Backup is on the way, ${state.answers.name}!` : `Just us then, ${state.answers.name}. I'll keep watch.`, 'refereeBear', () => goTo(14));
  };
  const rels: RelationshipType[] = ['Friend', 'Parent', 'Partner', 'Other'];

  const icons = { Friend: 'people', Parent: 'person', Partner: 'heart', Other: 'ellipsis-horizontal' } as const;

  return (
    <Page clouds plain footerStyle={look.footer} footer={<TealButton big label={to || required ? 'Send Invitation →' : 'Continue without one →'} disabled={!ok} onPress={invite} />}
      top={<View style={[styles.topRow, look.topRow]}><BackButton fallback={3} /><SplashDrops /></View>}>
      <Rise>
        <Text style={[look.title, { fontSize: 30 }]}>{'A little backup\nhelps'}</Text>
        <Text style={look.sub}>{'Invite a friend, parent or anyone\nyou trust to be your referee.'}</Text>
      </Rise>
      <Rise delay={90} style={look.email}>
        <Ionicons name="mail-outline" size={24} color={SOFT} />
        <TextInput
          value={state.refereeEmail}
          onChangeText={setRefereeEmail}
          placeholder="Enter their email address"
          placeholderTextColor="#7C89A8"
          keyboardType="email-address"
          autoCapitalize="none"
          returnKeyType="go"
          onSubmitEditing={invite}
          style={look.emailInput}
        />
      </Rise>
      <Rise delay={180}>
        <Text style={look.relLabel}>Relationship</Text>
        <View style={look.rels}>
          {rels.map((r) => {
            const active = state.relationship === r;
            return (
              <Press key={r} onPress={() => setRelationship(r)} style={[look.rel, active && look.relOn]}>
                <Ionicons name={icons[r]} size={22} color={active ? '#05AFBD' : INK} />
                <Text style={look.relText}>{r}</Text>
              </Press>
            );
          })}
        </View>
      </Rise>
      {required && !valid && <Text style={look.hint}>A referee needs an email address so your reports can reach them.</Text>}
      <Rise delay={320} style={look.note}>
        <Ionicons name="shield-checkmark" size={30} color="#3B8FC4" />
        <Text style={look.noteText}>{'They’ll get a simple invite\nto join Momi.'}</Text>
      </Rise>
    </Page>
  );
};

/** One of the two floating badges beside Momi. */
function Orb({ top, value, label, colors, onPress, style }: { top: string; value: string; label: string; colors: readonly [string, string]; onPress: () => void; style: any }) {
  const bob = useSway(label === 'streak' ? 1700 : 2100);
  return (
    <Animated.View style={[home.orbWrap, style, { transform: [{ translateY: bob.interpolate({ inputRange: [0, 1], outputRange: [-4, 4] }) }] }]}>
      <Press onPress={onPress}>
        <LinearGradient colors={colors} style={home.orb}>
          <Text style={home.orbTop}>{top}</Text>
          <Text style={home.orbValue}>{value}</Text>
        </LinearGradient>
        <Text style={home.orbLabel}>{label}</Text>
      </Press>
    </Animated.View>
  );
}

/** Home is Momi's world: she is the middle of it, and the day is a game played to keep her hearts. */
export const Screen5Home: React.FC = () => {
  const { goTo, state, set } = useMomi();
  const week = () => { set({ focus: '' }); goTo(9); };
  const { rows, used, limit, left } = useToday();
  const [nudge, setNudge] = useState(0);
  const { streak, level, xp } = stats(state.log, null);
  const over = left <= 0;
  const share = Math.max(0, Math.min(1, left / Math.max(1, limit)));
  // Five hearts, one gone for each fifth of the day's time
  const hearts = Math.ceil(share * 5);

  // The halo behind Momi holds the time still left, and drains as the day is used
  const R = 124, span = 240;
  const arc = 2 * Math.PI * R * (span / 360);
  const halo = useRef(new Animated.Value(arc)).current;
  useEffect(() => { Animated.timing(halo, { toValue: arc * (1 - share), duration: 1300, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start(); }, [share]);
  const at = (deg: number) => [175 + R * Math.cos((deg * Math.PI) / 180), 167 + R * Math.sin((deg * Math.PI) / 180)];
  const [x0, y0] = at(150), [x1, y1] = at(30);
  const path = `M${x0},${y0} A${R},${R} 0 1 1 ${x1},${y1}`;

  return (
    <RefreshScroll style={styles.scroll} contentContainerStyle={home.page} header={<Header left={<MomiLogo fontSize={30} />} right={<Bell />} />}>
      <LinearGradient colors={['#F4FCFC', '#D6F7FA', '#E4FAFC', '#F4FCFC']} locations={[0, 0.38, 0.72, 1]} style={home.sky} pointerEvents="none" />
      <View style={home.stage}>
        <HeroClouds />
        <Svg width={350} height={270} viewBox="0 0 350 270" style={home.halo}>
          <Path d={path} stroke="#FFFFFF" strokeWidth={20} strokeLinecap="round" fill="none" />
          <AnimatedPath d={path} stroke={over ? COLORS.redFg : COLORS.teal} strokeOpacity={hearts ? 1 : 0} strokeWidth={12} strokeLinecap="round" fill="none" strokeDasharray={`${arc} ${arc}`} strokeDashoffset={halo} />
        </Svg>
        <Rise delay={80}>
          <Press onPress={() => setNudge((n) => n + 1)}>
            <Momi size={over ? 244 : 276} mood={state.pausedUntil > Date.now() ? 'wink' : over ? 'toomuch' : used > limit * 0.75 ? 'bored' : used < limit * 0.35 ? 'welcome' : 'idle'} />
          </Press>
        </Rise>
        <HeroMist />
        <Orb style={{ left: 0 }} top="⭐" value={`Lv ${level}`} label={`${xp % 100}/100 XP`} colors={['#8B7CFF', '#5B4BE0']} onPress={week} />
        <Orb style={{ right: 0 }} top="🔥" value={`${streak}`} label="streak" colors={['#FFB23E', '#FF7A2F']} onPress={week} />
      </View>

      <Rise delay={130} style={home.card}>
        <Text style={home.cardHead}>App Usage Today</Text>
        <ScrollView style={{ maxHeight: APP_ROW * 5 }} nestedScrollEnabled showsVerticalScrollIndicator={rows.length > 5} persistentScrollbar={rows.length > 5}>
          {rows.map((item) => {
            const full = state.appLimits[item.pkg] !== undefined && item.minutes >= state.appLimits[item.pkg];
            return (
              <Press key={item.pkg} onPress={() => { set({ focus: item.pkg }); goTo(9); }} style={home.row}>
                <Icon app={item} size={30} />
                <Text numberOfLines={1} style={home.name}>{item.label}</Text>
                <Text style={[home.time, full && { color: COLORS.redFg }]}>{item.minutes < 60 ? `${item.minutes}m` : fmtMins(item.minutes)}</Text>
                <Ionicons name="chevron-forward" size={18} color="#2E86AB" />
              </Press>
            );
          })}
        </ScrollView>
      </Rise>

      <Rise delay={190} style={home.card}>
        <LiveGreeting hello={greeting(state.answers.name)} nudge={nudge} />
      </Rise>

      <Rise delay={250}>
        <LinearGradient colors={over ? ['#5A1E46', '#B3304E'] : ['#14CFD6', '#008C9D']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={home.lives}>
          <View style={home.livesRow}>
            <View>
              <Text style={home.big}>{over ? 'Time’s up' : left < 60 ? `${left}m left` : `${fmtMins(left)} left`}</Text>
              <Text style={home.small}>{fmtMins(used)} of {fmtMins(limit)} used</Text>
            </View>
            <View style={{ alignItems: 'flex-end', gap: 4 }}>
              <View style={{ flexDirection: 'row', gap: 3 }}>
                {[0, 1, 2, 3, 4].map((i) => <Ionicons key={i} name={i < hearts ? 'heart' : 'heart-outline'} size={25} color={i < hearts ? (over ? '#FF6B8B' : '#FFFFFF') : 'rgba(255,255,255,0.55)'} />)}
              </View>
              <Text style={home.small}>{over ? 'Your apps are blocked' : hearts > 1 ? 'You’re on track!' : 'Last heart, go easy!'}</Text>
            </View>
          </View>
          <View style={home.quest}>
            <Text style={{ fontSize: 22 }}>{over ? '🌙' : '🎁'}</Text>
            <Text style={home.questText}>{over ? 'Today’s quest is lost. A new one starts at midnight.' : 'Quest: finish today under your limit'}</Text>
            {!over && <View style={home.reward}><Text style={home.rewardText}>+20 XP</Text></View>}
          </View>
        </LinearGradient>
      </Rise>

      <Rise delay={310} style={[home.status, over && { backgroundColor: COLORS.redBg }]}>
        <View style={[home.badge, over && { backgroundColor: COLORS.redFg }]}><Ionicons name={over ? 'hand-left' : 'leaf'} size={22} color="#FFFFFF" /></View>
        <View style={{ flex: 1 }}>
          <Text style={[home.statusTitle, over && { color: COLORS.redFg }]}>{over ? 'Limit reached' : `${left < 60 ? `${left}m` : fmtMins(left)} remaining`}</Text>
          <Text style={[home.statusSub, over && { color: COLORS.redFg }]}>{over ? 'Your apps are blocked.' : 'You’re on track!'}</Text>
        </View>
        <Ionicons name={over ? 'close-circle' : 'checkmark-circle'} size={30} color={over ? COLORS.redFg : '#17B45A'} />
      </Rise>

      <Rise delay={370}>
        <Press onPress={week} style={home.card}>
          <Text style={home.cardHead}>This week</Text>
          <WeekDots />
        </Press>
      </Rise>

      <Rise delay={430}><TealButton big label="View progress →" onPress={week} /></Rise>
    </RefreshScroll>
  );
};

const APP_ROW = 46;

const home = StyleSheet.create({
  page: { paddingHorizontal: 20, paddingBottom: 24, gap: 9 },
  sky: { position: 'absolute', top: 0, left: 0, right: 0, height: 520 },
  stage: { height: 256, alignItems: 'center', justifyContent: 'flex-end', marginHorizontal: -20 },
  halo: { position: 'absolute', top: -6 },
  orbWrap: { position: 'absolute', top: 0, marginHorizontal: 12 },
  orb: { width: 62, height: 62, borderRadius: 31, borderWidth: 3, borderColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', boxShadow: '0px 8px 16px rgba(30,60,130,0.22)' },
  orbTop: { fontSize: 17, lineHeight: 21 },
  orbValue: { fontSize: 13.5, fontWeight: '900', color: '#FFFFFF' },
  orbLabel: { fontSize: 11, fontWeight: '800', color: '#35436C', textAlign: 'center', marginTop: 3 },
  lives: { borderRadius: 26, paddingHorizontal: 16, paddingVertical: 12, gap: 8 },
  livesRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  big: { fontSize: 30, fontWeight: '900', color: '#FFFFFF' },
  small: { fontSize: 12.5, fontWeight: '700', color: '#FFFFFF' },
  quest: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: 16, paddingHorizontal: 12, paddingVertical: 9 },
  questText: { flex: 1, fontSize: 13, fontWeight: '800', color: '#FFFFFF' },
  reward: { backgroundColor: '#FFD25A', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  rewardText: { fontSize: 12.5, fontWeight: '900', color: '#4A2E00' },
  card: { backgroundColor: '#FFFFFF', borderRadius: 22, paddingHorizontal: 16, paddingVertical: 12, gap: 6, boxShadow: '0px 8px 20px rgba(20,150,170,0.08)' },
  cardHead: { fontSize: 15, fontWeight: '800', color: '#35436C' },
  row: { height: APP_ROW, flexDirection: 'row', alignItems: 'center', gap: 12 },
  name: { flex: 1, fontSize: 14.5, fontWeight: '800', color: '#0C1A4B' },
  time: { fontSize: 15, fontWeight: '900', color: '#0C1A4B', marginRight: 8 },
  status: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 13, borderRadius: 20, backgroundColor: '#DDF8E6' },
  badge: { width: 42, height: 42, borderRadius: 21, backgroundColor: '#2BC46B', alignItems: 'center', justifyContent: 'center' },
  statusTitle: { fontSize: 17, fontWeight: '900', color: '#0F3D24' },
  statusSub: { fontSize: 13.5, fontWeight: '700', color: '#1F6B41' },
});

export const Screen6Crew: React.FC = () => {
  const { streak } = useWeek();
  return <ProfileHub streak={streak} />;
};

export const useStreak = () => useWeek().streak;

export const Screen7Leaderboard: React.FC = () => {
  const { goTo, state } = useMomi();
  const { totals } = useWeek();
  const usual = Number(state.answers.hours || 4) * 60;
  return (
    <RefreshScroll style={styles.scroll} contentContainerStyle={styles.scrollPad} header={<Header back={10} title="Less scroll, more life" />}>
      <AmbientBlobs />
      <Text style={styles.subtitle}>Compete with your partner and reach the top!</Text>
      <View style={styles.vsRow}>
        <CharacterAvatar type="mamaMomi" size={96} showPhone={false} />
        <Text style={styles.vsText}>VS</Text>
        <CharacterAvatar type="panda" size={96} crown />
      </View>
      <View style={styles.glassCard}>
        <Text style={styles.cardTitle}>Daily average</Text>
        {[
          { name: 'Your goal', time: state.dailyLimitMinutes, go: 9 as const },
          { name: 'You', time: totals.length ? Math.round(totals.reduce((a, b) => a + b, 0) / totals.length) : 0, go: 9 as const },
          { name: 'Your old habit', time: usual, go: 9 as const },
        ].sort((a, b) => a.time - b.time).map((r, i) => (
          <Press key={r.name} onPress={() => goTo(r.go)} style={styles.usageRow}>
            <Text style={styles.usageName}>{i + 1}. {r.name}</Text>
            <Text style={styles.usageTime}>{fmtMins(r.time)}</Text>
          </Press>
        ))}
      </View>
      <TealButton label="Invite a partner →" onPress={() => goTo(4)} style={{ marginTop: 16 }} />
    </RefreshScroll>
  );
};

export const Screen8RefereeAlert: React.FC = () => {
  const { showToast, state, goTo } = useMomi();
  const { rows, used, limit, left } = useToday();
  const name = state.answers.name || 'Your';
  const lines = rows.map((r) => `${r.label}: ${fmtMins(r.minutes)} · ${used ? Math.round((r.minutes / used) * 100) : 0}%`);
  const send = () => {
    if (!state.refereeEmail) { showToast('Add your referee’s email'); return goTo(4); }
    email(state.refereeEmail, `${name}'s screen time today`, `${fmtMins(used)} of ${fmtMins(limit)}\n${lines.join('\n')}`).catch(() => showToast('No email app found'));
  };
  return (
    <RefreshScroll style={styles.scroll} contentContainerStyle={styles.scrollPad} header={<Header back={5} title={`${name}'s progress`} />}>
      <AmbientBlobs />
      <Text style={styles.subtitle}>{new Date().toLocaleDateString('en', { weekday: 'short', month: 'short', day: 'numeric' })}</Text>
      <View style={left <= 0 ? styles.redBanner : styles.greenBanner}>
        <Text style={left <= 0 ? styles.redTitle : styles.greenBannerTitle}>{left <= 0 ? '! Limit reached' : 'Within the limit'}</Text>
        <Text style={left <= 0 ? styles.redSub : styles.cardDesc}>{fmtMins(used)} · Limit: {fmtMins(limit)}</Text>
      </View>
      <View style={styles.glassCard}>
        <Text style={styles.cardTitle}>App Usage</Text>
        {lines.map((l) => <Text key={l} style={styles.cardDesc}>{l}</Text>)}
      </View>
      <TealButton label="Send reminder" onPress={send} style={{ marginTop: 18 }} />
    </RefreshScroll>
  );
};

export const Screen9Progress: React.FC = () => {
  const { state } = useMomi();
  const week = useWeek();
  const one = state.apps.find((a) => a.pkg === state.focus);
  const days = week.days;
  const totals = one ? days.map((d) => minutesOf(d, one.pkg)) : week.totals;
  const limit = one ? state.appLimits[one.pkg] ?? state.dailyLimitMinutes : state.dailyLimitMinutes;
  const everything = week.totals.reduce((a, b) => a + b, 0);
  const top = Math.max(limit, ...totals, 1);
  // Oldest first, today in orange
  const bars = [6, 5, 4, 3, 2, 1, 0].map((ago) => ({
    d: new Date(Date.now() - ago * DAY).toLocaleDateString('en', { weekday: 'short' }),
    h: ((totals[ago] || 0) / top) * 100,
    color: ago ? COLORS.teal : COLORS.orangeShades,
  }));
  const usual = Number(state.answers.hours || 4) * 60;
  const saved = totals.filter((t) => t > 0).reduce((n, t) => n + Math.max(0, usual - t), 0);
  const all = totals.reduce((a, b) => a + b, 0);
  const share = state.apps.map((a) => `${a.label} ${all ? Math.round((days.reduce((n, d) => n + minutesOf(d, a.pkg), 0) / all) * 100) : 0}%`).join(' • ');

  return (
    <RefreshScroll style={styles.scroll} contentContainerStyle={styles.scrollPad} header={<Header back={5} title={one ? `${one.label} this week` : 'Your week in focus'} />}>
      <AmbientBlobs />
      <View style={styles.glassCard}>
        <Text style={styles.cardTitle}>This week</Text>
        <WeekDots app={one?.pkg ?? null} />
      </View>
      <HabitTracker key={one?.pkg ?? 'all'} only={one?.pkg} />
      <View style={styles.chartCard}>
        <AnimatedBars bars={bars} />
      </View>
      <View style={styles.greenBanner}>
        <Text style={styles.greenBannerTitle}>{one ? `${fmtMins(all)} on ${one.label} this week` : `🏆 ${fmtMins(saved)} saved this week`}</Text>
      </View>
      <View style={styles.glassCard}>
        <Text style={styles.cardTitle}>{one ? `${one.label} in numbers` : 'App Breakdown'}</Text>
        <Text style={styles.cardDesc}>{one ? `Today ${fmtMins(totals[0] || 0)} of ${fmtMins(limit)} • Daily average ${fmtMins(Math.round(all / Math.max(1, totals.filter((t) => t > 0).length)))} • ${everything ? Math.round((all / everything) * 100) : 0}% of your tracked time` : share}</Text>
      </View>
      <View style={styles.greenBanner}>
        <CoachText key={one?.pkg ?? 'all'} about="week" pkg={one?.pkg} style={styles.greenBannerTitle} />
      </View>
    </RefreshScroll>
  );
};

export const Screen10Community: React.FC = () => {
  const { goTo } = useMomi();
  const { under } = useWeek();
  return (
    <RefreshScroll style={styles.scroll} contentContainerStyle={styles.scrollPad} header={<Header back={5} title="Accountability circle" />}>
      <AmbientBlobs />
      <Text style={styles.subtitle}>Join a community, take on challenges and grow together.</Text>
      <Press onPress={() => goTo(7)} style={styles.glassCard}>
        <View style={styles.squadRow}>
          <MomiGrid moods={['happy', 'hi', 'wow']} cols={3} width={306} cell={96} />
        </View>
        <Text style={styles.cardTitle}>Momi Squad</Text>
        <Text style={styles.cardDesc}>Online circles are coming soon ›</Text>
      </Press>
      <Press onPress={() => goTo(7)} style={styles.lavenderCard}>
        <Text style={styles.cardTitle}>⭐ 7-Day Focus</Text>
        <Text style={styles.cardDesc}>{under} of the last 7 days under your limit ›</Text>
      </Press>
      <View style={styles.trioRow}>
        <MomiGrid moods={['great', 'clap', 'happy']} cols={3} width={350} cell={110} />
      </View>
    </RefreshScroll>
  );
};

const INK = '#0C1A4B';
const SOFT = '#35436C';
// The first three onboarding screens, measured from the design
const look = StyleSheet.create({
  email: { flexDirection: 'row', alignItems: 'center', gap: 12, height: 62, borderRadius: 22, borderWidth: 1.5, borderColor: '#DDEFF5', backgroundColor: '#FFFFFF', paddingHorizontal: 18, marginTop: 14, boxShadow: '0px 6px 16px rgba(20,150,170,0.06)' },
  emailInput: { flex: 1, height: 58, fontSize: 16, fontWeight: '500', color: INK },
  relLabel: { fontSize: 18, fontWeight: '700', color: INK, marginTop: 6, marginBottom: 12 },
  rels: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  rel: { width: 169, height: 62, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, borderRadius: 22, borderWidth: 2, borderColor: '#E6F2F8', backgroundColor: '#FFFFFF' },
  relOn: { borderColor: '#14CFE0', backgroundColor: '#E4FAFD' },
  relText: { fontSize: 17, fontWeight: '700', color: INK },
  hint: { fontSize: 13, fontWeight: '600', color: SOFT, textAlign: 'center' },
  note: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 14, marginTop: 20 },
  noteText: { fontSize: 16, lineHeight: 23, fontWeight: '500', color: SOFT },
  sky: { position: 'absolute', top: 0, left: 0, right: 0, height: 420 },
  logo: { alignItems: 'center', paddingTop: 30 },
  hero: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', marginHorizontal: -20, minHeight: 250 },
  headline: { fontSize: 42, lineHeight: 48, fontWeight: '900', letterSpacing: -0.8, color: INK, textAlign: 'center' },
  pitch: { fontSize: 19, lineHeight: 29, fontWeight: '600', color: SOFT, textAlign: 'center', marginTop: 14 },
  welcomeFooter: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 48, gap: 14 },
  logIn: { height: 60, paddingVertical: 0, borderColor: '#E1F5F9', borderWidth: 2, boxShadow: '0px 6px 16px rgba(20,150,170,0.08)' },
  footer: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 62 },
  topRow: { paddingTop: 16, minHeight: 56, paddingHorizontal: 16 },
  skip: { color: '#08AFC0', fontWeight: '700', fontSize: 20, paddingHorizontal: 6 },
  title: { fontSize: 29, lineHeight: 38, fontWeight: '800', letterSpacing: -0.5, color: INK, textAlign: 'center' },
  sub: { fontSize: 18, lineHeight: 27, fontWeight: '500', color: SOFT, textAlign: 'center', marginTop: 8 },
  mode: { flexDirection: 'row', alignItems: 'center', gap: 13, minHeight: 142, padding: 9, paddingRight: 16, borderRadius: 24, borderWidth: 2, borderColor: '#E6F7FB', backgroundColor: '#FFFFFF', boxShadow: '0px 8px 20px rgba(20,150,170,0.07)' },
  modeOn: { borderColor: '#14CFE0', backgroundColor: '#F5FEFF' },
  tile: { width: 128, height: 122, borderRadius: 18, alignItems: 'center', justifyContent: 'flex-end', overflow: 'hidden' },
  modeTitle: { fontSize: 19, fontWeight: '800', color: INK },
  modeDesc: { fontSize: 14.5, lineHeight: 21, fontWeight: '500', color: SOFT, marginTop: 8 },
  badge: { position: 'absolute', top: 10, right: 10 },
  duo: { width: 128, height: 112 },
  duoLeft: { position: 'absolute', left: -16, bottom: 0 },
  duoRight: { position: 'absolute', right: -15, bottom: 0 },
  apps: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 16, marginTop: 14 },
  appCol: { width: 102, alignItems: 'center', gap: 10 },
  appTile: { width: 102, height: 98, borderRadius: 22, backgroundColor: '#F1FAFD', alignItems: 'center', justifyContent: 'center' },
  appName: { fontSize: 16, fontWeight: '700', color: INK },
  appCheck: { position: 'absolute', top: -8, right: -5 },
  addMore: { height: 60, borderRadius: 24, backgroundColor: '#F2F6F8', alignItems: 'center', justifyContent: 'center', marginTop: 4, marginHorizontal: 6 },
  addMoreText: { fontSize: 18, fontWeight: '700', color: INK },
});

export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F4FCFC' },
  scroll: { flex: 1, backgroundColor: '#F4FCFC' },
  scrollPad: { paddingHorizontal: 20, paddingBottom: 32, gap: 14 },
  centerTop: { alignItems: 'center', paddingTop: 12 },
  heroWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  px24: { paddingHorizontal: 24 },
  px28: { paddingHorizontal: 28, paddingBottom: 16 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 8 },
  skip: { color: COLORS.teal, fontWeight: '800', fontSize: 15 },
  titleLg: { fontSize: 32, fontWeight: '900', color: COLORS.navy, textAlign: 'center', lineHeight: 36 },
  titleMd: { fontSize: 24, fontWeight: '900', color: COLORS.navy, textAlign: 'center', marginTop: 8 },
  subtitle: { fontSize: 14, fontWeight: '600', color: COLORS.slate, textAlign: 'center', marginTop: 6 },
  gap12: { paddingHorizontal: 20, gap: 12, marginTop: 16 },
  modeCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: 'rgba(255,255,255,0.92)', borderRadius: 22, borderWidth: 2, borderColor: '#EAF3F5', padding: 12 },
  modeCardActive: { borderColor: COLORS.teal, backgroundColor: '#EFFBFB' },
  cardTitle: { fontSize: 16, fontWeight: '900', color: COLORS.navy },
  cardDesc: { fontSize: 13, fontWeight: '600', color: COLORS.slate, marginTop: 2 },
  appsRow: { flexDirection: 'row', justifyContent: 'space-around', paddingHorizontal: 24, marginTop: 20 },
  appCol: { alignItems: 'center', gap: 8 },
  appRing: { padding: 6, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.6)' },
  appRingActive: { backgroundColor: '#FFFFFF', borderWidth: 2, borderColor: COLORS.teal },
  appLabel: { fontSize: 12, fontWeight: '700', color: COLORS.navy },
  addMore: { alignSelf: 'center', marginTop: 14, paddingHorizontal: 20, paddingVertical: 8, borderRadius: 999, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#DCECEF' },
  addMoreText: { fontWeight: '800', color: COLORS.navy, fontSize: 13 },
  glassCard: { backgroundColor: 'rgba(255,255,255,0.88)', borderRadius: 22, borderWidth: 1.5, borderColor: '#E8F3F5', padding: 16, gap: 8 },
  limitCaption: { textAlign: 'center', fontWeight: '700', color: COLORS.slate },
  stepperRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 },
  stepBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#E6F7F7', alignItems: 'center', justifyContent: 'center' },
  stepText: { fontSize: 22, fontWeight: '800', color: COLORS.tealDark },
  limitValue: { fontSize: 30, fontWeight: '900', color: COLORS.navy },
  input: { backgroundColor: '#FFFFFF', borderRadius: 16, borderWidth: 1, borderColor: '#DCECEF', paddingHorizontal: 16, paddingVertical: 14, fontSize: 15, fontWeight: '600', color: COLORS.navy, marginTop: 18 },
  relLabel: { fontWeight: '800', color: COLORS.navy, marginTop: 18, marginBottom: 10 },
  relGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  relChip: { width: '48%', paddingVertical: 12, borderRadius: 999, backgroundColor: '#FFFFFF', borderWidth: 2, borderColor: '#E8F3F5', alignItems: 'center' },
  relChipActive: { borderColor: COLORS.teal, backgroundColor: '#E8FBFB' },
  relText: { fontWeight: '800', color: COLORS.navy },
  homeTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 },
  bellBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', top: -2, right: -2, width: 16, height: 16, borderRadius: 8, backgroundColor: COLORS.redFg, alignItems: 'center', justifyContent: 'center' },
  badgeText: { color: '#FFF', fontSize: 10, fontWeight: '900' },
  homeHeading: { fontSize: 22, fontWeight: '900', color: COLORS.navy },
  ringRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  ringWrap: { width: 144, height: 144, alignItems: 'center', justifyContent: 'center' },
  ringCenter: { position: 'absolute', alignItems: 'center' },
  ringMain: { fontSize: 22, fontWeight: '900', color: COLORS.navy },
  ringSub: { fontSize: 12, fontWeight: '700', color: COLORS.slate },
  usageRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8 },
  usageName: { fontSize: 14, fontWeight: '800', color: COLORS.navy },
  usageTime: { fontSize: 13, fontWeight: '800', color: COLORS.navy },
  greenBanner: { backgroundColor: COLORS.greenBg, borderRadius: 18, padding: 14, alignItems: 'center' },
  greenBannerTitle: { fontSize: 14, fontWeight: '900', color: '#14532D' },
  spotlight: { alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 24, padding: 16, borderWidth: 2, borderColor: '#A5F3FC' },
  badgePill: { marginTop: 6, color: COLORS.tealDark, fontWeight: '800', fontSize: 12 },
  crewGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10 },
  crewCell: { width: '31%', aspectRatio: 1, backgroundColor: '#FFFFFF', borderRadius: 18, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#EAF3F5' },
  streakTrack: { height: 10, borderRadius: 999, backgroundColor: '#FDECC8', overflow: 'hidden', marginTop: 6 },
  streakFill: { width: '76%', height: '100%', backgroundColor: COLORS.yellow },
  vsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', marginVertical: 6 },
  vsText: { fontSize: 24, fontWeight: '900', color: COLORS.navy },
  redBanner: { backgroundColor: COLORS.redBg, borderRadius: 18, padding: 16 },
  redTitle: { fontSize: 16, fontWeight: '900', color: '#DC2626' },
  redSub: { fontSize: 13, fontWeight: '700', color: '#7F1D1D', marginTop: 2 },
  chartCard: { backgroundColor: '#FFFFFF', borderRadius: 22, padding: 12, borderWidth: 1.5, borderColor: '#E8F3F5' },
  squadRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center' },
  lavenderCard: { backgroundColor: COLORS.lavenderBg, borderRadius: 20, padding: 16, gap: 4 },
  trioRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', marginTop: 6 },
});
