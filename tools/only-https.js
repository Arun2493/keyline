// Nothing travels over an open connection, where somebody on the way could read or change it. An iPhone refuses that by itself, Android is told here.
const { AndroidConfig, withAndroidManifest } = require('expo/config-plugins');

module.exports = (config) => withAndroidManifest(config, (c) => {
  AndroidConfig.Manifest.getMainApplicationOrThrow(c.modResults).$['android:usesCleartextTraffic'] = 'false';
  return c;
});
