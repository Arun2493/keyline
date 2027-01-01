// Turns app.json into the test app: another name and id, so it can be installed next to the one from the store.
// Only the build on GitHub runs this. It does not change your files there.
import { readFileSync, writeFileSync } from 'node:fs';
const config = JSON.parse(readFileSync('app.json', 'utf8'));
config.expo.name = `${config.expo.name} test`;
config.expo.android.package += '.test';
// The radio plays on with the screen off. The app in the store can do this too, once Google has its form about it: both lines then go into app.json and site.json.
config.expo.plugins.find((p) => p[0] === 'expo-audio')[1].enableBackgroundPlayback = true;
writeFileSync('site.json', JSON.stringify({ ...JSON.parse(readFileSync('site.json', 'utf8')), screenOff: true }, null, 2));
writeFileSync('app.json', JSON.stringify(config, null, 2));
console.log(`Test app: ${config.expo.name}, ${config.expo.android.package}`);
