// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
import React, { useRef, useState } from 'react';
import { ScrollView, ScrollViewProps, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { refreshUsage } from '../usage';
import { nextVisit } from './Coach';
import { Loader } from './Loader';
import { Fade } from './Fade';
import { Sky } from './Sky';

/** How far the finger must travel, from the very top of the page, before letting go refreshes. */
const PULL = 170;

export function RefreshScroll({ children, style, header, scrollRef, ...p }: ScrollViewProps & { header?: React.ReactNode; scrollRef?: React.Ref<React.ComponentRef<typeof ScrollView>> }) {
  const [busy, setBusy] = useState(false);
  const [pull, setPull] = useState(0);
  const y = useRef(0);
  const fromTop = useRef(false);
  const refresh = async () => {
    setBusy(true);
    await Promise.all([refreshUsage(), new Promise((r) => setTimeout(r, 900))]);
    nextVisit();
    setBusy(false);
  };
  const scroll = Gesture.Native();
  const drag = Gesture.Pan().runOnJS(true).activeOffsetY(16).failOffsetX([-24, 24]).simultaneousWithExternalGesture(scroll)
    .onBegin(() => { fromTop.current = y.current <= 0; })
    .onUpdate((e) => setPull(fromTop.current && y.current <= 0 ? Math.max(0, e.translationY) : 0))
    .onEnd((e) => { if (!busy && fromTop.current && y.current <= 0 && e.translationY >= PULL) refresh(); })
    .onFinalize(() => setPull(0));
  return (
    <GestureDetector gesture={drag}>
      <View style={{ flex: 1 }}>
        <Sky />
        {!!header && <><View style={{ zIndex: 2, backgroundColor: '#FAFEFF' }}>{header}</View><Fade edge="top" /></>}
        <GestureDetector gesture={scroll}>
          <ScrollView {...p} ref={scrollRef} contentContainerStyle={[p.contentContainerStyle, !!header && { paddingTop: 22 }]} style={style} overScrollMode="never" bounces={false} scrollEventThrottle={16} onScroll={(e) => { y.current = e.nativeEvent.contentOffset.y; }}>
            {pull > 30 && !busy && <View style={{ zIndex: 3, height: Math.min(56, pull / 3), overflow: 'hidden', opacity: Math.min(1, pull / PULL) }}><Loader /></View>}
            {busy && <Loader style={{ zIndex: 3 }} />}
            {children}
          </ScrollView>
        </GestureDetector>
      </View>
    </GestureDetector>
  );
}
