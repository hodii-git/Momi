import React, { useRef, useState } from 'react';
import { ScrollView, ScrollViewProps, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { refreshUsage } from '../usage';
import { nextVisit } from './Coach';
import { Loader } from './Loader';
import { Text } from './Text';

/** How far the finger must travel, from the very top of the page, before letting go refreshes. */
const PULL = 170;

export function RefreshScroll({ children, style, ...p }: ScrollViewProps) {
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
        <GestureDetector gesture={scroll}>
          <ScrollView {...p} style={style} overScrollMode="never" bounces={false} scrollEventThrottle={16} onScroll={(e) => { y.current = e.nativeEvent.contentOffset.y; }}>
            {pull > 30 && !busy && (
              <View style={{ height: Math.min(60, pull / 3), justifyContent: 'center', alignItems: 'center' }}>
                <Text style={{ color: '#009D9D', fontWeight: '800', fontSize: 12 }}>{pull >= PULL ? 'Let go to refresh' : 'Keep pulling…'}</Text>
              </View>)}
            {busy && <Loader />}
            {children}
          </ScrollView>
        </GestureDetector>
      </View>
    </GestureDetector>
  );
}
