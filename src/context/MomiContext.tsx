// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
import React, { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react';
import { AppState as NativeState } from 'react-native';
import Usage from '../../modules/momi-usage';
import * as Notifications from 'expo-notifications';
import { load, save, expired, trialEnd, remindTrial } from '../store';
import { useSync } from '../sync';
import { randomFriend } from '../components/avatars';
import { useRating } from '../rating';
import { clearDays } from '../storedDays';
import { API, ensureAccount, signedIn, claimTrial } from '../api';
import { mergeUsage } from '../merge';
import { KNOWN, knownId, allGranted, usePermissions, useUsage } from '../usage';
import { deleteAccount } from '../api';
import type { CharacterType } from '../components/CharacterAvatar';
import { AppState, ScreenId, ModeId, AppId, RelationshipType } from '../types';

type Guard = { valid: boolean; save: (stay?: boolean) => void } | null;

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
  setRelationship: (rel: RelationshipType) => void;
  setFeaturedCrewId: (id: string) => void;
  set: (patch: Partial<AppState>) => void;
  cheer: (text: string, char: CharacterType, then: () => void) => void;
  speech: { text: string; char: CharacterType; then: () => void; id: number; goBack?: () => void } | null;
  startTrial: () => void;
  reset: () => void;
  locked: boolean;
  wentBack: { current: boolean };
  ready: boolean;
  step: (question: number) => void;
  back: () => boolean;
  guard: { current: Guard };
  leaving: (() => void) | null;
  setLeaving: (go: (() => void) | null) => void;
}

const initialState: AppState = {
  screen: 1,
  history: [],
  selectedMode: 'referee',
  selectedApps: { tiktok: true, instagram: true, youtube: true },
  dailyLimitMinutes: 120,
  role: 'user',
  invited: false,
  pendingInvite: '',
  watch: null,
  refereeDone: false,
  watching: false,
  relationship: 'Friend',
  featuredCrewId: randomFriend(), // an install that already saved its own choice keeps it (see load below)
  opens: 0,
  answers: {},
  question: 0,
  focus: '',
  said: {},
  apps: Object.keys(KNOWN).map((k) => ({ pkg: KNOWN[k][0], label: k === 'tiktok' ? 'TikTok' : k === 'youtube' ? 'YouTube' : 'Instagram' })),
  onboarded: false,
  trialStart: 0,
  lastSeen: 0,
  appLimits: {},
  log: {},
  page: 'edit',
  pausedUntil: 0,
  sites: [],
  offDays: [],
  bedtime: { on: false, start: 22 * 60, end: 6 * 60 },
  reminder: { on: false, time: 20 * 60 },
  plan: 'Yearly',
  welcomed: false,
};

const MomiContext = createContext<MomiContextValue | null>(null);

/** Someone who only watches others: they never set limits of their own. */
export const isReferee = (p: AppState) => p.refereeDone && !p.onboarded;

// Pages only sign-up uses. They count as sign-up even on a phone that has finished it before (after Log out, or a referee link).
const inSignUp = (p: AppState) => p.screen !== 1 && !p.refereeDone && (!p.onboarded || [11, 12, 15, 18, 19].includes(p.screen));

