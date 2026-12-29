// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
const { withAndroidStyles, AndroidConfig } = require('expo/config-plugins');

// Stops Android laying a grey strip behind the navigation buttons, so the app's own colour shows there
module.exports = (config) =>
  withAndroidStyles(config, (c) => {
    const parent = AndroidConfig.Styles.getAppThemeGroup();
    for (const [name, value] of [['android:enforceNavigationBarContrast', 'false'], ['android:windowLightNavigationBar', 'true'], ['android:windowBackground', '#F4FCFC']]) {
      c.modResults = AndroidConfig.Styles.assignStylesValue(c.modResults, { add: true, parent, name, value });
    }
    return c;
  });
