// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
import React from 'react';
import { View, ScrollView, Share, Switch, StyleSheet } from 'react-native';
import * as Notifications from 'expo-notifications';
import { Text, TextInput } from '../components/Text';
import { useMomi, fmtMins } from '../context/MomiContext';
import { TealButton, OutlineButton, COLORS } from '../components/Common';
import { PICTURES, FRIEND_PICTURES, picture } from '../components/avatars';
import { Momi, MomiGrid } from '../components/Momi';
import { Press, Rise } from '../components/Motion';
import { Page } from '../components/Page';
import { RefreshScroll } from '../components/Refresh';
import { FormPage, useDraft } from '../components/Form';
import { Header, Bell } from '../components/Header';
import { Confirm, Ask } from '../components/Confirm';
import { PERMS, usePermissions, email } from '../usage';
import { DAY, trialEnd } from '../store';
import { AppList, QUESTIONS } from './Flow';
import { styles, useStreak } from './Screens';
import { StreakCard } from '../components/StreakCard';
import { useLimitEditor } from '../components/Limits';
import { RelationshipType } from '../types';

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
  const [confirm, setConfirm] = React.useState<Ask | null>(null);
  const logOut: Ask = { title: 'Log out?', body: 'Your data stays on this phone and your limits keep working.', action: 'Log out', run: () => { set({ history: [] }); goTo(1, false); } };
  const erase: Ask = {
    title: 'Erase everything?', body: 'Your profile, settings, streaks and history on this phone will be removed.', action: 'Continue',
    then: { title: 'This cannot be undone', body: 'There is no copy anywhere else.', action: 'Erase everything', word: 'ERASE', run: reset },
  };
  return (
    <RefreshScroll style={styles.scroll} contentContainerStyle={styles.scrollPad} header={<Header title="Your profile" back={5} right={<Bell />} />}>
      <Rise style={styles.spotlight}>
        <Momi mood={picture(state.featuredCrewId)} size={120} />
        <Text style={styles.cardTitle}>{state.answers.name || 'Your name'}</Text>
        <Text style={styles.badgePill}>{state.trialStart ? `Free trial: ${daysLeft(state.trialStart)} days left` : 'Not started yet'}</Text>
        <OutlineButton label="Edit profile" onPress={() => open('edit')} style={{ marginTop: 10, alignSelf: 'stretch' }} />
      </Rise>
      <StreakCard streak={streak} />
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
        <Row icon="👋" title="Log out" value="Back to the welcome screen" onPress={() => setConfirm(logOut)} />
        <Row icon="🗑️" title="Erase everything" danger onPress={() => setConfirm(erase)} />
      </Group>
      {confirm && <Confirm ask={confirm} onClose={() => setConfirm(null)} />}
    </RefreshScroll>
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

const wrap = (t: number) => (t + 1440) % 1440;
const EMAIL = /^\S+@\S+\.\S+$/;

function Questions({ keys, answers, change }: { keys: string[]; answers: Record<string, any>; change: (a: Record<string, any>) => void }) {
  return (
    <>
      {keys.map((key) => {
        const q = QUESTIONS.find((x) => x.key === key)!;
        const value = answers[key] ?? (q.multi ? [] : '');
        const answer = (v: any) => change({ ...answers, [key]: v });
        return (
          <View key={key} style={local.card}>
            <Text style={styles.cardTitle}>{q.title}</Text>
            {q.options ? (
              <Chips options={q.options} on={(o) => (q.multi ? value.includes(o) : value === o)}
                pick={(o) => answer(q.multi ? (value.includes(o) ? value.filter((x: string) => x !== o) : [...value, o]) : o)} />
            ) : (
              <TextInput value={value} onChangeText={(t) => answer(q.numeric ? t.replace(/\D/g, '') : t)} keyboardType={q.numeric ? 'number-pad' : 'default'}
                placeholder={q.placeholder} placeholderTextColor="#94A3B8" style={[styles.input, { marginTop: 0 }]} />
            )}
          </View>
        );
      })}
    </>
  );
}

/** Saves, says so, and returns to the profile. */
function useSaved() {
  const { set, goBack, showToast, guard } = useMomi();
  return (patch: Parameters<typeof set>[0], stay?: boolean) => {
    guard.current = null;
    set(patch);
    showToast('Saved ✓');
    if (!stay) goBack(6);
  };
}

function EditProfile() {
  const { state, showToast } = useMomi();
  const streak = useStreak();
  const done = useSaved();
  const [d, setD, dirty] = useDraft({ picture: picture(state.featuredCrewId), answers: state.answers });
  const age = Number(d.answers.age || 0);
  const valid = (d.answers.name === undefined || d.answers.name.trim().length > 1) && (!d.answers.age || (age >= 13 && age < 120));
  const locked = streak < 6;
  const [tab, setTab] = React.useState('Friends');
  const shown = tab === 'Friends' ? [...FRIEND_PICTURES, 'idle' as const] : PICTURES;
  const pick = (m: typeof d.picture) => (m === 'congrats' && locked ? showToast('Stay under your limit 6 days running to unlock! 🔒') : setD({ ...d, picture: m }));
  return (
    <FormPage title="Edit profile" dirty={dirty} valid={valid} onSave={(stay) => done({ featuredCrewId: d.picture, answers: d.answers }, stay)}>
      <View style={styles.spotlight}><Momi mood={d.picture} size={120} /><Text style={styles.cardTitle}>Choose your profile picture</Text></View>
      <View>
        <Chips options={['Friends', 'Momi']} on={(o) => o === tab} pick={setTab} />
        <View>
          <MomiGrid moods={shown} cols={3} width={350} cell={104} />
          <View style={local.cells}>
            {shown.map((m) => (
              <Press key={m} onPress={() => pick(m)} style={local.cell}>
                <View style={[local.ring, d.picture === m && local.ringOn]}>{m === 'congrats' && locked && <Text style={local.lock}>🔒</Text>}</View>
              </Press>
            ))}
          </View>
        </View>
      </View>
      <Questions keys={['name', 'age', 'gender', 'country', 'occupation']} answers={d.answers} change={(answers) => setD({ ...d, answers })} />
    </FormPage>
  );
}

function Habits() {
  const { state } = useMomi();
  const done = useSaved();
  const [answers, change, dirty] = useDraft(state.answers);
  return (
    <FormPage title="My habits" dirty={dirty} onSave={(stay) => done({ answers }, stay)}>
      <Questions keys={['hours', 'checks', 'hardness', 'times', 'goals']} answers={answers} change={change} />
    </FormPage>
  );
}

function Limits() {
  const { goBack, guard } = useMomi();
  const limits = useLimitEditor(() => goBack(6));
  return (
    <FormPage title="Time limits" dirty={limits.dirty} onSave={(stay) => { guard.current = null; limits.save(stay); }}>
      {limits.cards}
      {limits.popups}
    </FormPage>
  );
}

function Apps() {
  const { state, showToast } = useMomi();
  const done = useSaved();
  const [apps, setApps, dirty] = useDraft(state.apps);
  return (
    <FormPage title="Limited apps" scroll={false} dirty={dirty} valid={apps.length > 0} onSave={(stay) => done({ apps }, stay)}>
      <AppList value={apps} onChange={(next) => (next.length ? setApps(next) : showToast('Keep at least one app'))} />
    </FormPage>
  );
}

function Bedtime() {
  const { state } = useMomi();
  const done = useSaved();
  const [bed, setBed, dirty] = useDraft(state.bedtime);
  return (
    <FormPage title="Bedtime" dirty={dirty} onSave={(stay) => done({ bedtime: bed }, stay)}>
      <Toggle label="Block limited apps at night" value={bed.on} onChange={(on) => setBed({ ...bed, on })} />
      <Stepper label="Starts" value={clock(bed.start)} onStep={(d) => setBed({ ...bed, start: wrap(bed.start + d * 30) })} />
      <Stepper label="Ends" value={clock(bed.end)} onStep={(d) => setBed({ ...bed, end: wrap(bed.end + d * 30) })} />
    </FormPage>
  );
}

function Days() {
  const { state } = useMomi();
  const done = useSaved();
  const [off, setOff, dirty] = useDraft(state.offDays);
  return (
    <FormPage title="Days off" dirty={dirty} onSave={(stay) => done({ offDays: off }, stay)}>
      <Text style={styles.subtitle}>No daily limit on these days. Bedtime still applies.</Text>
      <Chips options={DAYS} on={(d) => off.includes(DAYS.indexOf(d))}
        pick={(d) => { const i = DAYS.indexOf(d); setOff(off.includes(i) ? off.filter((x) => x !== i) : [...off, i].sort()); }} />
    </FormPage>
  );
}

function Reminder() {
  const { state } = useMomi();
  const done = useSaved();
  const [r, setR, dirty] = useDraft(state.reminder);
  const save = async (stay?: boolean) => {
    done({ reminder: r }, stay);
    await Notifications.cancelScheduledNotificationAsync('daily');
    if (!r.on) return;
    await Notifications.scheduleNotificationAsync({
      identifier: 'daily',
      content: { title: 'MOMI', body: 'How did your screen time go today?' },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: Math.floor(r.time / 60), minute: r.time % 60 },
    });
  };
  return (
    <FormPage title="Daily reminder" dirty={dirty} onSave={save}>
      <Toggle label="Remind me every day" value={r.on} onChange={(on) => setR({ ...r, on })} />
      <Stepper label="Time" value={clock(r.time)} onStep={(d) => setR({ ...r, time: wrap(r.time + d * 30) })} />
    </FormPage>
  );
}

