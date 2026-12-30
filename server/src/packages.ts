/** The same names as src/apps.ts in the app (the server is built on its own). */
export const APP_PACKAGES = {
  tiktok: ['com.zhiliaoapp.musically', 'com.ss.android.ugc.trill'],
  instagram: ['com.instagram.android'],
  youtube: ['com.google.android.youtube'],
} as Record<string, string[]>;
export const LABELS: Record<string, string> = { tiktok: 'TikTok', instagram: 'Instagram', youtube: 'YouTube' };
export const appKey = (pkg: string) => Object.keys(APP_PACKAGES).find((k) => APP_PACKAGES[k].includes(pkg)) ?? pkg;
