// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
import { EmptyState } from '../components/EmptyState';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../components/Text';
import { Page } from '../components/Page';
import { Header } from '../components/Header';
import { Press, Rise } from '../components/Motion';
import { useMomi, isReferee } from '../context/MomiContext';
import { useNotices } from '../notices';

export const Notifications: React.FC = () => {
  const { state, goTo, set } = useMomi();
  const notices = useNotices();
  return (
    <Page top={<Header title="Notifications" back={isReferee(state) ? 21 : 29} />}>
      {notices.length === 0 && <EmptyState title="You are all caught up" text="New notices will show up here." mood="owl.happy" />}
      {notices.map((n, i) => (
        <Rise key={n.id} delay={i * 70}>
          <Press onPress={() => { set({ page: n.page ?? 'edit', focus: '' }); goTo(n.go); }} style={[styles.card, n.urgent && styles.urgent]}>
            <Text style={{ fontSize: 24 }}>{n.icon}</Text>
            <View style={{ flex: 1 }}><Text style={styles.title}>{n.title}</Text><Text style={styles.body}>{n.body}</Text></View>
            <Text style={styles.body}>›</Text>
          </Press>
        </Rise>
      ))}
    </Page>
  );
};

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: 22, backgroundColor: '#FFFFFF', borderWidth: 1.5, borderColor: '#E8F3F5' },
  urgent: { borderColor: '#FFB4B4', backgroundColor: '#FFF6F6' },
  title: { fontSize: 15, fontWeight: '800', color: '#14213D' },
  body: { fontSize: 13, fontWeight: '600', color: '#64748B' },
});
