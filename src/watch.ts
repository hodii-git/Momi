// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
/** What a referee's phone works out about a watched person. Pure, so it is tested without a phone. */

export const SILENT_DAYS = 3;
const noon = (key: string) => Date.parse(`${key}T12:00:00Z`);

/** The last date they reported, if that was 3 or more days ago. Never reported at all gives null. */
export function silentSince(dates: string[], today: string): string | null {
  const last = [...dates].sort().pop();
  return last && (noon(today) - noon(last)) / 86_400_000 >= SILENT_DAYS ? last : null;
}

/** Notification data that opens the referee home on this person (read by src/links.ts). */
export const openPerson = (userId: string, name: string) => ({ url: `momi://watch/${encodeURIComponent(userId)}?name=${encodeURIComponent(name)}` });
