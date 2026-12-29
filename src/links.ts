// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
import type { ScreenId } from './types';

/** Where a tap should land. Notifications and links share one shape so a cold start and a warm start go the same way. */
export type Target = { go: ScreenId; page?: string; watch?: { userId: string; name: string } };

const SCREENS = 21;
const screen = (n: unknown): ScreenId | null => (typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= SCREENS ? (n as ScreenId) : null);

/**
 * Reads `momi://go/9`, `momi://go/16?page=referee` and `momi://watch/<userId>?name=Sam`,
 * or the data of a notification: `{ go, page }`, `{ watch: { userId, name } }` or `{ url }`.
 * Anything else (invite links, web links, junk) gives null.
 */
export function targetOf(input: unknown): Target | null {
  if (!input) return null;
  if (typeof input === 'string') {
    const m = /^momi:\/\/(go|watch)\/([^?#/]+)(?:\?([^#]*))?/.exec(input.trim());
    if (!m) return null;
    const q: Record<string, string> = {};
    for (const part of (m[3] || '').split('&')) {
      if (!part) continue;
      const [k, ...v] = part.split('=');
      try { q[decodeURIComponent(k)] = decodeURIComponent(v.join('=').replace(/\+/g, ' ')); } catch { /* skip a broken pair */ }
    }
    if (m[1] === 'go') {
      const go = screen(Number(m[2]));
      return go ? (q.page ? { go, page: q.page } : { go }) : null;
    }
    let userId = m[2];
    try { userId = decodeURIComponent(userId); } catch { return null; }
    return { go: 21, watch: { userId, name: q.name || '' } };
  }
  if (typeof input !== 'object') return null;
  const d = input as Record<string, unknown>;
  if (typeof d.url === 'string') return targetOf(d.url);
  const w = d.watch as { userId?: unknown; name?: unknown } | undefined;
  if (w && typeof w.userId === 'string' && w.userId) return { go: 21, watch: { userId: w.userId, name: typeof w.name === 'string' ? w.name : '' } };
  const go = screen(d.go);
  return go ? (typeof d.page === 'string' && d.page ? { go, page: d.page } : { go }) : null;
}
