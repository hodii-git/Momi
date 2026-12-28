import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '../components/Text';
import { RefreshScroll } from '../components/Refresh';
import { Header } from '../components/Header';
import { AppChips, HabitTracker, WeekDots } from '../components/Habits';
import { CoachText } from '../components/Coach';
import { Icon } from '../components/Limits';
import { TealButton } from '../components/Common';
import { CharacterAvatar } from '../components/CharacterAvatar';
import { AnimatedBars } from '../components/Motion';
import { useMomi, fmtMins } from '../context/MomiContext';
import { useUsage, minutesOf, email, Picked } from '../usage';
import { keyAgo, won } from '../history';
import { DAY } from '../store';

const INK = '#0C1A4B', SOFT = '#35436C', TEAL = '#05C3D1';
const weekday = (ago: number) => new Date(Date.now() - ago * DAY).toLocaleDateString('en', { weekday: 'short' });
const date = (ago: number) => new Date(Date.now() - ago * DAY).toLocaleDateString('en', { month: 'short', day: 'numeric' });
const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);

/** One person's week. Today is first. A referee or partner view only needs this, wherever it comes from. */
export type Subject = { name: string; limit: number; apps: (Picked & { days: number[] })[] };

export function useMySubject(): Subject {
  const { state } = useMomi();
  const days = useUsage();
  return {
    name: String(state.answers.name || '').trim(),
    limit: state.dailyLimitMinutes,
    apps: state.apps.map((a) => ({ ...a, days: [0, 1, 2, 3, 4, 5, 6].map((i) => minutesOf(days[i], a.pkg)) })),
  };
}

/** The progress tab. With one app picked, every number on it is that app's alone. */
export const Screen9Progress: React.FC = () => {
  const { state, set, goTo } = useMomi();
  const me = useMySubject();
  const one = me.apps.find((a) => a.pkg === state.focus);
  const shown = one ? [one] : me.apps;
  const totals = [0, 1, 2, 3, 4, 5, 6].map((i) => sum(shown.map((a) => a.days[i])));
  const limit = one ? state.appLimits[one.pkg] ?? me.limit : me.limit;
  const all = sum(totals);

  // The axis goes up in whole hours, or half hours for a light week
  const peak = Math.max(limit, ...totals, 1);
  const step = peak <= 90 ? 30 : Math.ceil(peak / 180) * 60;
  const top = Math.ceil(peak / step) * step;
  const ticks = Array.from({ length: top / step + 1 }, (_, i) => top - i * step);
  const bars = [6, 5, 4, 3, 2, 1, 0].map((ago) => ({ d: weekday(ago), h: (totals[ago] / top) * 100, color: ago ? TEAL : '#FFB01F' }));

  const usual = Number(state.answers.hours || 4) * 60;
  const saved = sum(totals.filter((t) => t > 0).map((t) => Math.max(0, usual - t)));
  // Last week comes from the saved log, so it only shows once there is one
  const before = [7, 8, 9, 10, 11, 12, 13].map((i) => state.log[keyAgo(i)]).filter(Boolean)
    .map((d) => (one ? minutesOf(d!.apps, one.pkg) : sum(me.apps.map((a) => minutesOf(d!.apps, a.pkg)))));
  const thisAverage = all / Math.max(1, totals.filter((t) => t > 0).length);
  const change = before.length ? Math.round(thisAverage - sum(before) / before.length) : null;
  const under = totals.filter((t) => t > 0 && t <= limit).length;
  const colors = [TEAL, '#FFB01F', '#57C91E', '#8B7CFF', '#FF6B8B'];

  return (
    <RefreshScroll style={s.scroll} contentContainerStyle={s.pad} header={<Header back={5} title={one ? `${one.label} in focus` : 'Your week in focus'} />}>
      <AppChips app={one?.pkg ?? null} onPick={(pkg) => set({ focus: pkg ?? '' })} />

      <View style={s.card}>
        <View style={s.chart}>
          <View style={s.axis}>{ticks.map((t) => <Text key={t} style={s.tick}>{step < 60 ? `${t}m` : `${t / 60}h`}</Text>)}</View>
          <View style={{ flex: 1 }}><AnimatedBars key={one?.pkg ?? 'all'} bars={bars} /></View>
        </View>
      </View>

      <View style={s.saved}>
        <Text style={{ fontSize: 46 }}>🏆</Text>
        <View style={{ flex: 1 }}>
          <Text style={s.savedBig}>{fmtMins(one ? all : saved)}</Text>
          <Text style={s.savedLabel}>{one ? `on ${one.label} this week` : 'Time saved'}</Text>
          {change !== null && <Text style={s.savedSmall}>{`${fmtMins(Math.abs(change))} a day ${change <= 0 ? 'less' : 'more'} than last week`}</Text>}
        </View>
      </View>

      <View style={s.card}>
        <Text style={s.head}>{one ? `${one.label} in numbers` : 'App Breakdown'}</Text>
        {one ? (
          [['Today', `${fmtMins(totals[0])} of ${fmtMins(limit)}`], ['Daily average', fmtMins(Math.round(thisAverage))], ['Heaviest day', fmtMins(Math.max(...totals))], ['Days within limit', `${under} of 7`]].map(([k, v]) => (
            <View key={k} style={s.row}><Text style={s.name}>{k}</Text><Text style={s.value}>{v}</Text></View>
          ))
        ) : (
          me.apps.map((a, i) => {
            const part = all ? Math.round((sum(a.days) / all) * 100) : 0;
            return (
              <View key={a.pkg} style={s.row}>
                <Icon app={a} size={34} />
                <View style={s.track}><View style={[s.fill, { width: `${part}%`, backgroundColor: colors[i % colors.length] }]} /></View>
                <Text style={[s.value, s.percent]}>{part}%</Text>
              </View>
            );
          })
        )}
      </View>

      <View style={s.praise}>
        <CoachText key={one?.pkg ?? 'all'} about="week" pkg={one?.pkg} style={s.praiseText} />
      </View>

      <View style={s.card}>
        <Text style={s.head}>This week</Text>
        <WeekDots app={one?.pkg ?? null} />
      </View>
      <HabitTracker app={one?.pkg ?? null} />

      {(!!state.refereeEmail || state.selectedMode === 'referee') && <TealButton label="See what your referee sees →" onPress={() => goTo(8)} />}
    </RefreshScroll>
  );
};

