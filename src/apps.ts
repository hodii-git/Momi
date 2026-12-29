// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
// Which package names are one app. No phone code here, so tests can load it.
export const KNOWN: Record<string, string[]> = {
  tiktok: ['com.zhiliaoapp.musically', 'com.ss.android.ugc.trill'],
  instagram: ['com.instagram.android'],
  youtube: ['com.google.android.youtube'],
};
export const knownId = (pkg: string) => Object.keys(KNOWN).find((k) => KNOWN[k].includes(pkg)) as 'tiktok' | 'instagram' | 'youtube' | undefined;
/** The name an app goes by in totals: TikTok's two packages are both 'tiktok'. */
export const appKey = (pkg: string) => knownId(pkg) ?? pkg;
