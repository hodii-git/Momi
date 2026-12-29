// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
import { useEffect, useSyncExternalStore } from 'react';

/** The colour the wave ends on, so the strip behind the phone's own buttons can carry it on. */
export const WAVE_FOOT = '#C6F3FC';

let waves = 0;
const listeners = new Set<() => void>();
const count = (by: number) => { waves += by; listeners.forEach((l) => l()); };
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

/** Called by the wave while it is on screen. */
export function useWaveOnScreen() {
  useEffect(() => { count(1); return () => count(-1); }, []);
}
export const useHasWave = () => useSyncExternalStore(subscribe, () => waves > 0, () => waves > 0);