function Trend({ totals, limit }: { totals: number[]; limit: number }) {
  const oldestFirst = [...totals].reverse();
  const top = Math.max(limit, ...totals, 1);
  const x = (i: number) => 10 + i * (300 / 6);
  const y = (v: number) => 76 - (v / top) * 66;
  const path = oldestFirst.map((v, i) => `${i ? 'L' : 'M'}${x(i)} ${y(v)}`).join(' ');
  return (
    <View>
      <Svg width="100%" height={84} viewBox="0 0 320 84">
        <Line x1={0} y1={y(limit)} x2={320} y2={y(limit)} stroke="#FFB9B9" strokeWidth={1.5} strokeDasharray="5 5" />
        <Path d={`${path} L${x(6)} 80 L${x(0)} 80 Z`} fill="#E3FAFB" />
        <Path d={path} stroke={TEAL} strokeWidth={2.5} fill="none" strokeLinejoin="round" />
        {oldestFirst.map((v, i) => <Circle key={i} cx={x(i)} cy={y(v)} r={4} fill={v > limit ? '#EF4444' : TEAL} />)}
      </Svg>
      <View style={s.days}>{[6, 5, 4, 3, 2, 1, 0].map((ago) => <Text key={ago} style={s.tick}>{weekday(ago)}</Text>)}</View>
    </View>
  );
}

