import React, { useEffect } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';
import { Text } from './Text';
import { Page } from './Page';
import { OutlineButton } from './Common';
import { PRIVACY, PRIVACY_DATE } from '../privacy';

export function PrivacyPage({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { onClose(); return true; });
    return () => sub.remove();
  }, [onClose]);
  return (
    <Page top={<Text style={s.title}>Privacy policy</Text>} footer={<OutlineButton label="Close" onPress={onClose} />}>
      <Text style={[s.body, { paddingHorizontal: 16 }]}>{`Last updated ${PRIVACY_DATE}`}</Text>
      {PRIVACY.map(([head, body]) => (
        <View key={head} style={s.card}><Text style={s.head}>{head}</Text><Text style={s.body}>{body}</Text></View>
      ))}
    </Page>
  );
}

const s = StyleSheet.create({
  title: { fontSize: 24, fontWeight: '900', color: '#0C1A4B', textAlign: 'center', paddingTop: 20 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 22, padding: 16, gap: 6 },
  head: { fontSize: 16, fontWeight: '900', color: '#0C1A4B' },
  body: { fontSize: 14, lineHeight: 21, fontWeight: '600', color: '#35436C' },
});
