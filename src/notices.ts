// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
import { useEffect, useState } from 'react';
import { useMomi, fmtMins, isReferee } from './context/MomiContext';
import { useUsage, usePermissions, minutesOf, allGranted } from './usage';
import { stats } from './history';
import { DAY, trialEnd } from './store';
import { ScreenId } from './types';

export type Notice = { id: string; icon: string; title: string; body: string; urgent?: boolean; go: ScreenId; page?: string };

/** What needs the person's attention right now, worked out from their real data. */
export function useNotices(): Notice[] {
  const { state } = useMomi();
  const days = useUsage();
  const { perms } = usePermissions();
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(t); }, []);

  const list: Notice[] = [];
  const used = state.apps.reduce((n, a) => n + minutesOf(days[0], a.pkg), 0);
  const left = state.dailyLimitMinutes - used;
  if (perms && !allGranted(perms)) list.push({ id: 'perms', icon: '🔐', title: 'Momi needs a permission', body: 'Without it your limits cannot work.', urgent: true, go: 14 });
  if (left <= 0) list.push({ id: 'limit', icon: '⛔', title: 'Daily limit reached', body: `You have used ${fmtMins(used)} of ${fmtMins(state.dailyLimitMinutes)}.`, urgent: true, go: 9 });
  else if (left <= 15) list.push({ id: 'near', icon: '⏳', title: `${left} min left today`, body: 'Your apps will be blocked soon.', urgent: true, go: 9 });
  for (const a of state.apps) {
    const limit = state.appLimits[a.pkg];
    if (limit && minutesOf(days[0], a.pkg) >= limit) list.push({ id: a.pkg, icon: '📵', title: `${a.label} time is up`, body: `You gave it ${fmtMins(limit)} a day.`, urgent: true, go: 9 });
  }
  if (state.pausedUntil > now) list.push({ id: 'pause', icon: '⏸️', title: 'Blocking is paused', body: `Until ${new Date(state.pausedUntil).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.`, go: 16, page: 'pause' });
  if (state.trialStart) {
    const n = Math.max(0, Math.ceil((trialEnd(state.trialStart) - now) / DAY));
    list.push({ id: 'trial', icon: '💎', title: `${n} ${n === 1 ? 'day' : 'days'} of free trial left`, body: 'See your plan.', urgent: n <= 1, go: 16, page: 'plan' });
  }
  const { streak } = stats(state.log, null);
  if (streak > 0) list.push({ id: 'streak', icon: '🔥', title: `${streak} day streak`, body: 'Stay under your limit today to keep it.', go: 9 });
  if (!state.invited) list.push({ id: 'referee', icon: '🤝', title: 'No referee yet', body: 'Add someone to keep you honest.', go: 16, page: 'referee' });
  if (!state.reminder.on) list.push({ id: 'reminder', icon: '🔔', title: 'Daily reminder is off', body: 'Turn it on for an evening check-in.', go: 16, page: 'reminder' });
  // Everything above is about their own limits, which a referee does not have
  return isReferee(state) ? [] : list;
}
