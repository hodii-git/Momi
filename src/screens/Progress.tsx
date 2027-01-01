// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, AppState, ScrollView, StyleSheet, View } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '../components/Text';
import { RefreshScroll } from '../components/Refresh';
import { Header } from '../components/Header';
import { AppChips, HabitTracker, WeekDots } from '../components/Habits';
import { CoachText } from '../components/Coach';
import { Icon } from '../components/Limits';
import { TealButton } from '../components/Common';
import { Press } from '../components/Motion';
import { Momi } from '../components/Momi';
import { picture } from '../components/avatars';
import { Alert, Mail, Trophy } from '../components/Art';
import { useMomi, fmtMins } from '../context/MomiContext';
import { useUsage, useSessions, minutesOf, Picked } from '../usage';
import { DataPoints } from '../components/DataPoints';
import { StatTiles } from '../components/StatTiles';
import { byDay } from '../insights';
import { trackedPackages } from '../syncDays';
import { keyAgo, won } from '../history';
import { useStoredDays } from '../storedDays';
import { mergeSessions } from '../dayCache';
import { DAY } from '../store';
import { personDays } from '../api';
import { subjectOver, type PersonResponse } from '../subject';
import { Calendar as RangeCalendar } from '../components/Calendar';
import { buckets, step as previous, rangeFor, dateOf, daysIn, keyOf, label, type Mode, type Range } from '../ranges';

const INK = '#0C1A4B', SOFT = '#35436C', TEAL = '#05C3D1';
const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);
const short = (m: number) => (m < 60 ? `${m}m` : fmtMins(m));

/** What another person's page draws from: daily totals and limits for any day. Never their sessions (D-11). */
export type Subject = {
  name: string; picture: ReturnType<typeof picture>; apps: Picked[];
  minutes: (key: string, pkg: string) => number;
  /** That day's total limit; `off` is a day without one */
  limit: (key: string) => number;
  off: (key: string) => boolean;
  recorded: (key: string) => boolean;
};

/** A referee starts on today; the calendar opens any other stretch. */
const todayOnly = (): Range => rangeFor('day', new Date());
/** A single day is charted with the six days before it, so it has a week around it. */
const chartOf = (r: Range): Range => {
  if (r.from !== r.to) return r;
  const first = dateOf(r.to);
  first.setDate(first.getDate() - 6);
  return { from: keyOf(first), to: r.to, mode: 'custom' };
};

/** This phone's owner, as their referee sees them. */
export function useMySubject(range: Range): Subject {
  const { state } = useMomi();
  const stored = useStoredDays(range.from, range.to);
  const { minutes, recorded } = useMinutes(stored.apps);
  return {
    name: String(state.answers.name || '').trim(),
    picture: picture(state.featuredCrewId),
    apps: state.apps,
    minutes, recorded,
    limit: (k) => state.log[k]?.limit || state.dailyLimitMinutes,
    off: () => false,
  };
}

function Bars({ values, labels, top, step, onPick }: { values: number[]; labels: string[]; top: number; step: number; onPick?: (i: number) => void }) {
  const grow = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    grow.setValue(0);
    Animated.timing(grow, { toValue: 1, duration: 700, useNativeDriver: false }).start();
  }, [values.join()]);
  const ticks = Array.from({ length: top / step + 1 }, (_, i) => i * step);
  const n = values.length;
  const width = n <= 7 ? 29 : n <= 14 ? 17 : n <= 31 ? 7 : 16;
  const every = n <= 7 ? 1 : n <= 14 ? 2 : n <= 31 ? 5 : 1; // crowded labels are thinned out
  return (
    <View>
      <View style={s.plot}>
        {ticks.map((t) => (
          <View key={t} style={[s.gridRow, { bottom: (t / top) * PLOT - 10 }]}>
            <Text style={s.tick}>{step < 60 ? `${t}m` : `${t / 60}h`}</Text>
            <View style={s.gridLine} />
          </View>
        ))}
        <View style={s.bars}>
          {values.map((v, i) => (
            <Press key={i} accessibilityLabel={`${labels[i]}, ${fmtMins(v)}`} disabled={!onPick} onPress={() => onPick?.(i)} style={s.slot}>
              <Animated.View style={[s.bar, { width, backgroundColor: i === n - 1 ? '#FFB30F' : '#02D3DB', height: grow.interpolate({ inputRange: [0, 1], outputRange: [0, (v / top) * PLOT] }) }]} />
            </Press>
          ))}
        </View>
      </View>
      <View style={[s.bars, s.barLabels]}>
        {labels.map((l, i) => <View key={i} style={s.slot}><Text style={s.barLabel} numberOfLines={1}>{i % every === 0 || i === n - 1 ? l : ''}</Text></View>)}
      </View>
    </View>
  );
}

