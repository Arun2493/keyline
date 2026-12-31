// Writes src/data/near.json: the local news sites of each city, and a few general ones for each country. Run it after a change to
// tools/local-sites.txt or newsroom/sources.json. The phone reads the sites nearest to its owner by itself.
import { readFileSync, writeFileSync } from 'node:fs';
const read = (f) => readFileSync(f, 'utf8');
const { c } = JSON.parse(read('src/data/places.json'));
const cities = Object.entries(c).flatMap(([country, lines]) => lines.split('\n').map((l) => { const [name, lat, lng, , rank, state = ''] = l.split('|'); return { country, name, state, lat: +lat, lng: +lng, rank: +rank }; }));
const plain = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]/g, '');
const lines = read('tools/local-sites.txt').split('\n').filter((l) => l && !l.startsWith('#')).map((l) => l.split('|'));
const local = lines.filter((l) => l[3] !== '*').map(([outlet, country, state, city, url]) => {
  const spot = cities.filter((x) => x.country === country && (!state || x.state === state) && plain(x.name) === plain(city)).sort((a, b) => a.rank - b.rank)[0];
  if (!spot) throw new Error(`No city called ${city} in ${state || country}`);
  return [outlet, country, state, +spot.lat.toFixed(1), +spot.lng.toFixed(1), url];
});
// For the country: general news in English first, each outlet once.
const rows = JSON.parse(read('newsroom/sources.json')), by = {};
const host = (u) => new URL(u).hostname.replace(/^(www|feeds?|rss|en|english)\./, '');
for (const s of rows) {
  if (!s.country || s.country === 'UN' || s.kind || s.topic !== 'world' || /opinion|sport|entertain|lifestyle|avisos|weather|\.gov\b/i.test(s.url)) continue;
  (by[s.country] ??= []).push({ outlet: s.outlet || host(s.url), named: !!s.outlet, lang: s.lang, url: s.url });
}
const country = {};
for (const [iso, list] of Object.entries(by)) {
  const seen = new Set(), score = (s) => (s.lang === 'en' ? 0 : s.lang ? 2 : 1) + (s.named ? 0 : 1);
  const chosen = lines.filter((l) => l[1] === iso && l[3] === '*').map((l) => ({ outlet: l[0], url: l[4] }));
  country[iso] = [...chosen, ...list.sort((a, b) => score(a) - score(b))].filter((s) => !seen.has(s.outlet) && !seen.has(host(s.url)) && seen.add(host(s.url)) && seen.add(s.outlet)).slice(0, Math.max(4, chosen.length)).map((s) => [s.outlet, s.url]);
}
writeFileSync('src/data/near.json', JSON.stringify({ local, country }));
console.log(local.length, 'local sites,', Object.keys(country).length, 'countries,', JSON.stringify({ local, country }).length, 'bytes');
