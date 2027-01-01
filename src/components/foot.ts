// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
/** What reaches the bottom of the screen, so the strip behind the phone's own buttons is the same colour. */
import { useEffect, useSyncExternalStore } from 'react';

/** Listed from the top layer down: the first one on screen wins. */
const FEET = {
  tabs: '#FAFEFF',
  wave: '#C6F3FC',
  /** The cloud along the bottom of Sky, as it looks over the gradient behind it */
  sky: '#DFF8FA',
} as const;
export type Foot = keyof typeof FEET;
export const WAVE_FOOT = FEET.wave;

const on: Record<Foot, number> = { tabs: 0, wave: 0, sky: 0 };
const listeners = new Set<() => void>();
const count = (kind: Foot, by: number) => { on[kind] += by; listeners.forEach((l) => l()); };
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
const colour = () => { const kind = (Object.keys(FEET) as Foot[]).find((k) => on[k] > 0); return kind ? FEET[kind] : null; };

/** Called by whatever sits at the bottom, while it is on screen. */
export function useFoot(kind: Foot, shown = true) {
  useEffect(() => {
    if (!shown) return;
    count(kind, 1);
    return () => count(kind, -1);
  }, [kind, shown]);
}

// The same for the strip behind the phone's status bar, for a page that is not the usual white at the top
let head: string | null = null;
export function useHead(color: string) {
  useEffect(() => {
    head = color;
    listeners.forEach((l) => l());
    return () => { head = null; listeners.forEach((l) => l()); };
  }, [color]);
}
const headColour = () => head;
export const useHeadColor = () => useSyncExternalStore(subscribe, headColour, headColour);

export const useFootColor = () => useSyncExternalStore(subscribe, colour, colour);