function Plan() {
  const { state } = useMomi();
  const done = useSaved();
  const [plan, setPlan, dirty] = useDraft(state.plan);
  return (
    <FormPage title="Subscription" dirty={dirty} onSave={(stay) => done({ plan }, stay)}>
      <View style={styles.greenBanner}><Text style={styles.greenBannerTitle}>{state.trialStart ? `Free trial: ${daysLeft(state.trialStart)} days left` : 'Free trial not started'}</Text></View>
      {([['Yearly', '$29.99 a year'], ['Monthly', '$4.99 a month']] as const).map(([name, price]) => (
        <Press key={name} onPress={() => setPlan(name)} style={[styles.modeCard, plan === name && styles.modeCardActive]}>
          <Text style={[styles.cardTitle, { flex: 1 }]}>{name}</Text><Text style={styles.cardDesc}>{price}</Text>
        </Press>
      ))}
      <Text style={styles.subtitle}>Payments are not switched on yet, so nothing is charged.</Text>
    </FormPage>
  );
}

function Referee() {
  const { state, set, showToast } = useMomi();
  const [d, setD, dirty] = useDraft({ email: state.refereeEmail, relationship: state.relationship });
  const to = d.email.trim();
  const [removing, setRemoving] = React.useState(false);
  const save = () => {
    set({ refereeEmail: to, relationship: d.relationship, selectedMode: to ? 'referee' : 'own' });
    setD({ ...d, email: to });
    showToast('Saved ✓');
  };
  return (
    <FormPage title="Referee" dirty={dirty} valid={!to || EMAIL.test(to)} onSave={save}>
      <TextInput value={d.email} onChangeText={(value) => setD({ ...d, email: value })} placeholder="Their email address" placeholderTextColor="#94A3B8"
        keyboardType="email-address" autoCapitalize="none" style={[styles.input, { marginTop: 0 }]} />
      <Chips options={['Friend', 'Parent', 'Partner', 'Other']} on={(o) => d.relationship === o} pick={(o) => setD({ ...d, relationship: o as RelationshipType })} />
      {!dirty && !!state.refereeEmail && (
        <>
          <OutlineButton label="Send invitation →" onPress={() => email(state.refereeEmail, 'Be my MOMI referee', `Will you keep me honest? My limit is ${fmtMins(state.dailyLimitMinutes)} a day.`).catch(() => showToast('No email app found'))} />
          <OutlineButton label="Remove referee" onPress={() => setRemoving(true)} />
          {removing && <Confirm onClose={() => setRemoving(false)} ask={{
            title: 'Remove your referee?', body: `${state.refereeEmail} will no longer be your referee.`, action: 'Continue',
            then: { title: 'Are you sure?', body: 'You will be keeping yourself honest on your own.', action: 'Remove referee', run: () => { set({ refereeEmail: '', selectedMode: 'own' }); setD({ ...d, email: '' }); showToast('Referee removed.'); } },
          }} />}
        </>
      )}
    </FormPage>
  );
}

