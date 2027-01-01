// Checks everything the stores will look at, before you build. Run: npm run preflight
import { existsSync, readdirSync, readFileSync } from 'node:fs';
const read = (f) => readFileSync(f, 'utf8');
const json = (f) => JSON.parse(read(f));
let bad = 0;
const good = (t) => console.log(`  ok    ${t}`);
const fix = (t, how) => { bad++; console.log(`  FIX   ${t}\n        ${how}`); };
const test = (is, yes, no, how) => (is ? good(yes) : fix(no, how));

console.log('\nYour details (settings.json and site.json)');
const s = { ...json('settings.json'), ...json('site.json') };
test(/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s.supportEmail) && !/example\.com/.test(s.supportEmail), `Contact: ${s.supportEmail}`, 'The contact address is still the example', 'Put an address you read into settings.json. Both stores show it to users.');
test(!!s.publisher?.trim(), `Publisher: ${s.publisher}`, 'No publisher name', 'Add it to settings.json. Google asks news apps to name their publisher.');
const site = String(s.site ?? '').replace(/\/+$/, '');
const real = /^https:\/\//.test(site) && !/YOURNAME/i.test(site);
test(real, `Newsroom: ${site}`, 'The newsroom address is still the example', 'Put your own address into settings.json, for example https://yourname.github.io/keyline');

console.log('\nYour newsroom online');
if (!real) console.log('  skip  Fill in the address first');
else {
  const get = async (p) => { const r = await fetch(`${site}/${p}`, { signal: AbortSignal.timeout(15000) }); if (!r.ok) throw new Error(`HTTP ${r.status}`); return r; };
  try {
    const e = await (await get('edition.json')).json();
    const h = (Date.now() - Date.parse(e.generatedAt)) / 3.6e6;
    test(h < 3, `Last edition ${Math.round(h * 60)} minutes ago, ${e.stories.length} stories`, `The last edition is ${Math.round(h)} hours old`, 'Open the Actions tab on GitHub and look at the last run.');
    test(e.mode === 'newsroom', 'Stories are written in plain words', 'Stories still use the outlets’ own words', 'Add the secret ANTHROPIC_API_KEY on GitHub. The stores want your own words, not copies.');
  } catch (x) { fix(`No edition at ${site}/edition.json (${x.message})`, 'Run the newsroom once: GitHub, Actions, Newsroom, Run workflow.'); }
  for (const p of ['privacy.html', 'support.html']) {
    try { const t = await (await get(p)).text(); test(t.includes(s.supportEmail), `${site}/${p}`, `${p} shows another contact address`, 'Save settings.json on GitHub and run the newsroom once.'); }
    catch (x) { fix(`${site}/${p} does not open (${x.message})`, 'Both stores need this page. It comes with the first newsroom run.'); }
  }
}

console.log('\nThe app (app.json)');
const a = json('app.json').expo;
test(/^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/i.test(a.android.package) && a.android.package === a.ios.bundleIdentifier, `Id: ${a.android.package}. It can never change after the first upload.`, 'The Android and iPhone ids differ', 'Use the same id for both in app.json.');
test(/^\d+\.\d+\.\d+$/.test(a.version), `Version ${a.version}`, 'The version has the wrong form', 'Use three numbers, such as 1.0.0');
const sound = a.plugins.find((p) => p[0] === 'expo-audio')?.[1]?.enableBackgroundPlayback === true;
test(sound === (s.screenOff === true), sound ? 'The radio plays on with the screen off. Google Play asks about it under App content, Foreground service permissions' : 'The radio stops with the screen', 'The radio is told two different things', 'screenOff in site.json and enableBackgroundPlayback in app.json must be both true or both false.');
const png = (f) => { const b = readFileSync(f); return { w: b.readUInt32BE(16), h: b.readUInt32BE(20), alpha: b[25] === 6 || b[25] === 4 }; };
const icon = png('assets/icon.png');
test(icon.w === 1024 && icon.h === 1024 && !icon.alpha, 'iPhone icon is 1024 by 1024 and not see-through', 'The iPhone icon has the wrong size or is see-through', 'Run: python3 tools/brand/make-icons.py');

console.log('\nStore texts and pictures');
if (!existsSync('store/listing.json')) console.log('  skip  They are not kept in this folder. You have them as a file of their own.');
else {
  const listing = json('store/listing.json');
  for (const [where, name, text, max] of [
    ['Google Play', 'title', listing.googlePlay.title, 30], ['Google Play', 'short description', listing.googlePlay.shortDescription, 80], ['Google Play', 'description', listing.description, 4000],
    ['App Store', 'name', listing.apple.name, 30], ['App Store', 'subtitle', listing.apple.subtitle, 30], ['App Store', 'promotional text', listing.apple.promotionalText, 170], ['App Store', 'keywords', listing.apple.keywords, 100], ['App Store', 'description', listing.description, 4000],
  ]) test([...text].length <= max && text.length > 0, `${where} ${name}: ${[...text].length} of ${max} letters`, `${where} ${name} has ${[...text].length} letters, the limit is ${max}`, 'Shorten it in store/listing.json.');
  const size = (dir, w, h, least) => {
    const list = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.png')) : [];
    const wrong = list.filter((f) => { const p = png(`${dir}/${f}`); return p.w !== w || p.h !== h; });
    test(list.length >= least && !wrong.length, `${dir}: ${list.length} pictures of ${w} by ${h}`, `${dir}: ${wrong.length ? `wrong size: ${wrong.join(', ')}` : `only ${list.length} pictures`}`, `Needs at least ${least} of ${w} by ${h}.`);
  };
  size('store/google-play/screenshots', 1080, 1920, 4);
  size('store/apple/screenshots', 1320, 2868, 3);
  const g = png('store/google-play/feature-graphic.png'), i = png('store/google-play/icon-512.png');
  test(g.w === 1024 && g.h === 500, 'Google Play banner is 1024 by 500', 'The Google Play banner has the wrong size', 'It must be 1024 by 500.');
  test(i.w === 512 && i.h === 512, 'Google Play icon is 512 by 512', 'The Google Play icon has the wrong size', 'It must be 512 by 512.');
}

console.log(bad ? `\n${bad} ${bad === 1 ? 'thing' : 'things'} to fix before you build for the stores.\n` : '\nReady to build for the stores.\n');
process.exit(bad ? 1 : 0);
