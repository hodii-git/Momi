import React, { useState } from 'react';
import { View, Text, TextInput, ScrollView, StyleSheet, Image, Modal } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Press, AnimatedBars } from '../components/Motion';
import { useUsage, knownId, KNOWN, email } from '../usage';
import { DAY } from '../store';
import { AppPicker } from './Flow';
import { useMomi, CREW_GRID, fmtMins } from '../context/MomiContext';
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
import { AppId, RelationshipType } from '../types';

const minutesOf = (day: Record<string, number> = {}, pkg: string) => {
  const id = knownId(pkg);
  return (id ? KNOWN[id] : [pkg]).reduce((n, p) => n + (day[p] || 0), 0);
};

function useWeek() {
  const { state } = useMomi();
  const days = useUsage();
  const totals = days.map((d) => state.apps.reduce((n, a) => n + minutesOf(d, a.pkg), 0));
  // Finished days since joining; a day with no records does not count
  const joined = state.trialStart ? Math.floor((Date.now() - state.trialStart) / DAY) : 0;
  const past = totals.slice(1, joined + 1);
  const broke = past.findIndex((t) => t === 0 || t > state.dailyLimitMinutes);
  return { days, totals, streak: broke < 0 ? past.length : broke, under: totals.filter((t) => t > 0 && t <= state.dailyLimitMinutes).length };
}

function useToday() {
  const { state } = useMomi();
  const days = useUsage();
  const rows = state.apps.map((a) => ({ ...a, minutes: minutesOf(days[0], a.pkg) }));
  const used = rows.reduce((n, r) => n + r.minutes, 0);
  return { rows, used, limit: state.dailyLimitMinutes, left: state.dailyLimitMinutes - used };
}

const Icon: React.FC<{ app: { pkg: string; icon?: string }; size: number }> = ({ app, size }) => {
  const id = knownId(app.pkg);
  return id ? <AppIcon type={id} size={size} /> : <Image source={{ uri: app.icon }} style={{ width: size, height: size }} />;
};

export const Screen1Welcome: React.FC = () => {
  const { goTo, state, set, showToast } = useMomi();
  const signUp = () => { set({ question: 0 }); goTo(11); };
  return (
    <View style={styles.screen}>
      <AmbientBlobs />
      <View style={styles.centerTop}>
        <MomiLogo fontSize={38} />
      </View>
      <View style={styles.heroWrap}>
        <CharacterAvatar type="mamaMomi" size={240} cloudHalo showPhone />
      </View>
      <View style={styles.px28}>
        <Text style={styles.titleLg}>{'Make time\nyours again'}</Text>
        <Text style={styles.subtitle}>{'Track. Limit. Get help.\nBuild better habits.'}</Text>
        <TealButton label="Sign up →" onPress={signUp} style={{ marginTop: 22 }} />
        <OutlineButton label="Log in" onPress={() => { if (state.onboarded) goTo(5); else { showToast('No account on this phone yet. Let’s set one up.'); signUp(); } }} style={{ marginTop: 12 }} />
      </View>
      <CloudFooter />
    </View>
  );
};

export const Screen2Mode: React.FC = () => {
  const { state, setSelectedMode, goTo, cheer } = useMomi();
  const next = () => cheer(state.selectedMode === 'own' ? `Solo mission, ${state.answers.name}. I believe in you.` : state.selectedMode === 'together' ? `Teamwork, ${state.answers.name}! Better together.` : `Smart, ${state.answers.name}. A referee keeps it honest.`, state.selectedMode === 'referee' ? 'refereeBear' : 'mamaMomi', () => goTo(3));
  const modes: { id: 'own' | 'together' | 'referee'; title: string; desc: string; char: CharacterType }[] = [
    { id: 'own', title: 'On my own', desc: 'Set limits and track progress.', char: 'mamaMomi' },
    { id: 'together', title: 'Together', desc: 'Compete and support each other.', char: 'togetherDuo' },
    { id: 'referee', title: 'With a referee', desc: 'Let someone you trust keep you accountable.', char: 'refereeBear' },
  ];

  return (
    <View style={styles.screen}>
      <AmbientBlobs />
      <View style={styles.topRow}>
        <BackButton fallback={1} />
        <Press onPress={() => goTo(3)}>
          <Text style={styles.skip}>skip</Text>
        </Press>
      </View>
      <Text style={styles.titleMd}>{'How do you want\nto make a change?'}</Text>
      <Text style={styles.subtitle}>Pick what works for you:</Text>
      <View style={styles.gap12}>
        {modes.map((m) => {
          const active = state.selectedMode === m.id;
          return (
            <Press
              key={m.id}
              onPress={() => setSelectedMode(m.id)}
              style={[styles.modeCard, active && styles.modeCardActive]}
              activeOpacity={0.85}
            >
              <CharacterAvatar type={m.char} size={78} showPhone={false} interactive={false} />
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>{m.title}</Text>
                <Text style={styles.cardDesc}>{m.desc}</Text>
              </View>
            </Press>
          );
        })}
      </View>
      <View style={styles.px24}>
        <TealButton label="Continue →" onPress={next} style={{ marginTop: 18 }} />
      </View>
      <CloudFooter />
    </View>
  );
};

