import React, { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react';
import { AppState as NativeState } from 'react-native';
import Usage from '../../modules/momi-usage';
import * as Notifications from 'expo-notifications';
import { load, save, expired, trialEnd, remindTrial } from '../store';
import { KNOWN, knownId, allGranted, usePermissions, useUsage, minutesOf } from '../usage';
import { keyAgo } from '../history';
import type { CharacterType } from '../components/CharacterAvatar';
import { AppState, ScreenId, ModeId, AppId, RelationshipType, CrewMember } from '../types';

export const CREW_GRID: CrewMember[] = [
  { id: 'refereeBear', name: 'Coach Bear', rarity: 'Epic', unlocked: true },
  { id: 'peacock', name: 'Pip Peacock', rarity: 'Rare', unlocked: true },
  { id: 'octopus', name: 'Ollie Octo', rarity: 'Rare', unlocked: true },
  { id: 'panda', name: 'Alex Panda', rarity: 'Epic', unlocked: true },
  { id: 'sloth', name: 'Barnaby Bear', rarity: 'Common', unlocked: true },
  { id: 'polarBear', name: 'Frosty Polar', rarity: 'Rare', unlocked: true },
  { id: 'monkey', name: 'Milo Monkey', rarity: 'Common', unlocked: true },
  { id: 'fox', name: 'Foxy Fern', rarity: 'Rare', unlocked: true },
  { id: 'locked', name: 'Secret Friend', rarity: 'Secret', unlocked: false },
];

interface MomiContextValue {
  state: AppState;
  toastMessage: string | null;
  showToast: (msg: string) => void;
  goTo: (num: ScreenId, pushHistory?: boolean) => void;
  goBack: (fallback?: ScreenId) => void;
  setSelectedMode: (mode: ModeId) => void;
  toggleApp: (app: AppId) => void;
  stepDailyLimit: (delta: number) => void;
  setDailyLimitMinutes: (mins: number) => void;
  setRefereeEmail: (email: string) => void;
  setRelationship: (rel: RelationshipType) => void;
  setFeaturedCrewId: (id: string) => void;
  set: (patch: Partial<AppState>) => void;
  cheer: (text: string, char: CharacterType, then: () => void) => void;
  speech: { text: string; char: CharacterType; then: () => void; id: number } | null;
  startTrial: () => void;
  reset: () => void;
  locked: boolean;
  wentBack: { current: boolean };
  ready: boolean;
}

const initialState: AppState = {
  screen: 1,
  history: [],
  selectedMode: 'referee',
  selectedApps: { tiktok: true, instagram: true, youtube: true },
  dailyLimitMinutes: 120,
  refereeEmail: '',
  relationship: 'Friend',
  featuredCrewId: 'mamaMomi',
  answers: {},
  question: 0,
  apps: Object.keys(KNOWN).map((k) => ({ pkg: KNOWN[k][0], label: k === 'tiktok' ? 'TikTok' : k === 'youtube' ? 'YouTube' : 'Instagram' })),
  onboarded: false,
  trialStart: 0,
  lastSeen: 0,
  appLimits: {},
  log: {},
  page: 'edit',
  pausedUntil: 0,
  offDays: [],
  bedtime: { on: false, start: 22 * 60, end: 6 * 60 },
  reminder: { on: false, time: 20 * 60 },
  plan: 'Yearly',
};

const MomiContext = createContext<MomiContextValue | null>(null);

export const MomiProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AppState>(initialState);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const wentBack = useRef(false);
  const [ready, setReady] = useState(false);
  const [speech, setSpeech] = useState<MomiContextValue['speech']>(null);
  const { perms } = usePermissions();
  const set = useCallback((patch: Partial<AppState>) => setState((prev) => ({ ...prev, ...patch })), []);
  const cheer = useCallback((text: string, char: CharacterType, then: () => void) => setSpeech({ text, char, id: Date.now(), then: () => { setSpeech(null); then(); } }), []);

  useEffect(() => {
    load().then((saved) => {
      setState((prev) => {
        const next = { ...prev, ...saved, history: [] };
        if (next.onboarded) next.screen = 5;
        return next;
      });
      setReady(true);
    });
  }, []);
  useEffect(() => { if (ready) save(state); }, [ready, state]);
  useEffect(() => {
    const touch = () => setState((p) => ({ ...p, lastSeen: Math.max(p.lastSeen, Date.now()) }));
    const sub = NativeState.addEventListener('change', (s) => s === 'active' && touch());
    const timer = setInterval(touch, 60000);
    return () => { sub.remove(); clearInterval(timer); };
  }, []);

  // Android forgets old usage, so each day is kept here
  const usage = useUsage();
  useEffect(() => {
    if (!ready || !state.onboarded || !usage.length) return;
    setState((p) => {
      const log = { ...p.log };
      const joined = new Date(p.trialStart).setHours(0, 0, 0, 0);
      usage.forEach((minutes, ago) => {
        const date = new Date(); date.setHours(12); date.setDate(date.getDate() - ago);
        if (date.getTime() < joined) return;
        const key = keyAgo(ago);
        const old = log[key];
        const apps = Object.fromEntries(p.apps.map((a) => [a.pkg, Math.max(minutesOf(minutes, a.pkg), old?.apps[a.pkg] || 0)]));
        // Past days keep the limits they were played under
        log[key] = ago && old ? { ...old, apps: { ...apps, ...old.apps } } : { apps, limit: p.dailyLimitMinutes, limits: p.appLimits, off: p.offDays.includes(date.getDay()) };
      });
      return { ...p, log };
    });
  }, [ready, usage, state.onboarded, state.apps, state.dailyLimitMinutes, state.appLimits, state.offDays]);

  const locked = expired(state.trialStart, state.lastSeen);
  const active = ready && state.onboarded && !locked && allGranted(perms);
  useEffect(() => {
    if (!ready) return;
    // TikTok ships under two package names
    const pkgs = state.apps.flatMap((a) => { const id = knownId(a.pkg); return id ? KNOWN[id] : [a.pkg]; });
    const bed = state.bedtime;
    Usage.watch(pkgs, active ? trialEnd(state.trialStart) : 0, JSON.stringify({
      minutes: state.dailyLimitMinutes, pausedUntil: state.pausedUntil, offDays: state.offDays, bedStart: bed.on ? bed.start : -1, bedEnd: bed.on ? bed.end : -1,
      groups: state.apps.filter((a) => state.appLimits[a.pkg]).map((a) => { const id = knownId(a.pkg); return { pkgs: id ? KNOWN[id] : [a.pkg], limit: state.appLimits[a.pkg] }; }),
    }));
  }, [ready, active, state.apps, state.dailyLimitMinutes, state.trialStart, state.pausedUntil, state.offDays, state.bedtime, state.appLimits]);
  // A permission switched off later brings the permissions screen back
  useEffect(() => {
    if (ready && state.onboarded && perms && !allGranted(perms) && state.screen !== 14 && state.screen !== 1) setState((p) => ({ ...p, screen: 14 }));
  }, [ready, state.onboarded, perms, state.screen]);

  const reset = useCallback(async () => {
    await Notifications.cancelAllScheduledNotificationsAsync().catch(() => {});
    // The trial dates stay, so erasing does not start a new free week
    setState((p) => ({ ...initialState, trialStart: p.trialStart, lastSeen: p.lastSeen }));
  }, []);

  const startTrial = useCallback(() => {
    const now = Date.now();
    setState((p) => ({ ...p, trialStart: p.trialStart || now, lastSeen: Math.max(p.lastSeen, now), onboarded: true, screen: 5, history: [] }));
    remindTrial(now).catch(() => {});
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastMessage(null), 2200);
  }, []);

  const goTo = useCallback((num: ScreenId, pushHistory = true) => {
    wentBack.current = false;
    setState((prev) => ({
      ...prev,
      history: pushHistory && prev.screen !== num ? [...prev.history, prev.screen] : prev.history,
      screen: num,
    }));
  }, []);

  const goBack = useCallback((fallback: ScreenId = 1) => {
    wentBack.current = true;
    setState((prev) => {
      const nextHistory = [...prev.history];
      const target = nextHistory.pop() ?? fallback;
      return { ...prev, history: nextHistory, screen: target };
    });
  }, []);

  const setSelectedMode = useCallback((selectedMode: ModeId) => {
    setState((prev) => ({ ...prev, selectedMode }));
  }, []);

  const toggleApp = useCallback((app: AppId) => {
    setState((prev) => ({
      ...prev,
      apps: prev.apps.some((a) => knownId(a.pkg) === app)
        ? prev.apps.filter((a) => knownId(a.pkg) !== app)
        : [...prev.apps, { pkg: KNOWN[app][0], label: app === 'tiktok' ? 'TikTok' : app === 'youtube' ? 'YouTube' : 'Instagram' }],
    }));
  }, []);

  const stepDailyLimit = useCallback((delta: number) => {
    setState((prev) => ({
      ...prev,
      dailyLimitMinutes: Math.max(30, Math.min(300, prev.dailyLimitMinutes + delta)),
    }));
  }, []);

  const setDailyLimitMinutes = useCallback((mins: number) => {
    setState((prev) => ({ ...prev, dailyLimitMinutes: Math.max(30, Math.min(300, mins)) }));
  }, []);

  const setRefereeEmail = useCallback((refereeEmail: string) => {
    setState((prev) => ({ ...prev, refereeEmail }));
  }, []);

  const setRelationship = useCallback((relationship: RelationshipType) => {
    setState((prev) => ({ ...prev, relationship }));
  }, []);

  const setFeaturedCrewId = useCallback((featuredCrewId: string) => {
    setState((prev) => ({ ...prev, featuredCrewId }));
  }, []);

  return (
    <MomiContext.Provider
      value={{
        state,
        toastMessage,
        showToast,
        goTo,
        goBack,
        setSelectedMode,
        toggleApp,
        stepDailyLimit,
        setDailyLimitMinutes,
        setRefereeEmail,
        setRelationship,
        setFeaturedCrewId,
        set,
        cheer,
        speech,
        startTrial,
        reset,
        locked,
        wentBack,
        ready,
      }}
    >
      {children}
    </MomiContext.Provider>
  );
};

export const useMomi = () => {
  const ctx = useContext(MomiContext);
  if (!ctx) throw new Error('useMomi must be used inside MomiProvider');
  return ctx;
};

export function fmtMins(m: number): string {
  return `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m`;
}
