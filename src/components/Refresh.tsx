import React, { useState } from 'react';
import { RefreshControl, ScrollView, ScrollViewProps } from 'react-native';
import { refreshUsage } from '../usage';
import { Loader } from './Loader';

/** A scrolling page that can be pulled down to read the phone's numbers again, showing MOMI's own loader. */
export function RefreshScroll({ children, ...p }: ScrollViewProps) {
  const [busy, setBusy] = useState(false);
  const refresh = async () => {
    setBusy(true);
    await Promise.all([refreshUsage(), new Promise((r) => setTimeout(r, 900))]);
    setBusy(false);
  };
  return (
    <ScrollView {...p} refreshControl={
      // The phone detects the pull; its own spinner is kept out of sight
      <RefreshControl refreshing={false} onRefresh={refresh} progressViewOffset={-200} tintColor="transparent" colors={['transparent']} progressBackgroundColor="transparent" />
    }>
      {busy && <Loader />}
      {children}
    </ScrollView>
  );
}