export const Screen3Limits: React.FC = () => {
  const { state, toggleApp, stepDailyLimit, goTo, showToast, cheer } = useMomi();
  const [picking, setPicking] = useState(false);
  const next = () => {
    if (!state.apps.length) return showToast('Pick at least one app');
    cheer(`${fmtMins(state.dailyLimitMinutes)} a day it is, ${state.answers.name}. Look what that wins you.`, 'panda', () => goTo(15));
  };
  const apps: { id: AppId; name: string }[] = [
    { id: 'tiktok', name: 'TikTok' },
    { id: 'instagram', name: 'Instagram' },
    { id: 'youtube', name: 'YouTube' },
  ];

  return (
    <View style={styles.screen}>
      <AmbientBlobs />
      <View style={styles.topRow}>
        <BackButton fallback={2} />
        <SplashDrops />
      </View>
      <Text style={styles.titleMd}>Set your limits</Text>
      <Text style={styles.subtitle}>{'Choose the apps you want\nto monitor and set a daily goal.'}</Text>
      <View style={styles.appsRow}>
        {apps.map((a) => {
          const on = state.selectedApps[a.id];
          return (
            <Press key={a.id} onPress={() => toggleApp(a.id)} style={styles.appCol}>
              <View style={[styles.appRing, on && styles.appRingActive]}>
                <AppIcon type={a.id} size={54} />
              </View>
              <Text style={styles.appLabel}>{a.name}</Text>
            </Press>
          );
        })}
      </View>
      <Press onPress={() => setPicking(true)} style={styles.addMore}>
        <Text style={styles.addMoreText}>{`+ Add more${state.apps.some((a) => !knownId(a.pkg)) ? ` (${state.apps.filter((a) => !knownId(a.pkg)).length} added)` : ''}`}</Text>
      </Press>
      <View style={styles.glassCard}>
        <Text style={styles.limitCaption}>Daily limit</Text>
        <View style={styles.stepperRow}>
          <Press onPress={() => stepDailyLimit(-15)} style={styles.stepBtn}>
            <Text style={styles.stepText}>−</Text>
          </Press>
          <Text style={styles.limitValue}>{fmtMins(state.dailyLimitMinutes)}</Text>
          <Press onPress={() => stepDailyLimit(15)} style={styles.stepBtn}>
            <Text style={styles.stepText}>+</Text>
          </Press>
        </View>
      </View>
      <View style={styles.px24}>
        <TealButton label="Next →" onPress={next} style={{ marginTop: 22 }} />
      </View>
      <CloudFooter />
      <Modal visible={picking} animationType="slide" onRequestClose={() => setPicking(false)}><AppPicker onDone={() => setPicking(false)} /></Modal>
    </View>
  );
};

export const Screen4Referee: React.FC = () => {
  const { state, setRefereeEmail, setRelationship, goTo, showToast, cheer } = useMomi();
  const invite = async () => {
    const to = state.refereeEmail.trim();
    if (to && !/^\S+@\S+\.\S+$/.test(to)) return showToast('That email doesn’t look right');
    if (to) await email(to, 'Be my MOMI referee', `Hi! I'm keeping my screen time under ${fmtMins(state.dailyLimitMinutes)} a day. Will you keep me honest?`).catch(() => showToast('No email app found'));
    if (state.onboarded) return goTo(5);
    cheer(to ? `Backup is on the way, ${state.answers.name}!` : `No referee yet, ${state.answers.name}. I'll keep watch.`, 'refereeBear', () => goTo(14));
  };
  const rels: RelationshipType[] = ['Friend', 'Parent', 'Partner', 'Other'];

  return (
    <View style={styles.screen}>
      <AmbientBlobs />
      <View style={styles.topRow}>
        <BackButton fallback={3} />
        <SplashDrops />
      </View>
      <Text style={styles.titleMd}>{'A little backup\nhelps'}</Text>
      <Text style={styles.subtitle}>{'Invite a friend, parent or anyone\nyou trust to be your referee.'}</Text>
      <View style={styles.px24}>
        <TextInput
          value={state.refereeEmail}
          onChangeText={setRefereeEmail}
          placeholder="Enter their email address"
          placeholderTextColor="#94A3B8"
          style={styles.input}
        />
        <Text style={styles.relLabel}>Relationship</Text>
        <View style={styles.relGrid}>
          {rels.map((r) => {
            const active = state.relationship === r;
            return (
              <Press
                key={r}
                onPress={() => setRelationship(r)}
                style={[styles.relChip, active && styles.relChipActive]}
              >
                <Text style={[styles.relText, active && { color: COLORS.tealDark }]}>{r}</Text>
              </Press>
            );
          })}
        </View>
        <TealButton
          label="Send Invitation →"
          onPress={invite}
          style={{ marginTop: 26 }}
        />
      </View>
      <CloudFooter />
    </View>
  );
};