export const MomiProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AppState>(initialState);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const wentBack = useRef(false);
  const [ready, setReady] = useState(false);
  const [speech, setSpeech] = useState<MomiContextValue['speech']>(null);
  const { perms } = usePermissions();
  const set = useCallback((patch: Partial<AppState>) => setState((prev) => ({ ...prev, ...patch })), []);
  const keyOf = (screen: number, question: number) => (screen === 11 ? `11:${question}` : `${screen}`);
  const cheer = useCallback((text: string, char: CharacterType, then: () => void) => {
    // Kept during sign-up, so Back can show it again
    setState((p) => (p.onboarded ? p : { ...p, said: { ...p.said, [keyOf(p.screen, p.question)]: { text, char } } }));
    setSpeech({ text, char, id: Date.now(), then: () => { setSpeech(null); then(); } });
  }, []);

  useEffect(() => {
    load().then((saved) => {
      setState((prev) => {
        // Reopened within five minutes is the same session: stay put, with Back intact. Later, start at the top.
        const same = Date.now() - (saved.lastActive || 0) < 5 * 60000;
        const next = { ...prev, ...saved, history: same ? saved.history || [] : [] };
        // The first opening shows the panda; each one after it, the next friend
        next.opens = saved.opens === undefined ? 0 : saved.opens + 1;
        // Installs from before invite links had a referee's email instead
        next.invited = saved.invited ?? !!saved.refereeEmail;
        if (next.onboarded && !same) next.screen = 29;
        else if (next.refereeDone && !same) next.screen = 21;
        return next;
      });
      setReady(true);
    });
  }, []);
  useEffect(() => { if (ready) save({ ...state, lastActive: Date.now() }); }, [ready, state]);
  useEffect(() => {
    const touch = () => setState((p) => ({ ...p, lastSeen: Math.max(p.lastSeen, Date.now()) }));
    // Coming back from the background counts as opening the app
    let away = false;
    const sub = NativeState.addEventListener('change', (to) => {
      touch();
      if (to === 'background') away = true;
      else if (to === 'active' && away) { away = false; setState((p) => ({ ...p, opens: p.opens + 1 })); }
    });
    const timer = setInterval(touch, 60000);
    return () => { sub.remove(); clearInterval(timer); };
  }, []);

  // Android forgets old usage, so each day is kept here
  const usage = useUsage();
  useEffect(() => {
    if (!ready || !state.onboarded || !usage.length) return;
    setState((p) => ({ ...p, log: mergeUsage(p, usage) }));
  }, [ready, usage, state.onboarded, state.apps, state.dailyLimitMinutes, state.appLimits, state.offDays]);

  // Installs from before accounts get one quietly; their history and trial dates stay as they are
  useEffect(() => {
    if (!ready || !state.onboarded || !API) return;
    (async () => {
      if (!(await signedIn())) await ensureAccount(String(state.answers.name || ''), state.role);
      if (!state.trialStart) return;
      // After a reinstall the database may know an earlier start than this phone does
      const first = await claimTrial(state.trialStart);
      if (first < state.trialStart) {
        setState((p) => ({ ...p, trialStart: first }));
        await Promise.all(['trial6', 'trial7'].map((id) => Notifications.cancelScheduledNotificationAsync(id)));
        await remindTrial(first);
      }
    })().catch(() => {});
  }, [ready, state.onboarded, state.trialStart]);
  useSync(state.log, state.apps, ready && state.onboarded);
  useRating(state.log, ready && state.onboarded && !isReferee(state));

  const locked = expired(state.trialStart, state.lastSeen);
  const active = ready && state.onboarded && !locked && allGranted(perms);
  useEffect(() => {
    if (!ready) return;
    // TikTok ships under two package names
    const pkgs = state.apps.flatMap((a) => { const id = knownId(a.pkg); return id ? KNOWN[id] : [a.pkg]; });
    const bed = state.bedtime;
    Usage.watch(pkgs, active ? trialEnd(state.trialStart) : 0, JSON.stringify({
      minutes: state.dailyLimitMinutes, pausedUntil: state.pausedUntil, sites: state.sites, offDays: state.offDays, bedStart: bed.on ? bed.start : -1, bedEnd: bed.on ? bed.end : -1,
      groups: state.apps.filter((a) => state.appLimits[a.pkg]).map((a) => { const id = knownId(a.pkg); return { pkgs: id ? KNOWN[id] : [a.pkg], limit: state.appLimits[a.pkg] }; }),
    }));
  }, [ready, active, state.apps, state.dailyLimitMinutes, state.trialStart, state.pausedUntil, state.sites, state.offDays, state.bedtime, state.appLimits]);
  // A permission switched off later brings the permissions screen back
  useEffect(() => {
    if (ready && state.onboarded && perms && !allGranted(perms) && state.screen !== 14 && state.screen !== 1) setState((p) => ({ ...p, screen: 14 }));
  }, [ready, state.onboarded, perms, state.screen]);

  const reset = useCallback(async () => {
    // Keep everything if the online copy could not be deleted, or it would be left behind for good
    try { await deleteAccount(); } catch { showToast('Could not delete your online data. Check your connection and try again.'); return; }
    await Notifications.cancelAllScheduledNotificationsAsync().catch(() => {});
    await clearDays().catch(() => {});
    // The trial dates stay, so erasing does not start a new free week
    setState((p) => ({ ...initialState, trialStart: p.trialStart, lastSeen: p.lastSeen }));
  }, []);

  const startTrial = useCallback(() => {
    const now = Date.now();
    setState((p) => ({ ...p, trialStart: p.trialStart || now, lastSeen: Math.max(p.lastSeen, now), onboarded: true, screen: 29, history: [] }));
    remindTrial(now).catch(() => {});
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastMessage(null), 2200);
  }, []);

  // A screen with unsaved changes holds navigation until the person chooses
  const guard = useRef<Guard>(null);
  const [leaving, setLeavingState] = useState<(() => void) | null>(null);
  const setLeaving = useCallback((go: (() => void) | null) => setLeavingState(() => go), []);
  const move = useCallback((go: () => void) => (guard.current ? setLeaving(go) : go()), [setLeaving]);

  // Where the person is now, so Back can return exactly there
  const here = (p: AppState) => [...p.history.slice(-40), { screen: p.screen, question: p.question, page: p.page }];

  const goTo = useCallback((num: ScreenId, pushHistory = true) => move(() => {
    wentBack.current = false;
    setState((prev) => ({ ...prev, history: pushHistory && prev.screen !== num ? here(prev) : prev.history, screen: num }));
  }), [move]);

  const step = useCallback((question: number) => {
    wentBack.current = false;
    setState((prev) => ({ ...prev, history: here(prev), question }));
  }, []);

  const turnBack = useCallback((fallback: ScreenId = 1) => move(() => {
    wentBack.current = true;
    setState((prev) => {
      // During sign-up, Back always means the page before this one, even after the app was closed
      if (inSignUp(prev)) {
        if (prev.screen === 11 && prev.question > 0) return { ...prev, history: [], question: prev.question - 1 };
        const before: Partial<Record<ScreenId, ScreenId>> = { 11: 18, 18: 1, 19: 18, 20: 19, 12: 11, 2: 12, 3: 2, 15: 3, 4: 15, 14: prev.selectedMode === 'own' ? 15 : 4, 13: 14 };
        const screen = before[prev.screen];
        if (screen) return { ...prev, history: [], screen, question: screen === 11 ? 9 : prev.question };
      }
      const history = [...prev.history];
      const last = history.pop();
      return last ? { ...prev, history, screen: last.screen, question: last.question, page: last.page } : { ...prev, history, screen: fallback };
    });
  }), [move]);

  const goBack = useCallback((fallback: ScreenId = 1) => {
    const before: Partial<Record<ScreenId, ScreenId>> = { 11: 18, 18: 1, 19: 18, 20: 19, 12: 11, 2: 12, 3: 2, 15: 3, 4: 15, 14: state.selectedMode === 'own' ? 15 : 4, 13: 14 };
    const first = state.screen === 11 && state.question > 0;
    const screen = first ? 11 : before[state.screen];
    const said = !state.onboarded && screen ? state.said[keyOf(screen, first ? state.question - 1 : 9)] : undefined;
    if (!said) return turnBack(fallback);
    // First the reaction that led here; Back again opens the page before it, a tap returns
    setSpeech({ ...said, id: Date.now(), then: () => setSpeech(null), goBack: () => { setSpeech(null); turnBack(fallback); } });
  }, [state.onboarded, state.screen, state.question, state.selectedMode, state.said, turnBack]);

  /** The phone's back button. false lets Android close the app. */
  const back = useCallback(() => {
    if (leaving) { setLeaving(null); return true; }
    if (speech) { if (speech.goBack) speech.goBack(); else setSpeech(null); return true; }
    if (state.screen === 21 && !state.onboarded) return false;
    if (state.history.length || inSignUp(state)) { goBack(); return true; }
    if (state.onboarded && state.screen !== 29 && state.screen !== 1) { goTo(29, false); return true; }
    return false;
  }, [leaving, speech, state, goBack, goTo, setLeaving]);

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
        step,
        back,
        guard,
        leaving,
        setLeaving,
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