const PERIOD: Record<Mode, string> = { day: 'yesterday', week: 'last week', month: 'last month', year: 'last year', custom: 'the period before' };

/** Minutes per app for any day: the phone's live numbers for the last 7 days, then the saved log, then the database. */
function useMinutes(online: Record<string, Record<string, number>>) {
  const { state } = useMomi();
  const live = useUsage();
  const today = keyOf(new Date());
  const ago = (key: string) => Math.round((dateOf(today).getTime() - dateOf(key).getTime()) / DAY);
  return {
    today,
    minutes: (key: string, pkg: string) => { const a = ago(key); return a < 0 ? 0 : a < 7 ? minutesOf(live[a], pkg) : minutesOf(state.log[key]?.apps ?? online[key], pkg); },
    recorded: (key: string) => { const a = ago(key); return a >= 0 && (a < 7 || !!state.log[key] || !!online[key]); },
    first: Object.keys(state.log).sort()[0] ?? keyOf(new Date(Date.now() - 6 * DAY)),
  };
}

/** The progress tab. A calendar picks the days; with one app picked, every number on it is that app's alone. */
export const Screen9Progress: React.FC = () => {
  const { state, set, goTo } = useMomi();
  const live = useSessions();
  const [range, setRange] = useState<Range>(() => ({ from: keyAgo(6), to: keyAgo(0), mode: 'custom' }));
  // The stretch before is loaded too, for the comparison
  const stored = useStoredDays(previous(range, -1).from, range.to);
  const { today, minutes, recorded } = useMinutes(stored.apps);
  const [picking, setPicking] = useState(false);
  const one = state.apps.find((a) => a.pkg === state.focus);
  const shown = one ? [one] : state.apps;
  const dayTotal = (k: string) => sum(shown.map((a) => minutes(k, a.pkg)));
  const keys = daysIn(range).filter((k) => k <= today);
  const bars = buckets(range);
  const values = bars.map((b) => sum(b.days.filter((k) => k <= today).map(dayTotal)));
  const totals = keys.map(dayTotal);
  const limit = one ? state.appLimits[one.pkg] ?? state.dailyLimitMinutes : state.dailyLimitMinutes;
  const all = sum(totals);
  const lastDay = totals[totals.length - 1] ?? 0;

  // The axis goes up in whole hours, or half hours for a light stretch
  const peak = Math.max(bars.every((b) => b.days.length === 1) ? limit : 0, ...values, 1);
  const step = peak <= 90 ? 30 : Math.ceil(peak / 180) * 60;
  const top = Math.ceil(peak / step) * step;

  const usual = Number(state.answers.hours || 4) * 60;
  const recordedTotals = totals.filter((t) => t > 0);
  const saved = sum(recordedTotals.map((t) => Math.max(0, usual - t)));
  // The stretch before only shows once some of its days are saved
  const before = daysIn(previous(range, -1)).map((k) => state.log[k]?.apps ?? stored.apps[k]).filter(Boolean)
    .map((d) => sum(shown.map((a) => minutesOf(d, a.pkg))));
  const thisAverage = all / Math.max(1, recordedTotals.length);
  // Both stretches are compared over the same number of recorded days
  const count = Math.min(before.length, recordedTotals.length);
  const lastSaved = sum(before.slice(0, count).map((t) => Math.max(0, usual - t)));
  const difference = !count ? null : one ? sum(recordedTotals.slice(0, count)) - sum(before.slice(0, count)) : sum(recordedTotals.slice(0, count).map((t) => Math.max(0, usual - t))) - lastSaved;
  const was = PERIOD[range.mode];
  const compared = difference === null ? `No ${{ yesterday: 'day before', 'the period before': 'earlier period' }[was] ?? was} to compare yet`
    : difference === 0 ? `Same as ${was}`
    : one ? `${short(Math.abs(difference))} ${difference > 0 ? 'more' : 'less'} than ${was}`
    : `${difference > 0 ? '+' : '−'}${short(Math.abs(difference))} vs ${was}`;
  // Good means within the limit on the last day and no worse than before
  const good = all > 0 && lastDay <= limit && (difference === null || (one ? difference <= 0 : difference >= 0));
  const under = recordedTotals.filter((t) => t <= limit).length;
  const colors = ['#01C3CC', '#FDB002', '#85D804', '#8B7CFF', '#FF6B8B'];
  const noun = range.mode === 'day' ? 'day' : range.mode === 'month' ? 'month' : range.mode === 'year' ? 'year' : keys.length === 7 || range.mode === 'week' ? 'week' : 'days';
  // The last week comes straight from the phone, older days from its saved copy or the database
  const tracked = trackedPackages(state.apps);
  const inRange = new Set(keys);
  const fromPhone = Object.entries(byDay(live)).filter(([k]) => inRange.has(k)).flatMap(([, list]) => list);
  const mine = mergeSessions(fromPhone, keys.flatMap((k) => stored.sessions[k] ?? [])).filter((x) => tracked.has(x.app));

  return (
    <RefreshScroll style={s.scroll} contentContainerStyle={s.pad} header={<Header back={29} title={one ? `${one.label} in focus` : `Your ${noun} in focus`} right={
      <Press accessibilityLabel="Choose dates" onPress={() => setPicking(true)} style={s.arrow}><Ionicons name="calendar-outline" size={28} color={INK} /></Press>} />}>
      <AppChips app={one?.pkg ?? null} onPick={(pkg) => set({ focus: pkg ?? '' })} />

      <Bars values={values} labels={bars.map((b) => b.label)} top={top} step={step} onPick={(i) => bars[i].days.length === 1 && setRange(rangeFor('day', dateOf(bars[i].days[0])))} />

      <View style={s.saved}>
        <Trophy size={70} />
        <View style={{ flexShrink: 1 }}>
          <Text style={s.savedBig}>{fmtMins(one ? all : saved)}</Text>
          <Text style={s.savedLabel}>{one ? `on ${one.label}` : 'Time saved'}</Text>
          <Text style={s.savedSmall}>{`(${compared})`}</Text>
        </View>
      </View>

      <View style={s.plain}>
        <Text style={s.head}>{one ? `${one.label} in numbers` : 'App Breakdown'}</Text>
        {one ? (
          <StatTiles items={[['today-outline', range.to === today ? 'Today' : 'Last day', `${fmtMins(lastDay)} of ${fmtMins(limit)}`], ['timer-outline', 'Daily average', fmtMins(Math.round(thisAverage))], ['trending-up-outline', 'Heaviest day', fmtMins(Math.max(0, ...totals))], ['checkmark-circle-outline', 'Days within limit', `${under} of ${recordedTotals.length}`]]} />
        ) : (
          state.apps.map((a, i) => {
            const part = all ? Math.round((sum(keys.map((k) => minutes(k, a.pkg))) / all) * 100) : 0;
            return (
              <View key={a.pkg} style={s.row}>
                <Icon app={a} size={40} />
                <View style={s.track}><View style={[s.fill, { width: `${part}%`, backgroundColor: colors[i % colors.length] }]} /></View>
                <Text style={[s.value, s.percent]}>{part}%</Text>
              </View>
            );
          })
        )}
      </View>

      <View style={s.praise}>
        {good && <Text style={s.great}>Great progress! 🎉</Text>}
        <CoachText key={one?.pkg ?? 'all'} about="week" pkg={one?.pkg} style={s.praiseText} />
      </View>

      <DataPoints sessions={mine} app={one?.pkg ?? null} title={one ? `Every detail: ${one.label}` : 'Every detail'} note={stored.note} />

      <HabitTracker app={one?.pkg ?? null}>
        <View style={s.card}>
          <Text style={s.head}>This week</Text>
          <WeekDots app={one?.pkg ?? null} />
        </View>
      </HabitTracker>

      {(state.invited || state.selectedMode === 'referee') && <TealButton label="See what your referee sees →" onPress={() => goTo(8)} />}
      {picking && <RangeCalendar value={range} marked={recorded} onPick={(r) => { setPicking(false); setRange(r); }} onClose={() => setPicking(false)} />}
    </RefreshScroll>
  );
};

