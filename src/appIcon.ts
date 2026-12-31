import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import Usage from '../modules/momi-usage';
import { iconMood } from './iconMood';
import { minutesOf } from './usage';

type State = { apps?: { pkg: string }[]; dailyLimitMinutes: number };

/** Changes the launcher icon to match today. Does nothing where the phone cannot (web, old builds). */
export async function updateIcon(state: State) {
  if (!state.apps?.length) return;
  try {
    const [today] = await Usage.usage(1);
    if (!today) return;
    const used = state.apps.reduce((n, a) => n + minutesOf(today, a.pkg), 0);
    Usage.icon(iconMood(used, state.dailyLimitMinutes, new Date().getHours()));
  } catch {
    // The icon is decoration: it must never stop anything else
  }
}

/** Switches when Momi is left, not while it is being used: some phones close an app whose icon changes. */
export function useAppIcon(state: State) {
  const latest = useRef(state);
  latest.current = state;
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => { if (s === 'background') updateIcon(latest.current); });
    return () => sub.remove();
  }, []);
}
