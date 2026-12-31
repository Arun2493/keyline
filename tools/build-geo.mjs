// Builds src/data/geo.json: a dot-matrix world map plus a small country table.
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { feature } from 'topojson-client';
import { geoContains, geoBounds } from 'd3-geo';
const require = createRequire(import.meta.url);
const countries = require('world-countries');
const topo = JSON.parse(readFileSync(require.resolve('world-atlas/countries-110m.json')));
const shapes = feature(topo, topo.objects.countries).features;

const region = (c) => {
  if (['IR', 'TR', 'CY', 'EG'].includes(c.cca2)) return c.cca2 === 'EG' ? 'africa' : 'middle-east';
  if (c.region === 'Africa') return 'africa';
  if (c.region === 'Europe') return 'europe';
  if (c.region === 'Oceania') return 'oceania';
  if (c.region === 'Americas') return c.subregion === 'South America' ? 'south-america' : 'north-america';
  if (c.region === 'Asia') {
    return c.subregion === 'Western Asia' && !['AM', 'AZ', 'GE'].includes(c.cca2) ? 'middle-east' : 'asia';
  }
  return null;
};
const table = {};
const byNumeric = {};
for (const c of countries) {
  const r = region(c);
  if (!r) continue;
  table[c.cca2] = { name: c.name.common, region: r, lat: Math.round(c.latlng[0] * 10) / 10, lng: Math.round(c.latlng[1] * 10) / 10, id: c.ccn3 || '' };
  if (c.ccn3) byNumeric[c.ccn3] = c.cca2;
}
// Short names people actually use
const short = { CD: 'DR Congo', CG: 'Congo', US: 'United States', GB: 'United Kingdom', AE: 'UAE', KR: 'South Korea', KP: 'North Korea', CI: 'Ivory Coast', CZ: 'Czechia', CF: 'Central African Republic', BA: 'Bosnia', VA: 'Vatican' };
for (const [k, v] of Object.entries(short)) if (table[k]) table[k].name = v;

const STEP = 3.2, TOP = 78, BOTTOM = -55;
const miller = (lat) => 1.25 * Math.log(Math.tan(Math.PI / 4 + (0.4 * lat * Math.PI) / 180));
const inv = (y) => ((2.5 * (Math.atan(Math.exp(0.8 * y)) - Math.PI / 4)) * 180) / Math.PI;
const cols = Math.round(360 / STEP);
const dy = (STEP * Math.PI) / 180;
const y0 = miller(TOP);
const rows = Math.ceil((y0 - miller(BOTTOM)) / dy);
const boxes = shapes.map((s) => geoBounds(s));
const order = Object.keys(table);
const dots = [];
const cell = new Map();
for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
  const lng = -180 + (c + 0.5) * STEP, lat = inv(y0 - (r + 0.5) * dy);
  for (let i = 0; i < shapes.length; i++) {
    const [[w, s], [e, n]] = boxes[i];
    if (lat < s || lat > n) continue;
    if (w <= e ? lng < w || lng > e : lng < w && lng > e) continue;
    if (geoContains(shapes[i], [lng, lat])) {
      const iso = byNumeric[shapes[i].id] ?? null;
      const k = iso ? order.indexOf(iso) : -1;
      cell.set(`${c},${r}`, dots.length);
      dots.push([c, r, k]);
      break;
    }
  }
}
// Every country owns at least one dot, so small places still light up.
const owned = new Set(dots.map((d) => d[2]));
for (const [iso, v] of Object.entries(table)) {
  const k = order.indexOf(iso);
  if (owned.has(k)) continue;
  const c = Math.min(cols - 1, Math.max(0, Math.floor((v.lng + 180) / STEP)));
  const r = Math.floor((y0 - miller(v.lat)) / dy);
  if (r < 0 || r >= rows) continue;
  let best = null;
  for (let dr = 0; dr <= 1; dr++) for (let dc = 0; dc <= 1; dc++) if (!best && !cell.has(`${c + dc},${r + dr}`)) best = [c + dc, r + dr];
  if (!best) { v.at = [c, r]; continue; }
  v.at = best;
}
writeFileSync('src/data/geo.json', JSON.stringify({ cols, rows, step: STEP, top: TOP, order, dots: dots.flat(), countries: table }));
console.log({ cols, rows, land: dots.length, countries: order.length, bytes: readFileSync('src/data/geo.json').length });
