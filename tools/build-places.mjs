// Makes src/data/places.json: the cities people can choose for their weather, with place, state and time zone.
// Data: GeoNames (CC BY 4.0), through the package all-the-cities. Time zones: @photostructure/tz-lookup (CC0).
// Run: npm install --no-save all-the-cities @photostructure/tz-lookup && node tools/build-places.mjs
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const require = createRequire(process.env.FROM ? `${process.env.FROM}/x.js` : import.meta.url);
const cities = require('all-the-cities');
const zoneAt = require('@photostructure/tz-lookup');
// The list still has a few old spellings.
const NOW = { 'IN|Cochin': 'Kochi', 'IN|Palghat': 'Palakkad', 'IN|Kizhake Chalakudi': 'Chalakudy', 'IN|Ottappalam': 'Ottapalam', 'MN|Ulan Bator': 'Ulaanbaatar', 'CH|Genève': 'Geneva', 'DE|Köln': 'Cologne', 'ES|Sevilla': 'Seville', 'SE|Göteborg': 'Gothenburg', 'BE|Antwerpen': 'Antwerp', 'DE|Frankfurt am Main': 'Frankfurt', 'DE|Nürnberg': 'Nuremberg', 'PT|Lisboa': 'Lisbon', 'MX|Ciudad de México': 'Mexico City', 'BR|Brasília': 'Brasília', 'IN|Mysore': 'Mysuru', 'IN|Mangalore': 'Mangaluru', 'IN|Gurgaon': 'Gurugram', 'IN|Pondicherry': 'Puducherry', 'IN|Allahabad': 'Prayagraj', 'IN|Belgaum': 'Belagavi', 'IN|Hubli': 'Hubballi', 'IN|Shimoga': 'Shivamogga', 'US|New York City': 'New York', 'KZ|Nur-Sultan': 'Astana', 'TR|Istanbul': 'Istanbul', 'UA|Odessa': 'Odesa' };
const keep = cities.filter((c) => !/PPLX|PPLH|PPLQ|PPLW|PPLCH/.test(c.featureCode) && (c.population >= 30000 || c.featureCode === 'PPLC' || (c.featureCode === 'PPLA' && c.population >= 8000)));
const zones = [], z = new Map(), by = {};
const seen = new Set();
for (const c of keep.sort((a, b) => b.population - a.population)) {
  const [lng, lat] = c.loc.coordinates;
  // Marks above and below letters that English leaves out: Pālghāt, Taupō. Others stay: São Paulo, Köln.
  const plain = c.name.normalize('NFD').replace(/[\u0304\u0323\u0331\u0306]/g, '').normalize('NFC');
  const name = NOW[`${c.country}|${plain}`] ?? plain;
  if (!/\p{Script=Latin}/u.test(name)) continue;
  const state = c.country === 'US' ? c.adminCode : '';
  const key = `${name}|${c.country}|${state}`;
  if (seen.has(key)) continue;
  seen.add(key);
  const zone = zoneAt(lat, lng);
  if (!z.has(zone)) { z.set(zone, zones.length); zones.push(zone); }
  // Rank: 0 for the largest cities of the world, 9 for small towns. Capitals move up two steps.
  const rank = Math.max(0, Math.min(9, Math.round((7.2 - Math.log10(Math.max(1000, c.population))) * 2.6)) - (c.featureCode === 'PPLC' ? 2 : 0));
  (by[c.country] ??= []).push([name, lat.toFixed(2).replace(/\.?0+$/, ''), lng.toFixed(2).replace(/\.?0+$/, ''), z.get(zone).toString(36), rank, state].join('|').replace(/\|$/, ''));
}
const out = { z: zones, c: Object.fromEntries(Object.entries(by).map(([k, v]) => [k, v.join('\n')])) };
writeFileSync('src/data/places.json', JSON.stringify(out));
console.log(seen.size, 'places in', Object.keys(by).length, 'countries,', Math.round(JSON.stringify(out).length / 1024), 'KB');