/** Screens with nothing to save. */
function Info({ title, children }: { title: string; children: React.ReactNode }) {
  return <Page top={<Header title={title} back={6} />}>{children}</Page>;
}

export const Settings: React.FC = () => {
  const { state, set, showToast } = useMomi();
  const { perms, ask } = usePermissions();
  const paused = state.pausedUntil > Date.now();

  switch (state.page) {
    case 'edit': return <EditProfile />;
    case 'habits': return <Habits />;
    case 'limit': return <Limits />;
    case 'apps': return <Apps />;
    case 'bedtime': return <Bedtime />;
    case 'days': return <Days />;
    case 'reminder': return <Reminder />;
    case 'plan': return <Plan />;
    case 'referee': return <Referee />;
    case 'pause': return (
      <Info title="Pause blocking">
        <Text style={styles.subtitle}>{paused ? `Paused until ${new Date(state.pausedUntil).toLocaleString()}` : 'The stop screen is active.'}</Text>
        {([['15 minutes', 15], ['30 minutes', 30], ['1 hour', 60], ['Rest of today', 0]] as const).map(([label, mins]) => (
          <OutlineButton key={label} label={label} onPress={() => { set({ pausedUntil: mins ? Date.now() + mins * 60000 : new Date().setHours(24, 0, 0, 0) }); showToast('Blocking paused'); }} />
        ))}
        <TealButton label="Resume now" disabled={!paused} onPress={() => { set({ pausedUntil: 0 }); showToast('Blocking is back on'); }} />
      </Info>
    );
    case 'permissions': return (
      <Info title="Permissions">
        {PERMS.map(([k, title, why]) => (
          <Press key={k} onPress={() => ask(k)} style={[styles.modeCard, perms?.[k] && styles.modeCardActive]}>
            <View style={{ flex: 1 }}><Text style={styles.cardTitle}>{title}</Text><Text style={styles.cardDesc}>{why}</Text></View>
            <Text style={styles.skip}>{perms?.[k] ? '✓' : 'Allow'}</Text>
          </Press>
        ))}
      </Info>
    );
    case 'privacy': return (
      <Info title="Privacy and data">
        <View style={local.card}><Text style={styles.cardDesc}>Everything stays on this phone. Nothing is uploaded.</Text></View>
        <TealButton label="Export my data" onPress={() => Share.share({ message: JSON.stringify({ answers: state.answers, apps: state.apps.map((a) => a.label), dailyLimitMinutes: state.dailyLimitMinutes, refereeEmail: state.refereeEmail }, null, 2) })} />
      </Info>
    );
    default: return (
      <Info title="How MOMI works">
        {[['Limits', 'Time in your limited apps is added up. At your limit, a stop screen covers them.'], ['Streaks', 'Each finished day under your limit adds one.'], ['Referee', 'Reports open in your email app, and you press send.']].map(([t, d]) => (
          <View key={t} style={local.card}><Text style={styles.cardTitle}>{t}</Text><Text style={styles.cardDesc}>{d}</Text></View>
        ))}
      </Info>
    );
  }
};

const local = StyleSheet.create({
  card: { backgroundColor: 'rgba(255,255,255,0.88)', borderRadius: 22, borderWidth: 1.5, borderColor: '#E8F3F5', padding: 16, gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
  icon: { width: 36, height: 36, borderRadius: 12, backgroundColor: '#E6F7F7', alignItems: 'center', justifyContent: 'center' },
  toggle: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cells: { position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: '33.33%', height: 104, padding: 3 },
  ring: { flex: 1, borderRadius: 18, borderWidth: 2, borderColor: '#EAF3F5' },
  ringOn: { borderColor: COLORS.teal, borderWidth: 3 },
  lock: { position: 'absolute', right: 8, top: 6, fontSize: 16 },
});
