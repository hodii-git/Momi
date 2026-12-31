// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
// Browser preview only: there is no Android to read from
export default {
  apps: async () => [], permissions: () => ({ usage: true, overlay: true, battery: true }), request: () => {}, watch: () => {}, sitesReady: () => false, openAccessibility: () => {}, icon: () => {}, deviceId: () => '',
  usage: async () => [0, 1, 2, 3, 4, 5, 6].map((i) => ({ 'com.zhiliaoapp.musically': [72, 40, 65, 50, 55, 60, 90][i], 'com.instagram.android': 24, 'com.google.android.youtube': 12 })),
  // Sample sessions for the browser preview, spread over the day
  sessions: async (days) => [...Array(days).keys()].map((i) => {
    const midnight = new Date().setHours(0, 0, 0, 0) - i * 86400000;
    const plan = [['com.zhiliaoapp.musically', [8, 12, 13, 18, 21, 22], 600], ['com.instagram.android', [9, 14, 20], 420], ['com.google.android.youtube', [19], 700]];
    return plan.flatMap(([app, hours, secs]) => hours.map((h, n) => ({ app, at: midnight + (h * 60 + 7 * n) * 60000, secs: secs + 45 * ((i + n) % 5) })));
  }),
};
