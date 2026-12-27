import React, { useState } from 'react';
import { Image, Modal, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from './Text';
import { Press, Rise } from './Motion';
import { AppIcon, TealButton, OutlineButton } from './Common';
import { Frame } from './Frame';
import { useMomi, fmtMins } from '../context/MomiContext';
import { knownId } from '../usage';

export const Icon: React.FC<{ app: { pkg: string; icon?: string; label: string }; size: number }> = ({ app, size }) => {
  const id = knownId(app.pkg);
  if (id) return <AppIcon type={id} size={size} />;
  return app.icon ? <Image source={{ uri: app.icon }} style={{ width: size, height: size }} /> : <View style={{ width: size, height: size }} />;
};

export function Popup({ title, body, children }: { title: string; body: string; children: React.ReactNode }) {
  return (
    <Modal transparent animationType="fade">
      <Frame clear>
        <View style={styles.shade}>
          <Rise style={styles.popup}>
            <Text style={styles.title}>{title}</Text>
            <Text style={styles.body}>{body}</Text>
            {children}
          </Rise>
        </View>
      </Frame>
    </Modal>
  );
}

function Stepper({ value, onStep }: { value: string; onStep: (d: number) => void }) {
  return (
    <View style={styles.stepper}>
      <Press onPress={() => onStep(-15)} style={styles.step}><Text style={styles.stepText}>−</Text></Press>
      <Text style={styles.value}>{value}</Text>
      <Press onPress={() => onStep(15)} style={styles.step}><Text style={styles.stepText}>+</Text></Press>
    </View>
  );
}

/** One total for all chosen apps, plus an optional limit for each. Nothing changes until save(). */
export function useLimitEditor(onSaved: (total: number) => void) {
  const { state, set, showToast } = useMomi();
  const [base, setBase] = useState(state.dailyLimitMinutes);
  const [each, setEach] = useState<Record<string, number>>(state.appLimits);
  const [auto, setAuto] = useState(false);
  const [over, setOver] = useState<{ base: number; each: Record<string, number> } | null>(null);
  const [saved, setSaved] = useState<number | null>(null);

  // Limits of apps that are no longer chosen do not count
  const picked = (limits: Record<string, number>) => Object.fromEntries(Object.entries(limits).filter(([k]) => state.apps.some((a) => a.pkg === k)));
  const sum = (limits: Record<string, number>) => Object.values(picked(limits)).reduce((a, b) => a + b, 0);
  const total = auto ? Math.max(base, sum(each)) : base;

  const change = (nextBase: number, nextEach: Record<string, number>) => {
    if (!auto && sum(nextEach) > nextBase) return setOver({ base: nextBase, each: nextEach });
    setBase(nextBase);
    setEach(nextEach);
  };
  const stepApp = (pkg: string, d: number) => {
    const next = { ...each };
    const value = next[pkg] === undefined ? (d > 0 ? 30 : 0) : next[pkg] + d;
    if (value < 15) delete next[pkg]; else next[pkg] = Math.min(720, value);
    change(base, next);
  };
  const save = (quiet?: boolean) => {
    if (!state.apps.length) return showToast('Pick at least one app');
    set({ dailyLimitMinutes: total, appLimits: picked(each) });
    if (quiet === true) showToast('Saved ✓'); else setSaved(total);
  };
  const dirty = total !== state.dailyLimitMinutes || JSON.stringify(picked(each)) !== JSON.stringify(picked(state.appLimits));

  const cards = (
    <View style={{ gap: 10 }}>
      <View style={styles.card}>
        <Text style={styles.caption}>Total for all chosen apps</Text>
        <Stepper value={fmtMins(total)} onStep={(d) => { const v = Math.max(15, Math.min(720, total + d)); if (auto && v < sum(each)) return showToast('Lower an app first'); change(v, each); }} />
        {auto && <Text style={styles.note}>Your total is adjusting as you edit</Text>}
      </View>
      <View style={styles.card}>
        <Text style={styles.caption}>Time for each app</Text>
        <ScrollView style={{ maxHeight: ROW * 5 }} nestedScrollEnabled>
        {state.apps.map((a) => (
          <View key={a.pkg} style={styles.row}>
            <Icon app={a} size={34} />
            <Text style={styles.name} numberOfLines={1}>{a.label}</Text>
            <Stepper value={each[a.pkg] ? fmtMins(each[a.pkg]) : 'Shared'} onStep={(d) => stepApp(a.pkg, d)} />
          </View>
        ))}
        </ScrollView>
        <Text style={styles.note}>“Shared” apps use what is left of the total.</Text>
      </View>
    </View>
  );
  const popups = (
    <>
      {over && (
        <Popup title="You’ve hit your total" body={`Your app times add up to ${fmtMins(sum(over.each))}, but your total for all apps is ${fmtMins(over.base)}.`}>
          <TealButton label="Adjust total automatically" onPress={() => { setAuto(true); setBase(over.base); setEach(over.each); setOver(null); }} />
          <OutlineButton label="Keep my total" onPress={() => setOver(null)} />
        </Popup>
      )}
      {saved !== null && (
        <Popup title="Limits saved ✓" body={`Your new total is ${fmtMins(saved)} a day.`}>
          <TealButton label="Great" onPress={() => { setSaved(null); setAuto(false); setBase(saved); onSaved(saved); }} />
        </Popup>
      )}
    </>
  );
  return { cards, popups, save, dirty };
}

export const ROW = 50;

const styles = StyleSheet.create({
  card: { backgroundColor: 'rgba(255,255,255,0.88)', borderRadius: 22, borderWidth: 1.5, borderColor: '#E8F3F5', padding: 14, gap: 10 },
  caption: { textAlign: 'center', fontWeight: '700', color: '#64748B' },
  note: { textAlign: 'center', fontSize: 11, fontWeight: '700', color: '#009D9D' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, height: ROW },
  name: { flex: 1, fontSize: 14, fontWeight: '800', color: '#14213D' },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  step: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#E6F7F7', alignItems: 'center', justifyContent: 'center' },
  stepText: { fontSize: 20, fontWeight: '800', color: '#009D9D' },
  value: { minWidth: 72, textAlign: 'center', fontSize: 17, fontWeight: '900', color: '#14213D' },
  shade: { flex: 1, backgroundColor: 'rgba(20,33,61,0.55)', justifyContent: 'center', padding: 28 },
  popup: { backgroundColor: '#FFFFFF', borderRadius: 28, padding: 22, gap: 12 },
  title: { fontSize: 21, fontWeight: '900', color: '#14213D', textAlign: 'center' },
  body: { fontSize: 14, fontWeight: '600', color: '#64748B', textAlign: 'center', lineHeight: 20 },
});