function Trend({ values, keys, limit }: { values: number[]; keys: string[]; limit: number }) {
  const top = Math.max(limit, ...values, 1);
  const x = (i: number) => 10 + i * (300 / 6);
  const y = (v: number) => 76 - (v / top) * 66;
  const path = values.map((v, i) => `${i ? 'L' : 'M'}${x(i)} ${y(v)}`).join(' ');
  return (
    <View>
      <Svg width="100%" height={84} viewBox="0 0 320 84">
        <Line x1={0} y1={y(limit)} x2={320} y2={y(limit)} stroke="#FFB9B9" strokeWidth={1.5} strokeDasharray="5 5" />
        <Path d={`${path} L${x(6)} 80 L${x(0)} 80 Z`} fill="#E3FAFB" />
        <Path d={path} stroke={TEAL} strokeWidth={2.5} fill="none" strokeLinejoin="round" />
        {values.map((v, i) => <Circle key={i} cx={x(i)} cy={y(v)} r={4} fill={v > limit ? '#EF4444' : TEAL} />)}
      </Svg>
      <View style={s.days}>{keys.map((k) => <Text key={k} style={s.tick}>{dateOf(k).toLocaleDateString('en', { weekday: 'short' })}</Text>)}</View>
    </View>
  );
}

/** What a referee or partner sees about the person they are watching. Reports go out by themselves, so there is nothing to send. */
export function PersonProgress({ who, range, onRange, left, picker }: { who: Subject; range: Range; onRange: (r: Range) => void; left?: React.ReactNode; picker?: React.ReactNode }) {
  const [picking, setPicking] = useState(false);
  const today = keyOf(new Date());
  const keys = daysIn(range).filter((k) => k <= today);
  const total = (k: string) => sum(who.apps.map((a) => who.minutes(k, a.pkg)));
  const totals = keys.map(total);
  const all = sum(totals);
  // The banner is about the latest day on screen
  const last = keys[keys.length - 1] ?? today;
  const used = total(last);
  const limit = who.limit(last);
  const over = !who.off(last) && limit > 0 && used > limit;
  const name = who.name || 'Your person';
  const spent = who.apps.map((a) => ({ ...a, mins: sum(keys.map((k) => who.minutes(k, a.pkg))) })).sort((a, b) => b.mins - a.mins);
  const seen = keys.filter((k) => total(k) > 0);
  const within = seen.filter((k) => who.off(k) || total(k) <= who.limit(k)).length;
  const chart = chartOf(range), chartDays = daysIn(chart);
  const bars = buckets(chart);
  const values = bars.map((b) => sum(b.days.filter((k) => k <= today).map(total)));
  const peak = Math.max(...values, 1);
  const step = peak <= 90 ? 30 : Math.ceil(peak / 180) * 60;
  const week = chartDays.length === 7;
  const when = last === today ? 'today' : `on ${dateOf(last).toLocaleDateString('en', { month: 'short', day: 'numeric' })}`;

  return (
    <RefreshScroll style={s.scroll} contentContainerStyle={s.pad} header={<Header back={left ? undefined : 29} left={left} title={`${name}’s progress`} right={
      <Press accessibilityLabel="Choose dates" onPress={() => setPicking(true)} style={s.arrow}><Ionicons name="calendar-outline" size={28} color={INK} /></Press>} />}>
      {picker}
      <View style={s.person}>
        <View style={s.avatar}><Momi mood={who.picture} size={86} /></View>
        <View style={{ flex: 1 }}><Text style={s.sub}>{label(range)}</Text></View>
      </View>

      <View style={[s.banner, { backgroundColor: over ? '#FEE4E6' : '#DBFEE0' }]}>
        <Alert good={!over} />
        <View style={{ flexShrink: 1 }}>
          <Text style={[s.bannerTitle, over && { color: '#FA1E28' }]}>{!who.recorded(last) ? 'Nothing saved yet' : over ? 'Limit exceeded' : 'Within the limit'}</Text>
          <Text style={s.bannerSub} numberOfLines={1} adjustsFontSizeToFit>{`${fmtMins(used)} ${when}  •  Limit: ${fmtMins(limit)}`}</Text>
        </View>
      </View>

      <View style={s.card}>
        <Text style={s.head}>App Usage</Text>
        {/* Three apps show; any more scroll inside the card, so the chart never moves down */}
        <ScrollView style={{ maxHeight: 3 * ROW }} nestedScrollEnabled persistentScrollbar>
          {spent.map((a) => (
            <View key={a.pkg} style={s.usage}>
              <Icon app={a} size={36} />
              <Text style={s.usageText}>{`${short(a.mins)}  •  ${all ? Math.round((a.mins / all) * 100) : 0}%`}</Text>
            </View>
          ))}
        </ScrollView>
        {spent.length > 3 && <Text style={s.more}>{`Scroll for ${spent.length - 3} more`}</Text>}
        {week ? <Trend values={chartDays.map(total)} keys={chartDays} limit={limit} />
          : <Bars values={values} labels={bars.map((b) => b.label)} top={Math.ceil(peak / step) * step} step={step} />}
      </View>

      <View style={s.card}>
        <Text style={s.head}>In numbers</Text>
        <StatTiles items={[['time-outline', 'Total', fmtMins(all)], ['timer-outline', 'Daily average', fmtMins(Math.round(all / Math.max(1, seen.length)))], ['trending-up-outline', 'Heaviest day', fmtMins(Math.max(0, ...totals))], ['checkmark-circle-outline', 'Days within limit', `${within} of ${seen.length}`]]} />
      </View>

      {over && (
        <View style={s.note}>
          <Mail />
          <View style={{ flex: 1 }}>
            <Text style={s.noteName} numberOfLines={1} adjustsFontSizeToFit>{`${name} is spending`}</Text>
            <Text style={s.noteText} numberOfLines={1} adjustsFontSizeToFit>{`${short(used - limit)} more than their limit.`}</Text>
          </View>
        </View>
      )}
      {picking && <RangeCalendar value={range} marked={who.recorded} onPick={(r) => { setPicking(false); onRange(r); }} onClose={() => setPicking(false)} />}
    </RefreshScroll>
  );
}

