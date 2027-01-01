// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
import { PausePage } from '../components/PauseCard';
import { Ionicons } from '@expo/vector-icons';
import Usage from '../../modules/momi-usage';
import { EmptyState } from '../components/EmptyState';
import { PrivacyPage } from '../components/PrivacyPage';
import React from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { View, ScrollView, Share, Switch, StyleSheet, AppState } from 'react-native';
import * as Notifications from 'expo-notifications';
import { Text, TextInput } from '../components/Text';
import { useMomi, fmtMins, isReferee } from '../context/MomiContext';
import { TealButton, OutlineButton, COLORS } from '../components/Common';
import { PICTURES, FRIEND_PICTURES, picture } from '../components/avatars';
import { Momi, MomiGrid } from '../components/Momi';
import { Press, Rise } from '../components/Motion';
import { Page } from '../components/Page';
import { RefreshScroll } from '../components/Refresh';
import { FormPage, useDraft } from '../components/Form';
import { Consent } from './Consent';
import { Friends } from './Friends';
import { Header, Bell } from '../components/Header';
import { Confirm, Ask } from '../components/Confirm';
import { PERMS, usePermissions } from '../usage';
import { DAY, trialEnd, TRIAL_DAYS } from '../store';
import { Person, people, removePerson, shareInvite, updateProfile } from '../api';
import { AppList, QUESTIONS } from './Flow';
import { Seal } from '../components/Art';
import { styles, useStreak } from './Screens';
import { StreakCard } from '../components/StreakCard';
import { stats } from '../history';
import { AwardsCard } from '../components/Awards';
import { StoreRating } from '../components/StoreRating';
import { useLimitEditor } from '../components/Limits';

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
  const won = stats(state.log, null);
  const [confirm, setConfirm] = React.useState<Ask | null>(null);
  const logOut: Ask = { title: 'Log out?', body: 'Your limits keep working and nothing is deleted. Screen time already saved online stays there, and the app may still save new days.', action: 'Log out', run: () => { set({ history: [] }); goTo(1, false); } };
  const erase: Ask = {
    title: 'Erase everything?', body: 'Your profile, settings and history on this phone, and your online account with its saved days, will be removed. You need to be online.', action: 'Continue',
    then: { title: 'This cannot be undone', body: 'Deleted data cannot be brought back.', action: 'Erase everything', word: 'ERASE', run: reset },
  };
  return (
    <RefreshScroll style={styles.scroll} contentContainerStyle={styles.scrollPad} header={<Header title="Your profile" back={29} right={<Bell />} />}>
      <Rise style={styles.spotlight}>
        <Momi mood={picture(state.featuredCrewId)} size={120} />
        <Text style={styles.cardTitle}>{state.answers.name || 'Your name'}</Text>
        <Text style={styles.badgePill}>{state.trialStart ? `Free trial: ${daysLeft(state.trialStart)} days left` : 'Not started yet'}</Text>
        <OutlineButton label="Edit profile" onPress={() => open('edit')} style={{ marginTop: 10, alignSelf: 'stretch' }} />
      </Rise>
      <StreakCard streak={streak} share={{ kind: 'streak', streak, best: won.best, wins: won.wins, level: won.level }} />
      <AwardsCard />
      <StoreRating />
      <Group title="Screen time" delay={80}>
        <Row icon="⏱️" title="Time limits" value={`${fmtMins(state.dailyLimitMinutes)} total`} onPress={() => open('limit')} />
        <Row icon="📱" title="Limited apps" value={`${state.apps.length} chosen`} onPress={() => open('apps')} />
        <Row icon="🌐" title="Blocked websites" value={state.sites.length ? `${state.sites.length} blocked` : 'None yet'} onPress={() => open('sites')} />
        <Row icon="⏸️" title="Pause blocking" value={paused ? `Paused until ${new Date(state.pausedUntil).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : 'Off'} onPress={() => open('pause')} />
        <Row icon="🌙" title="Bedtime" value={state.bedtime.on ? `${clock(state.bedtime.start)} to ${clock(state.bedtime.end)}` : 'Off'} onPress={() => open('bedtime')} />
        <Row icon="🏖️" title="Days off" value={state.offDays.length ? state.offDays.map((d) => DAYS[d]).join(', ') : 'None'} onPress={() => open('days')} />
      </Group>
      <Group title="Account" delay={160}>
        <Row icon="💎" title="Subscription" value={`${state.plan} plan selected`} onPress={() => open('plan')} />
        <Row icon="🤝" title="Referee" value={state.invited ? 'Invite shared' : 'No one yet'} onPress={() => open('referee')} />
        <Row icon="👀" title="What you share" value="Leaderboards and Wall of Shame" onPress={() => open('sharing')} />
        <Row icon="🎯" title="My habits and goals" value="Your answers from sign up" onPress={() => open('habits')} />
      </Group>
      <Group title="App" delay={240}>
        <Row icon="🔔" title="Daily reminder" value={state.reminder.on ? clock(state.reminder.time) : 'Off'} onPress={() => open('reminder')} />
        <Row icon="🔐" title="Permissions" value="What Momi is allowed to do" onPress={() => open('permissions')} />
        <Row icon="🛡️" title="Privacy and my data" value="Export or erase" onPress={() => open('privacy')} />
        <Row icon="💬" title="Send feedback" value="Chat with us" onPress={() => goTo(27)} />
        <Row icon="❓" title="How Momi works" onPress={() => open('help')} />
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
              <TextInput value={value} onChangeText={(t) => answer(q.numeric ? t.replace(/\D/g, '') : t)} keyboardType={q.numeric ? 'number-pad' : 'default'} maxLength={q.numeric ? 3 : 30}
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

function PicturePicker({ value, onPick }: { value: ReturnType<typeof picture>; onPick: (m: ReturnType<typeof picture>) => void }) {
  const { showToast } = useMomi();
  const locked = useStreak() < 6;
  const [tab, setTab] = React.useState('Friends');
  const shown = tab === 'Friends' ? [...FRIEND_PICTURES, 'idle' as const] : PICTURES;
  const pick = (m: typeof value) => (m === 'congrats' && locked ? showToast('Stay under your limit 6 days running to unlock! 🔒') : onPick(m));
  return (
    <View>
      <Chips options={['Friends', 'Momi']} on={(o) => o === tab} pick={setTab} />
      <View>
        <MomiGrid moods={shown} cols={3} width={350} cell={104} />
        <View style={local.cells}>
          {shown.map((m) => (
            <Press key={m} onPress={() => pick(m)} style={local.cell}>
              <View style={[local.ring, value === m && local.ringOn]}>{m === 'congrats' && locked && <Text style={local.lock}>🔒</Text>}</View>
            </Press>
          ))}
        </View>
      </View>
    </View>
  );
}

/** A referee's Profile tab: nothing about limits or blocking, which they do not have. */
function RefereeProfile() {
  const { state, set, goTo, reset, showToast } = useMomi();
  const [name, setName] = React.useState(String(state.answers.name || ''));
  const [face, setFace] = React.useState(picture(state.featuredCrewId));
  const [list, setList] = React.useState<Person[]>([]);
  const [removing, setRemoving] = React.useState<Person | null>(null);
  const [erasing, setErasing] = React.useState(false);
  const [policy, setPolicy] = React.useState(false);
  const load = React.useCallback(() => { people().then((all) => setList(all.filter((p) => p.side === 'watching'))).catch((e: Error) => showToast(e.message)); }, [showToast]);
  React.useEffect(load, [load]);
  if (policy) return <PrivacyPage onClose={() => setPolicy(false)} />;
  const save = () => {
    set({ answers: { ...state.answers, name: name.trim() }, featuredCrewId: face });
    updateProfile(name, face).then(() => showToast('Saved ✓')).catch((e: Error) => showToast(e.message));
  };
  const remove = (p: Person) => removePerson(p.id).then(() => { showToast('Removed.'); load(); }).catch((e: Error) => showToast(e.message));
  return (
    <Page top={<Header title="Profile" back={21} />}>
      <View style={styles.spotlight}><Momi mood={face} size={120} /><Text style={styles.cardTitle}>You are a referee</Text></View>
      <TextInput value={name} onChangeText={setName} placeholder="Your name" accessibilityLabel="Your name" maxLength={30} style={local.name} />
      <PicturePicker value={face} onPick={setFace} />
      <TealButton label="Save" disabled={name.trim().length < 2} onPress={save} />
      {list.map((p) => (
        <View key={p.id} style={local.card}>
          <Text style={styles.cardTitle}>{p.name || 'Your person'}</Text>
          <OutlineButton label="Stop watching" onPress={() => setRemoving(p)} />
        </View>
      ))}
      <OutlineButton label="Track my own screen time" onPress={() => { set({ role: 'user', refereeDone: false, watching: true, question: 0 }); goTo(11); }} />
      <OutlineButton label="Feedback" onPress={() => goTo(27)} />
      <OutlineButton label="Read the privacy policy" onPress={() => setPolicy(true)} />
      <OutlineButton label="Erase everything" onPress={() => setErasing(true)} />
      {removing && <Confirm onClose={() => setRemoving(null)} ask={{ title: `Stop watching ${removing.name || 'them'}?`, body: 'You will no longer see their progress.', action: 'Stop watching', run: () => remove(removing) }} />}
      {erasing && <Confirm onClose={() => setErasing(false)} ask={{ title: 'Erase everything?', body: 'Your profile and your online account, with its links, will be removed. You need to be online.', action: 'Continue', then: { title: 'This cannot be undone', body: 'Deleted data cannot be brought back.', action: 'Erase everything', word: 'ERASE', run: reset } }} />}
    </Page>
  );
}

function EditProfile() {
  const { state } = useMomi();
  const done = useSaved();
  const [d, setD, dirty] = useDraft({ picture: picture(state.featuredCrewId), answers: state.answers });
  const age = Number(d.answers.age || 0);
  const valid = (d.answers.name === undefined || d.answers.name.trim().length > 1) && (!d.answers.age || (age >= 13 && age < 120));
  return (
    <FormPage title="Edit profile" dirty={dirty} valid={valid} onSave={(stay) => done({ featuredCrewId: d.picture, answers: d.answers }, stay)}>
      <View style={styles.spotlight}><Momi mood={d.picture} size={120} /><Text style={styles.cardTitle}>Choose your profile picture</Text></View>
      <PicturePicker value={d.picture} onPick={(picture) => setD({ ...d, picture })} />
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

/** Picking apps and giving them time, on one screen. The Time limits screen still does the same on its own. */
function Apps() {
  const { state, showToast } = useMomi();
  const done = useSaved();
  const [d, setD, dirty] = useDraft({ apps: state.apps, appLimits: state.appLimits, dailyLimitMinutes: state.dailyLimitMinutes });
  const chosen = Object.fromEntries(Object.entries(d.appLimits).filter(([pkg]) => d.apps.some((a) => a.pkg === pkg)));
  const sum = Object.values(chosen).reduce((a, b) => a + b, 0);
  // The total is never less than what the apps add up to
  const total = Math.max(d.dailyLimitMinutes, sum);
  const stepTotal = (by: number) => {
    const next = Math.max(15, Math.min(720, total + by * 15));
    if (next < sum) return showToast('Lower an app first');
    setD({ ...d, dailyLimitMinutes: next });
  };
  const stepApp = (pkg: string, by: number) => {
    const limits = { ...d.appLimits };
    const value = limits[pkg] === undefined ? (by > 0 ? 30 : 0) : limits[pkg] + by * 15;
    if (value < 15) delete limits[pkg]; else limits[pkg] = Math.min(720, value);
    setD({ ...d, appLimits: limits });
  };
  const time = (label: string, value: string, step: (by: number) => void) => (
    <View style={local.time}>
      <Text style={local.timeLabel}>{label}</Text>
      <Press accessibilityLabel={`Less time, ${label}`} onPress={() => step(-1)} style={local.timeBtn}><Text style={local.timeSign}>−</Text></Press>
      <Text style={local.timeValue}>{value}</Text>
      <Press accessibilityLabel={`More time, ${label}`} onPress={() => step(1)} style={local.timeBtn}><Text style={local.timeSign}>+</Text></Press>
    </View>
  );
  return (
    <FormPage title="Limited apps" scroll={false} dirty={dirty} valid={d.apps.length > 0} onSave={(stay) => done({ apps: d.apps, appLimits: chosen, dailyLimitMinutes: total }, stay)}>
      {time('Total a day', fmtMins(total), stepTotal)}
      <AppList value={d.apps} onChange={(next) => (next.length ? setD({ ...d, apps: next }) : showToast('Keep at least one app'))}
        extra={(a) => time('Time a day', d.appLimits[a.pkg] ? fmtMins(d.appLimits[a.pkg]) : 'Shared', (by) => stepApp(a.pkg, by))} />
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
      content: { title: 'Momi', body: 'How did your screen time go today?' },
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

const PLANS = [
  { name: 'Yearly', icon: '🏆', tile: '#FFF1D6', sub: '$2.50 a month', price: '$29.99' },
  { name: 'Monthly', icon: '📅', tile: '#E1F8FB', sub: 'Billed monthly', price: '$4.99' },
] as const;

/** Managing the subscription: how much of the free week is left and which plan follows it. */
function Plan() {
  const { state, set, showToast } = useMomi();
  const started = !!state.trialStart;
  const start = state.trialStart || Date.now();
  const left = started ? Math.min(TRIAL_DAYS, daysLeft(start)) : TRIAL_DAYS;
  const today = started ? Math.min(TRIAL_DAYS, TRIAL_DAYS - left + 1) : 0;
  const date = (offset: number, options: Intl.DateTimeFormatOptions) => new Date(start + offset * DAY).toLocaleDateString('en', options);
  const pick = (plan: 'Yearly' | 'Monthly') => {
    if (plan === state.plan) return;
    set({ plan });
    showToast('Saved');
  };
  return (
    <Page plain top={<Header title="Subscription" back={6} />}>
      <LinearGradient colors={['#FAFEFF', '#D6F7FA', '#E4FAFC', '#FAFEFF']} locations={[0, 0.38, 0.72, 1]} style={local.sky} pointerEvents="none" />
      <Rise>
        <View style={local.top}>
          <Momi mood="happy" size={198} />
          <Text style={local.days}>{left === 1 ? '1 free day left' : `${left} free days left`}</Text>
          <View style={local.chip}><View style={local.dot} /><Text style={local.chipText}>{started ? 'Free trial is active' : 'Free trial not started'}</Text></View>
        </View>
      </Rise>
      <View style={local.bar} accessibilityLabel={`${left} of ${TRIAL_DAYS} days left`}>
        <View style={[local.barFill, { width: `${(left / TRIAL_DAYS) * 100}%` }]} />
      </View>
      <View style={local.weekCard}>
        <Text style={local.weekTitle}>Your free week</Text>
        <View style={local.week}>
          {Array.from({ length: TRIAL_DAYS }, (_, i) => {
            const day = i + 1;
            const now = day === today;
            return (
              <View key={day} style={local.day}>
                {day < today ? <Seal lost={false} size={36} /> : (
                  <View style={[local.token, now && local.tokenNow, !now && day === TRIAL_DAYS && local.tokenGift]}>
                    {now && <LinearGradient colors={['#FFB23E', '#FF7A2F']} style={local.tokenFill} />}
                    <Text style={[local.tokenText, now && local.tokenTextNow]}>{!now && day === TRIAL_DAYS ? '🎁' : day}</Text>
                  </View>
                )}
                <Text numberOfLines={1} style={[local.dayLabel, now && local.dayLabelNow]}>{now ? 'Today' : date(i, { weekday: 'short' })}</Text>
              </View>
            );
          })}
        </View>
        <View style={local.note}>
          <Text style={local.noteText}>
            {started
              ? `🔔 We remind you on ${date(TRIAL_DAYS - 1, { weekday: 'long' })}. It ends ${date(TRIAL_DAYS, { weekday: 'long', month: 'short', day: 'numeric' })}.`
              : '🔔 Your 7 free days start when you do.'}
          </Text>
        </View>
      </View>
      <View style={local.weekCard}>
        <Text style={local.weekTitle}>After your free week</Text>
        {PLANS.map((p) => {
          const on = state.plan === p.name;
          return (
            <Press key={p.name} onPress={() => pick(p.name)}>
              <View style={[local.planRow, on && local.planRowOn]} accessibilityState={{ selected: on }}>
                <View style={[local.planTile, { backgroundColor: p.tile }]}><Text style={local.planIcon}>{p.icon}</Text></View>
                <View style={{ flex: 1 }}>
                  <Text style={local.planName}>{p.name}</Text>
                  <Text style={local.planSub}>{p.sub}</Text>
                </View>
                <Text style={local.planName}>{p.price}</Text>
                <View style={[local.check, on && local.checkOn]}>{on && <Text style={local.checkText}>✓</Text>}</View>
              </View>
            </Press>
          );
        })}
      </View>
      <View style={local.free}>
        <View style={local.leaf}><Text style={local.leafText}>🍃</Text></View>
        <View style={{ flex: 1 }}>
          <Text style={local.freeTitle}>You pay nothing today</Text>
          <Text style={local.freeSub}>No card added. No automatic charge.</Text>
        </View>
      </View>
    </Page>
  );
}

function Referee() {
  const { state, set, showToast } = useMomi();
  const [list, setList] = React.useState<Person[]>([]);
  const [removing, setRemoving] = React.useState<Person | null>(null);
  const load = React.useCallback(() => { people().then((all) => setList(all.filter((p) => p.side === 'watcher'))).catch((e: Error) => showToast(e.message)); }, [showToast]);
  // Reloads on coming back from the share sheet or WhatsApp, so someone who just joined shows up
  React.useEffect(() => {
    load();
    const sub = AppState.addEventListener('change', (next) => { if (next === 'active') load(); });
    return () => sub.remove();
  }, [load]);
  const share = async () => {
    try {
      if (await shareInvite('referee', String(state.answers.name || ''))) set({ invited: true, selectedMode: 'referee' });
    } catch (e) {
      showToast((e as Error).message || 'Could not open sharing');
    }
  };
  const remove = (p: Person) => removePerson(p.id).then(() => {
    // With the last one gone, Momi goes back to saying there is no referee
    if (list.length === 1) set({ invited: false });
    showToast('Removed.');
    load();
  }).catch((e: Error) => showToast(e.message));
  return (
    <Info title={list.length > 1 ? 'Referees' : 'Referee'}>
      <TealButton label={list.length ? 'Invite another referee →' : 'Share invite link →'} onPress={share} />
      {list.map((p) => (
        <View key={p.id} style={local.card}>
          <Text style={styles.cardTitle}>{p.name || 'Your referee'}</Text>
          <OutlineButton label="Remove" onPress={() => setRemoving(p)} />
        </View>
      ))}
      {!list.length && <EmptyState title="No referee yet" text="Each link works for one person." mood="bear.hi" />}
      {removing && <Confirm onClose={() => setRemoving(null)} ask={{ title: `Remove ${removing.name || 'your referee'}?`, body: 'They will no longer see your progress.', action: 'Remove', run: () => remove(removing) }} />}
    </Info>
  );
}

/** Screens with nothing to save. */
/** Blocked for as long as they are on the list, unless blocking is paused. Never asked about during sign-up. */
function Websites() {
  const { state, set, showToast } = useMomi();
  const [text, setText] = React.useState('');
  const [ready, setReady] = React.useState(() => !!Usage.sitesReady?.());
  React.useEffect(() => {
    const sub = AppState.addEventListener('change', (a) => a === 'active' && setReady(!!Usage.sitesReady?.()));
    return () => sub.remove();
  }, []);
  const add = () => {
    const site = text.trim().toLowerCase().replace(/^[a-z]+:\/\//, '').split(/[/?#]/)[0].replace(/^www\./, '');
    if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(site)) return showToast('Type a website, like instagram.com');
    if (!state.sites.includes(site)) set({ sites: [...state.sites, site] });
    setText('');
  };
  const quick = SITES.filter(([site]) => !state.sites.includes(site));
  return (
    <Page top={<Header title="Blocked websites" back={29} />}>
      <LinearGradient colors={['#0FC9D3', '#16407A']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={webs.hero}>
        <View style={webs.heroIcon}><Ionicons name="shield-checkmark" size={40} color="#FFFFFF" /></View>
        <Text style={webs.heroNumber}>{state.sites.length}</Text>
        <Text style={webs.heroText}>{state.sites.length === 1 ? 'website kept shut' : 'websites kept shut'}</Text>
        {ready && <View style={webs.on}><Ionicons name="checkmark-circle" size={16} color="#FFFFFF" /><Text style={webs.onText}>Blocker is on</Text></View>}
      </LinearGradient>
      {!ready && (
        <View style={webs.ask}>
          <Text style={webs.name}>One switch to turn on</Text>
          <Text style={webs.note}>Momi needs Android’s Accessibility access to read your browser’s address bar. It reads nothing else and sends nothing from it.</Text>
          <Text style={webs.note}>Switch greyed out? Open Momi’s App info, tap ⋮, then Allow restricted settings.</Text>
          <TealButton label="Turn it on" onPress={() => Usage.openAccessibility()} />
        </View>
      )}
      <View style={webs.add}>
        <Ionicons name="globe-outline" size={20} color="#008C9D" />
        <TextInput style={webs.input} value={text} onChangeText={setText} onSubmitEditing={add} accessibilityLabel="Website" placeholder="Type a website" placeholderTextColor="#94A3B8" autoCapitalize="none" autoCorrect={false} keyboardType="url" />
        <Press accessibilityLabel="Block website" onPress={add} style={webs.plus}><Ionicons name="add" size={24} color="#FFFFFF" /></Press>
      </View>
      {quick.length > 0 && (
        <View style={webs.quick}>
          {quick.map(([site, name, icon]) => (
            <Press key={site} accessibilityLabel={`Block ${site}`} onPress={() => set({ sites: [...state.sites, site] })} style={webs.chip}>
              <Ionicons name={icon} size={16} color="#0C1A4B" />
              <Text style={webs.chipText}>{name}</Text>
              <Ionicons name="add" size={15} color="#008C9D" />
            </Press>
          ))}
        </View>
      )}
      {state.sites.length > 0 && (
        <View style={webs.list}>
          {state.sites.map((site) => (
            <View key={site} style={webs.row}>
              <View style={webs.letter}><Text style={webs.letterText}>{site[0].toUpperCase()}</Text></View>
              <Text style={[webs.name, { flex: 1 }]} numberOfLines={1}>{site}</Text>
              <Press accessibilityLabel={`Unblock ${site}`} onPress={() => set({ sites: state.sites.filter((s) => s !== site) })} style={webs.bin}><Ionicons name="trash-outline" size={18} color="#D6336C" /></Press>
            </View>
          ))}
        </View>
      )}
      <Text style={[webs.note, { textAlign: 'center' }]}>Works in Chrome, Samsung Internet, Firefox, Edge, Brave, Opera and DuckDuckGo.</Text>
    </Page>
  );
}

const SITES = [['instagram.com', 'Instagram', 'logo-instagram'], ['tiktok.com', 'TikTok', 'logo-tiktok'], ['youtube.com', 'YouTube', 'logo-youtube'], ['facebook.com', 'Facebook', 'logo-facebook'], ['x.com', 'X', 'logo-twitter'], ['reddit.com', 'Reddit', 'logo-reddit']] as const;

const webs = StyleSheet.create({
  hero: { borderRadius: 30, alignItems: 'center', paddingVertical: 22, gap: 2 },
  heroIcon: { width: 72, height: 72, borderRadius: 36, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' },
  heroNumber: { color: '#FFFFFF', fontSize: 44, fontWeight: '900' },
  heroText: { color: 'rgba(255,255,255,0.92)', fontSize: 14, fontWeight: '800' },
  on: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10, backgroundColor: 'rgba(255,255,255,0.22)', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5 },
  onText: { color: '#FFFFFF', fontSize: 12.5, fontWeight: '900' },
  ask: { backgroundColor: '#FFF6E5', borderRadius: 24, padding: 16, gap: 8 },
  add: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#FFFFFF', borderRadius: 999, paddingLeft: 16, padding: 6, boxShadow: '0px 8px 20px rgba(20,150,170,0.14)' },
  input: { flex: 1, minWidth: 0, fontSize: 15.5, fontWeight: '800', color: '#0C1A4B', paddingVertical: 8 },
  plus: { width: 42, height: 42, borderRadius: 21, backgroundColor: '#05C3D1', alignItems: 'center', justifyContent: 'center' },
  quick: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#FFFFFF', borderRadius: 999, borderWidth: 2, borderColor: '#E8F3F5', paddingHorizontal: 12, paddingVertical: 8 },
  chipText: { fontSize: 13, fontWeight: '800', color: '#0C1A4B' },
  list: { backgroundColor: '#FFFFFF', borderRadius: 26, paddingHorizontal: 14, paddingVertical: 6, boxShadow: '0px 8px 20px rgba(20,150,170,0.10)' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 9 },
  letter: { width: 40, height: 40, borderRadius: 14, backgroundColor: '#E1F8FB', alignItems: 'center', justifyContent: 'center' },
  letterText: { color: '#008C9D', fontSize: 17, fontWeight: '900' },
  bin: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#FDECF2', alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 15.5, fontWeight: '900', color: '#0C1A4B' },
  note: { fontSize: 13, lineHeight: 19, fontWeight: '600', color: '#35436C' },
});

function Info({ title, children }: { title: string; children: React.ReactNode }) {
  return <Page top={<Header title={title} back={6} />}>{children}</Page>;
}

export const Settings: React.FC = () => {
  const { state, set, showToast } = useMomi();
  const { perms, ask } = usePermissions();
  const paused = state.pausedUntil > Date.now();
  const [policy, setPolicy] = React.useState(false);
  if (policy) return <PrivacyPage onClose={() => setPolicy(false)} />;
  if (isReferee(state)) return <RefereeProfile />;

  switch (state.page) {
    case 'edit': return <EditProfile />;
    case 'habits': return <Habits />;
    case 'limit': return <Limits />;
    case 'apps': return <Apps />;
    case 'sites': return <Websites />;
    case 'bedtime': return <Bedtime />;
    case 'days': return <Days />;
    case 'reminder': return <Reminder />;
    case 'plan': return <Plan />;
    case 'referee': return <Referee />;
    case 'sharing': return <Consent />;
    case 'friends': return <Friends />;
    case 'pause': return <Info title="Pause blocking"><PausePage /></Info>;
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
        <View style={local.card}><Text style={styles.cardDesc}>Screen time for your limited apps is saved in Momi’s online database, with your name. People you link with can see your daily totals. Erase everything deletes it.</Text></View>
        <OutlineButton label="Read the privacy policy" onPress={() => setPolicy(true)} />
        <TealButton label="Export my data" onPress={() => Share.share({ message: JSON.stringify({ answers: state.answers, apps: state.apps.map((a) => a.label), dailyLimitMinutes: state.dailyLimitMinutes, role: state.role }, null, 2) })} />
      </Info>
    );
    default: return (
      <Info title="How Momi works">
        {[['Limits', 'Time in your limited apps is added up. At your limit, a stop screen covers them.'], ['Streaks', 'Each finished day under your limit adds one.'], ['Referee', 'Share an invite link with someone you trust. Each link works for one person. They see your daily totals and are told on their own phone.']].map(([t, d]) => (
          <View key={t} style={local.card}><Text style={styles.cardTitle}>{t}</Text><Text style={styles.cardDesc}>{d}</Text></View>
        ))}
      </Info>
    );
  }
};

const local = StyleSheet.create({
  time: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 8 },
  timeLabel: { flex: 1, fontSize: 13, fontWeight: '800', color: '#35436C' },
  timeBtn: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#E1F8FB', alignItems: 'center', justifyContent: 'center' },
  timeSign: { fontSize: 20, fontWeight: '900', color: '#008C9D' },
  timeValue: { minWidth: 64, textAlign: 'center', fontSize: 15, fontWeight: '900', color: '#0C1A4B' },
  sky: { position: 'absolute', top: 0, left: 0, right: 0, height: 520 },
  top: { alignItems: 'center', gap: 6 },
  days: { fontSize: 25, fontWeight: '900', color: '#0C1A4B', textAlign: 'center' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: '#DDF8E6', borderRadius: 99, paddingHorizontal: 12, paddingVertical: 6 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#17B45A' },
  chipText: { fontSize: 13, fontWeight: '800', color: '#0E8A45' },
  bar: { height: 12, borderRadius: 6, backgroundColor: '#FFFFFF', boxShadow: '0px 2px 8px rgba(20,150,170,0.14)' },
  barFill: { height: 12, borderRadius: 6, backgroundColor: '#00B8B8' },
  weekCard: { backgroundColor: '#FFFFFF', borderRadius: 24, padding: 16, gap: 12, boxShadow: '0px 8px 22px rgba(20,150,170,0.1)' },
  weekTitle: { fontSize: 17, fontWeight: '800', color: '#0C1A4B' },
  week: { flexDirection: 'row', justifyContent: 'space-between' },
  day: { width: 40, alignItems: 'center', gap: 5 },
  token: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: '#EDF5F7' },
  tokenNow: { boxShadow: '0px 0px 0px 4px #FFE8CC' },
  tokenGift: { backgroundColor: '#FFF1D6' },
  tokenFill: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: 18 },
  tokenText: { fontSize: 14, fontWeight: '800', color: '#9AAAB8' },
  tokenTextNow: { fontWeight: '900', color: '#FFFFFF' },
  dayLabel: { fontSize: 11, fontWeight: '700', color: '#7A8B9C' },
  dayLabelNow: { fontWeight: '900', color: '#E8760C' },
  note: { backgroundColor: '#FFF6E3', borderRadius: 16, padding: 12 },
  noteText: { fontSize: 13, fontWeight: '700', color: '#8A4B12' },
  planRow: { flexDirection: 'row', alignItems: 'center', gap: 11, borderWidth: 2, borderColor: '#E8F3F5', borderRadius: 20, paddingVertical: 11, paddingHorizontal: 12 },
  planRowOn: { borderColor: '#05C3D1', backgroundColor: '#EFFCFD' },
  planTile: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  planIcon: { fontSize: 20 },
  planName: { fontSize: 15.5, fontWeight: '900', color: '#0C1A4B' },
  planSub: { fontSize: 12, fontWeight: '600', color: '#56688A' },
  check: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: '#CFE0E6', alignItems: 'center', justifyContent: 'center' },
  checkOn: { backgroundColor: '#00B8B8', borderColor: '#00B8B8' },
  checkText: { fontSize: 14, fontWeight: '900', color: '#FFFFFF' },
  free: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#DDF8E6', borderRadius: 24, paddingVertical: 14, paddingHorizontal: 16 },
  leaf: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#17B45A', alignItems: 'center', justifyContent: 'center' },
  leafText: { fontSize: 20 },
  freeTitle: { fontSize: 16, fontWeight: '900', color: '#11663A' },
  freeSub: { fontSize: 12.5, fontWeight: '700', color: '#2F7A52' },
  name: { backgroundColor: '#FFFFFF', borderRadius: 18, borderWidth: 2, borderColor: '#E8F3F5', paddingHorizontal: 18, paddingVertical: 14, fontSize: 17, fontWeight: '800', color: '#0C1A4B' },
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
