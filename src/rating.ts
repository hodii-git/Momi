// Plan and rules: BUILD_PLAN.md at the repository root (P5-03). Asks for a store rating after a good moment, using the store's own prompt.
import { useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as StoreReview from 'expo-store-review';
import type { Log } from './history';
import { timeToAsk } from './ratingRule';
import type { Asked } from './ratingRule';

const KEY = 'momi.rating';
let busy = false;
/** Asks once if it is time. The store decides whether a box really appears; the ask is counted either way, so we never push. */
export async function askIfGoodMoment(log: Log) {
  if (busy) return;
  busy = true;
  try {
    const asked: Asked = JSON.parse((await AsyncStorage.getItem(KEY)) || '{"times":0,"last":0}');
    if (!timeToAsk(log, asked)) return;
    if (!(await StoreReview.isAvailableAsync())) return;
    await AsyncStorage.setItem(KEY, JSON.stringify({ times: asked.times + 1, last: Date.now() }));
    await StoreReview.requestReview();
  } catch {} finally { busy = false; }
}

/** Call once from the app's state holder. Waits a few seconds after the home screen is ready so it never lands on top of something else. */
export function useRating(log: Log, active: boolean) {
  useEffect(() => {
    if (!active) return;
    const t = setTimeout(() => { askIfGoodMoment(log); }, 6000);
    return () => clearTimeout(t);
  }, [log, active]);
}