/** A person you watch: their days come from the server, and only if they linked to you. Totals only, never their sessions. */
export function WatchedProgress({ person, onBack, picker }: { person: { userId: string; name: string }; onBack: () => void; picker?: React.ReactNode }) {
  const { showToast } = useMomi();
  const [range, setRange] = useState<Range>(todayOnly);
  const { from, to } = chartOf(range);
  const [data, setData] = useState<PersonResponse>({ name: person.name, avatar: '', days: [] });
  // The referee never has to ask: it reloads by itself while today is on screen and whenever the app comes back to the front.
  // Background reloads stay quiet (no toast) so a bad signal does not nag; the first load and a date change still report errors.
  const load = useCallback((quiet: boolean) => personDays(person.userId, from, to)
    .then(setData).catch((e: Error) => { if (!quiet) showToast(e.message); }), [person.userId, from, to]);
  useEffect(() => {
    load(false);
    const timer = range.to >= keyOf(new Date()) ? setInterval(() => load(true), 60000) : undefined;
    const sub = AppState.addEventListener('change', state => { if (state === 'active') load(true); });
    return () => { if (timer) clearInterval(timer); sub.remove(); };
  }, [load]);
  const made = subjectOver(data, daysIn(chartOf(range)));
  const byDate = new Map(data.days.map((d) => [d.date, d]));
  const who: Subject = {
    name: data.name || person.name, picture: picture(made.avatar), apps: made.apps,
    minutes: (k, pkg) => made.apps.find((a) => a.pkg === pkg)?.days[daysIn(chartOf(range)).indexOf(k)] ?? 0,
    limit: (k) => byDate.get(k)?.limit ?? made.limit,
    off: (k) => !!byDate.get(k)?.off,
    recorded: (k) => byDate.has(k),
  };
  const back = <Press accessibilityLabel="Back" onPress={onBack} style={s.arrow}><Ionicons name="chevron-back" size={28} color={INK} /></Press>;
  return <PersonProgress who={who} range={range} onRange={setRange} left={back} picker={picker} />;
}

