// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
// Browser preview only: there is no Android to read from
export default {
  apps: async () => [], permissions: () => ({ usage: true, overlay: true, battery: true }), request: () => {}, watch: () => {},
  usage: async () => [0, 1, 2, 3, 4, 5, 6].map((i) => ({ 'com.zhiliaoapp.musically': [72, 40, 65, 50, 55, 60, 90][i], 'com.instagram.android': 24, 'com.google.android.youtube': 12 })),
};
