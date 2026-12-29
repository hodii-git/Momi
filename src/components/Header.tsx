// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from './Text';
import { BackButton, COLORS } from './Common';
import { Press } from './Motion';
import { useMomi } from '../context/MomiContext';
import { useNotices } from '../notices';
import { ScreenId } from '../types';

/** One row on every screen: back (or the logo) on the left, the title in the middle, an action on the right. */
export function Header({ title, back, left, right }: { title?: string; back?: ScreenId; left?: React.ReactNode; right?: React.ReactNode }) {
  return (
    <View style={styles.row}>
      {!!title && (
        <View style={styles.middle} pointerEvents="none">
          <Text numberOfLines={2} adjustsFontSizeToFit style={styles.title}>{title}</Text>
        </View>
      )}
      <View>{left ?? (back !== undefined && <BackButton fallback={back} />)}</View>
      <View>{right}</View>
    </View>
  );
}

export function Bell() {
  const { goTo } = useMomi();
  const urgent = useNotices().filter((n) => n.urgent).length;
  return (
    <Press accessibilityLabel="Notifications" onPress={() => goTo(17)} style={styles.bell}>
      <Ionicons name="notifications-outline" size={30} color={COLORS.navy} />
      {urgent > 0 && <View style={styles.badge}><Text style={styles.badgeText}>{urgent}</Text></View>}
    </Press>
  );
}

const styles = StyleSheet.create({
  row: { height: 64, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16 },
  middle: { position: 'absolute', left: 62, right: 62, top: 0, bottom: 0, justifyContent: 'center' },
  title: { fontSize: 20, lineHeight: 24, fontWeight: '900', color: COLORS.navy, textAlign: 'center' },
  bell: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', top: 1, right: 1, minWidth: 17, height: 17, borderRadius: 9, backgroundColor: COLORS.redFg, alignItems: 'center', justifyContent: 'center' },
  badgeText: { color: '#FFFFFF', fontSize: 10, fontWeight: '900' },
});