/** On this phone the only person with data is its owner, so this shows the referee's view of them. */
export const Screen8RefereeAlert: React.FC = () => {
  const [range, setRange] = useState<Range>(todayOnly);
  return <PersonProgress who={useMySubject(chartOf(range))} range={range} onRange={setRange} />;
};

const ROW = 56, PLOT = 164;
const card = { backgroundColor: '#FFFFFF', borderRadius: 24, padding: 16, gap: 10, boxShadow: '0px 8px 22px rgba(20,150,170,0.09)' } as const;
const s = StyleSheet.create({
  scroll: { flex: 1 },
  pad: { paddingHorizontal: 20, paddingBottom: 32, gap: 16 },
  card,
  plain: { gap: 14 },
  plot: { height: PLOT, marginTop: 10 },
  gridRow: { position: 'absolute', left: 0, right: 0, height: 20, flexDirection: 'row', alignItems: 'center' },
  gridLine: { flex: 1, height: 1.5, backgroundColor: '#E6EEF5' },
  tick: { width: 32, fontSize: 13, fontWeight: '600', color: SOFT },
  bars: { position: 'absolute', left: 38, right: 4, bottom: 0, flexDirection: 'row', alignItems: 'flex-end' },
  slot: { flex: 1, alignItems: 'center', justifyContent: 'flex-end' },
  bar: { width: 29, borderTopLeftRadius: 15, borderTopRightRadius: 15 },
  barLabels: { position: 'relative', left: 0, right: 0, marginLeft: 38, marginRight: 4, marginTop: 10 },
  barLabel: { width: 40, minWidth: 40, flexShrink: 0, textAlign: 'center', fontSize: 14, fontWeight: '600', color: SOFT },
  head: { fontSize: 16, fontWeight: '800', color: INK },
  row: { flexDirection: 'row', alignItems: 'center', gap: 18, minHeight: 40 },
  name: { flex: 1, fontSize: 16, fontWeight: '700', color: SOFT },
  value: { fontSize: 18, fontWeight: '800', color: INK },
  percent: { width: 46, textAlign: 'right' },
  track: { flex: 1, height: 18, borderRadius: 9, backgroundColor: '#F0F1F6', overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 9 },
  saved: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 24, paddingVertical: 20, paddingHorizontal: 16, borderRadius: 24, backgroundColor: '#DBFEE0' },
  savedBig: { fontSize: 30, fontWeight: '900', color: INK },
  savedLabel: { fontSize: 18, fontWeight: '800', color: INK },
  savedSmall: { fontSize: 15, fontWeight: '600', color: SOFT, marginTop: 2 },
  praise: { backgroundColor: '#DBFEE0', borderRadius: 24, padding: 18, alignItems: 'center', gap: 6 },
  great: { fontSize: 21, fontWeight: '900', color: INK },
  praiseText: { fontSize: 14.5, fontWeight: '700', color: INK },
  person: { flexDirection: 'row', alignItems: 'center', gap: 20 },
  avatar: { width: 92, height: 92, borderRadius: 46, backgroundColor: '#AEF5F7', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  title: { fontSize: 25, fontWeight: '900', color: INK },
  sub: { fontSize: 15.5, fontWeight: '600', color: SOFT, marginTop: 4 },
  banner: { flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 100, paddingVertical: 16, paddingHorizontal: 18, borderRadius: 24 },
  bannerTitle: { fontSize: 22, fontWeight: '900', color: '#14532D' },
  bannerSub: { fontSize: 15.5, fontWeight: '600', color: INK, marginTop: 4 },
  usage: { flexDirection: 'row', alignItems: 'center', gap: 22, height: ROW, paddingLeft: 8 },
  usageText: { fontSize: 17, fontWeight: '800', color: INK },
  more: { fontSize: 12.5, fontWeight: '700', color: SOFT, textAlign: 'center' },
  days: { flexDirection: 'row', justifyContent: 'space-between' },
  note: { flexDirection: 'row', alignItems: 'center', gap: 22, minHeight: 94, paddingVertical: 16, paddingHorizontal: 22, borderRadius: 24, backgroundColor: '#DBF3FD' },
  noteName: { fontSize: 19, fontWeight: '800', color: INK },
  noteText: { fontSize: 16.5, fontWeight: '700', color: INK, marginTop: 4 },
  arrow: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
});