/** What a referee or partner sees about the person they are watching. */
export function PersonProgress({ who, action, onAction }: { who: Subject; action: string; onAction: () => void }) {
  const totals = [0, 1, 2, 3, 4, 5, 6].map((i) => sum(who.apps.map((a) => a.days[i])));
  const used = totals[0];
  const over = used > who.limit;
  const name = who.name || 'Your person';
  return (
    <RefreshScroll style={s.scroll} contentContainerStyle={s.pad} header={<Header back={5} />}>
      <View style={s.person}>
        <CharacterAvatar type="mamaMomi" size={64} showPhone={false} />
        <View style={{ flex: 1 }}>
          <Text style={s.title}>{`${name}’s progress`}</Text>
          <Text style={s.sub}>{`${weekday(6)}, ${date(6)} – ${weekday(0)}, ${date(0)}`}</Text>
        </View>
      </View>

      <View style={[s.banner, over ? { backgroundColor: '#FFE3E3' } : { backgroundColor: '#DDF8E6' }]}>
        <Ionicons name={over ? 'alert-circle' : 'checkmark-circle'} size={40} color={over ? '#EF4444' : '#17B45A'} />
        <View>
          <Text style={[s.bannerTitle, over && { color: '#D92D2D' }]}>{over ? 'Limit exceeded' : 'Within the limit'}</Text>
          <Text style={s.sub}>{`${fmtMins(used)}  •  Limit: ${fmtMins(who.limit)}`}</Text>
        </View>
      </View>

      <View style={s.card}>
        <Text style={s.head}>App Usage</Text>
        {who.apps.map((a) => (
          <View key={a.pkg} style={s.row}>
            <Icon app={a} size={32} />
            <Text style={s.value}>{`${fmtMins(a.days[0])}  •  ${used ? Math.round((a.days[0] / used) * 100) : 0}%`}</Text>
          </View>
        ))}
        <Trend totals={totals} limit={who.limit} />
      </View>

      {over && (
        <View style={s.note}>
          <Ionicons name="mail" size={28} color="#0E8FB0" />
          <Text style={s.noteText}>{`${name} is spending ${fmtMins(used - who.limit)} more than the limit.`}</Text>
        </View>
      )}
      <TealButton big label={action} onPress={onAction} />
    </RefreshScroll>
  );
}

/**
 * On this phone the only person with data is its owner, so this shows the referee's view of them and sends it by email.
 * A referee's or partner's own phone needs the server: pass their Subject and a remind action to PersonProgress then.
 */
export const Screen8RefereeAlert: React.FC = () => {
  const { showToast, state, goTo } = useMomi();
  const me = useMySubject();
  const send = () => {
    if (!state.refereeEmail) { showToast('Add your referee’s email'); return goTo(4); }
    const used = sum(me.apps.map((a) => a.days[0]));
    email(state.refereeEmail, `${me.name || 'My'} screen time today`, `${fmtMins(used)} of ${fmtMins(me.limit)}\n${me.apps.map((a) => `${a.label}: ${fmtMins(a.days[0])}`).join('\n')}`)
      .catch(() => showToast('No email app found'));
  };
  return <PersonProgress who={me} action="Send to my referee" onAction={send} />;
};

const card = { backgroundColor: '#FFFFFF', borderRadius: 24, padding: 16, gap: 10, boxShadow: '0px 8px 22px rgba(20,150,170,0.09)' } as const;
const s = StyleSheet.create({
  scroll: { flex: 1 },
  pad: { paddingHorizontal: 20, paddingBottom: 32, gap: 14 },
  card,
  chart: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  axis: { height: 112, justifyContent: 'space-between' },
  tick: { fontSize: 11.5, fontWeight: '600', color: SOFT },
  head: { fontSize: 17, fontWeight: '800', color: INK },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 36 },
  name: { flex: 1, fontSize: 14.5, fontWeight: '700', color: SOFT },
  value: { fontSize: 15, fontWeight: '800', color: INK },
  percent: { width: 46, textAlign: 'right' },
  track: { flex: 1, height: 11, borderRadius: 6, backgroundColor: '#EEF4F6', overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 6 },
  saved: { flexDirection: 'row', alignItems: 'center', gap: 18, padding: 18, borderRadius: 24, backgroundColor: '#DDF8E0' },
  savedBig: { fontSize: 32, fontWeight: '900', color: INK },
  savedLabel: { fontSize: 16, fontWeight: '700', color: INK },
  savedSmall: { fontSize: 13, fontWeight: '600', color: SOFT, marginTop: 2 },
  praise: { backgroundColor: '#DDF8E0', borderRadius: 20, padding: 14, alignItems: 'center' },
  praiseText: { fontSize: 14.5, fontWeight: '800', color: '#14532D' },
  person: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  title: { fontSize: 22, fontWeight: '900', color: INK },
  sub: { fontSize: 13.5, fontWeight: '600', color: SOFT, marginTop: 2 },
  banner: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: 22 },
  bannerTitle: { fontSize: 19, fontWeight: '900', color: '#14532D' },
  days: { flexDirection: 'row', justifyContent: 'space-between' },
  note: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: 20, backgroundColor: '#E3F6FD' },
  noteText: { flex: 1, fontSize: 14.5, fontWeight: '700', color: INK },
});