export const Screen5Home: React.FC = () => {
  const { goTo, state } = useMomi();
  const { rows, used, limit, left } = useToday();
  const r = 56;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - Math.min(1, used / limit));

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollPad}>
      <AmbientBlobs />
      <View style={styles.homeTop}>
        <MomiLogo fontSize={28} />
        <Press onPress={() => goTo(8)} style={styles.bellBtn}>
          <Text style={{ fontSize: 16 }}>🔔</Text>
          {left <= 0 && <View style={styles.badge}><Text style={styles.badgeText}>1</Text></View>}
        </Press>
      </View>
      <Text style={styles.homeHeading}>{state.answers.name ? `${state.answers.name}, your day, your time ✨` : 'Your day, your time ✨'}</Text>
      <View style={styles.ringRow}>
        <View style={styles.ringWrap}>
          <Svg width={144} height={144} viewBox="0 0 144 144">
            <Circle cx={72} cy={72} r={r} stroke="#DFF3F4" strokeWidth={12} fill="none" />
            <Circle
              cx={72}
              cy={72}
              r={r}
              stroke={left > 0 ? COLORS.teal : COLORS.redFg}
              strokeWidth={12}
              fill="none"
              strokeDasharray={`${circ}`}
              strokeDashoffset={`${offset}`}
              strokeLinecap="round"
              transform="rotate(-90 72 72)"
            />
          </Svg>
          <View style={styles.ringCenter}>
            <Text style={styles.ringMain}>{fmtMins(used)}</Text>
            <Text style={styles.ringSub}>of {fmtMins(limit)}</Text>
          </View>
        </View>
        <CharacterAvatar type="mamaMomi" size={160} showPhone />
      </View>
      <View style={styles.glassCard}>
        <Text style={styles.cardTitle}>App Usage Today</Text>
        {rows.map((item) => (
          <Press key={item.pkg} onPress={() => goTo(9)} style={styles.usageRow}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Icon app={item} size={32} />
              <Text style={styles.usageName}>{item.label}</Text>
            </View>
            <Text style={styles.usageTime}>{fmtMins(item.minutes)} ›</Text>
          </Press>
        ))}
      </View>
      <View style={left > 0 ? styles.greenBanner : styles.redBanner}>
        <Text style={left > 0 ? styles.greenBannerTitle : styles.redTitle}>{left > 0 ? `${left}m remaining • You're on track!` : 'Limit reached. Your apps are blocked.'}</Text>
      </View>
      <TealButton label="View progress →" onPress={() => goTo(9)} style={{ marginTop: 14 }} />
    </ScrollView>
  );
};

export const Screen6Crew: React.FC = () => {
  const { state, setFeaturedCrewId, showToast } = useMomi();
  const { streak } = useWeek();
  const featured =
    state.featuredCrewId === 'mamaMomi'
      ? { id: 'mamaMomi' as CharacterType, name: 'Mama Momi', rarity: 'Rare' }
      : (CREW_GRID.find((c) => c.id === state.featuredCrewId) as any) || { id: 'mamaMomi', name: 'Mama Momi', rarity: 'Rare' };

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollPad}>
      <AmbientBlobs />
      <BackButton fallback={5} />
      <Text style={styles.titleMd}>Your character crew</Text>
      <Text style={styles.subtitle}>Collect, unlock and grow your crew!</Text>
      <View style={styles.spotlight}>
        <CharacterAvatar type={featured.id} size={120} showPhone={false} />
        <Text style={styles.cardTitle}>{featured.name}</Text>
        <Text style={styles.badgePill}>{featured.rarity} • Unlocked ✓</Text>
      </View>
      <View style={styles.crewGrid}>
        {CREW_GRID.map((c) => (
          <Press
            key={c.id}
            onPress={() => {
              if (!c.unlocked && streak < 6) {
                showToast('Stay under your limit 6 days running to unlock! 🔒');
                return;
              }
              setFeaturedCrewId(c.id);
            }}
            style={[styles.crewCell, state.featuredCrewId === c.id && styles.modeCardActive]}
          >
            <CharacterAvatar type={(c.id === 'locked' && streak >= 6 ? 'fox' : c.id) as CharacterType} size={74} showPhone={false} interactive={false} />
          </Press>
        ))}
      </View>
      <View style={styles.glassCard}>
        <Text style={styles.cardTitle}>🔥 {streak} Day Streak</Text>
        <View style={styles.streakTrack}>
          <View style={[styles.streakFill, { width: `${(Math.min(7, streak) / 7) * 100}%` }]} />
        </View>
      </View>
    </ScrollView>
  );
};

