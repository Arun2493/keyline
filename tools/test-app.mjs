// Turns app.json into the test app: another name and id, so it can be installed next to the one from the store.
// Only the build on GitHub runs this. It does not change your files there.
import { readFileSync, writeFileSync } from 'node:fs';
const config = JSON.parse(readFileSync('app.json', 'utf8'));
config.expo.name = `${config.expo.name} test`;
config.expo.scheme = `${config.expo.scheme}-test`;
config.expo.android.package += '.test';
writeFileSync('app.json', JSON.stringify(config, null, 2));
console.log(`Test app: ${config.expo.name}, ${config.expo.android.package}`);
