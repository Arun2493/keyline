// The location library brings two background services that this app never uses. Without them, Google Play has nothing to ask about.
const { AndroidConfig, withAndroidManifest } = require('expo/config-plugins');
const UNUSED = ['expo.modules.location.services.LocationTaskService', 'expo.modules.location.next.locationForegroundService.LocationForegroundService'];

module.exports = (config) => withAndroidManifest(config, (c) => {
  c.modResults = AndroidConfig.Manifest.ensureToolsAvailable(c.modResults);
  const app = AndroidConfig.Manifest.getMainApplicationOrThrow(c.modResults);
  app.service = [...(app.service ?? []).filter((s) => !UNUSED.includes(s.$['android:name'])), ...UNUSED.map((name) => ({ $: { 'android:name': name, 'tools:node': 'remove' } }))];
  return c;
});