export const Screen7Leaderboard: React.FC = () => {
  const { goTo, state } = useMomi();
  const { totals } = useWeek();
  const usual = Number(state.answers.hours || 4) * 60;
  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollPad}>
      <AmbientBlobs />
      <BackButton fallback={10} />
      <Text style={styles.titleMd}>Less scroll, more life</Text>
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
    </ScrollView>
  );
};

export const Screen8RefereeAlert: React.FC = () => {
  const { showToast, state } = useMomi();
  const { rows, used, limit, left } = useToday();
  const name = state.answers.name || 'Your';
  const lines = rows.map((r) => `${r.label}: ${fmtMins(r.minutes)} · ${used ? Math.round((r.minutes / used) * 100) : 0}%`);
  const send = () => {
    if (!state.refereeEmail) return showToast('Add a referee email first');
    email(state.refereeEmail, `${name}'s screen time today`, `${fmtMins(used)} of ${fmtMins(limit)}\n${lines.join('\n')}`).catch(() => showToast('No email app found'));
  };
  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollPad}>
      <AmbientBlobs />
      <BackButton fallback={5} />
      <Text style={styles.titleMd}>{name}'s progress</Text>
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
    </ScrollView>
  );
};

export const Screen9Progress: React.FC = () => {
  const { state } = useMomi();
  const { days, totals } = useWeek();
  const top = Math.max(state.dailyLimitMinutes, ...totals, 1);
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
    <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollPad}>
      <AmbientBlobs />
      <BackButton fallback={5} />
      <Text style={styles.titleMd}>Your week in focus</Text>
      <View style={styles.chartCard}>
        <AnimatedBars bars={bars} />
      </View>
      <View style={styles.greenBanner}>
        <Text style={styles.greenBannerTitle}>🏆 {fmtMins(saved)} saved this week</Text>
      </View>
      <View style={styles.glassCard}>
        <Text style={styles.cardTitle}>App Breakdown</Text>
        <Text style={styles.cardDesc}>{share}</Text>
      </View>
      <View style={styles.greenBanner}>
        <Text style={styles.greenBannerTitle}>{totals[0] <= state.dailyLimitMinutes ? 'Great progress! 🎉' : 'Tomorrow is a fresh start 💪'}</Text>
      </View>
    </ScrollView>
  );
};

export const Screen10Community: React.FC = () => {
  const { goTo } = useMomi();
  const { under } = useWeek();
  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollPad}>
      <AmbientBlobs />
      <BackButton fallback={5} />
      <Text style={styles.titleMd}>{'Find your\naccountability circle'}</Text>
      <Text style={styles.subtitle}>Join a community, take on challenges and grow together.</Text>
      <Press onPress={() => goTo(7)} style={styles.glassCard}>
        <View style={styles.squadRow}>
          <CharacterAvatar type="panda" size={76} interactive={false} />
          <CharacterAvatar type="mamaMomi" size={92} showPhone={false} interactive={false} />
          <CharacterAvatar type="peacock" size={76} interactive={false} />
        </View>
        <Text style={styles.cardTitle}>Momi Squad</Text>
        <Text style={styles.cardDesc}>Online circles are coming soon ›</Text>
      </Press>
      <Press onPress={() => goTo(7)} style={styles.lavenderCard}>
        <Text style={styles.cardTitle}>⭐ 7-Day Focus</Text>
        <Text style={styles.cardDesc}>{under} of the last 7 days under your limit ›</Text>
      </Press>
      <View style={styles.trioRow}>
        <CharacterAvatar type="refereeBear" size={104} />
        <CharacterAvatar type="octopus" size={96} />
        <CharacterAvatar type="panda" size={104} />
      </View>
    </ScrollView>
  );
};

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
  glassCard: { marginHorizontal: 20, marginTop: 16, backgroundColor: 'rgba(255,255,255,0.88)', borderRadius: 22, borderWidth: 1.5, borderColor: '#E8F3F5', padding: 16, gap: 8 },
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
