// Plan and rules: BUILD_PLAN.md at the repository root. A long list that can take you to your own row.
import { useRef, type ComponentRef } from 'react';
import { ScrollView, type LayoutChangeEvent } from 'react-native';

/** Put `scrollRef` on the page's RefreshScroll, `onList` on the card that holds the rows, `onMine` on your own row, and call `find` from a button. */
export function useFindMe() {
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const list = useRef(0), mine = useRef<number | null>(null);
  return {
    scrollRef,
    onList: (e: LayoutChangeEvent) => { list.current = e.nativeEvent.layout.y; },
    onMine: (e: LayoutChangeEvent) => { mine.current = e.nativeEvent.layout.y; },
    find: () => { if (mine.current !== null) scrollRef.current?.scrollTo({ y: Math.max(0, list.current + mine.current - 160), animated: true }); },
  };
}
