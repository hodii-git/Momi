// The MongoDB driver's jars each carry the same GraalVM settings file, which Android cannot merge and does not need.
const { withGradleProperties } = require('expo/config-plugins');

module.exports = (config) => withGradleProperties(config, (c) => {
  c.modResults.push({ type: 'property', key: 'android.packagingOptions.excludes', value: 'META-INF/native-image/**' });
  return c;
});
