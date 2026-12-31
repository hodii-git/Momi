// The launcher icon follows the day (src/iconMood.ts). Android can only do that with one activity-alias per icon.
const fs = require('fs');
const path = require('path');
const { withAndroidManifest, withDangerousMod } = require('expo/config-plugins');

const NAMES = ['good', 'great', 'close', 'over'];
const alias = (name) => `.Icon_${name}`;

const resources = (config) => withDangerousMod(config, ['android', (c) => {
  const res = path.join(c.modRequest.platformProjectRoot, 'app/src/main/res');
  const write = (file, data) => { fs.mkdirSync(path.dirname(path.join(res, file)), { recursive: true }); fs.writeFileSync(path.join(res, file), data); };
  for (const name of NAMES) {
    const art = fs.readFileSync(path.join(c.modRequest.projectRoot, `assets/icons/${name}.png`));
    write(`drawable-xxxhdpi/mood_${name}_art.png`, art);
    write(`mipmap-xxxhdpi/mood_${name}.png`, art);
    write(`mipmap-anydpi-v26/mood_${name}.xml`, `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@drawable/mood_${name}_art"/>
    <foreground android:drawable="@android:color/transparent"/>
</adaptive-icon>
`);
  }
  return c;
}]);

const manifest = (config) => withAndroidManifest(config, (c) => {
  const app = c.modResults.manifest.application[0];
  const main = app.activity.find((a) => a.$['android:name'] === '.MainActivity');
  const isLauncher = (f) => (f.category || []).some((x) => x.$['android:name'] === 'android.intent.category.LAUNCHER');
  // The aliases are the only launcher entries, so there is never a second icon
  main['intent-filter'] = (main['intent-filter'] || []).filter((f) => !isLauncher(f));
  app['activity-alias'] = (app['activity-alias'] || []).filter((a) => !NAMES.some((n) => a.$['android:name'] === alias(n))).concat(NAMES.map((name) => ({
    $: {
      'android:name': alias(name), 'android:targetActivity': '.MainActivity', 'android:exported': 'true',
      'android:enabled': name === 'good' ? 'true' : 'false', 'android:icon': `@mipmap/mood_${name}`, 'android:roundIcon': `@mipmap/mood_${name}`,
    },
    'intent-filter': [{ action: [{ $: { 'android:name': 'android.intent.action.MAIN' } }], category: [{ $: { 'android:name': 'android.intent.category.LAUNCHER' } }] }],
  })));
  return c;
});

module.exports = (config) => manifest(resources(config));
