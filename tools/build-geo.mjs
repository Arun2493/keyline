// Builds src/data/geo.json (the countries) and src/data/maps.json (the dot maps).
// The rule of the maps: every country is on them, always. If one is missing, this stops with an error and writes nothing.
// Needs: npm install --no-save world-countries d3-geo. The shapes come from Natural Earth (public domain).
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { geoAzimuthalEqualArea } from 'd3-geo';
const listed = createRequire(import.meta.url)('world-countries');

const SHAPES = process.argv[2] ?? '.', FROM = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson';
const shapesOf = async (name) => {
  const file = `${SHAPES}/${name}.geojson`;
  if (!existsSync(file)) { const res = await fetch(`${FROM}/${name}.geojson`); if (!res.ok) throw new Error(`${name}: HTTP ${res.status}`); writeFileSync(file, await res.text()); }
  return JSON.parse(readFileSync(file, 'utf8')).features;
};

// ---- The countries ----
const region = (c) => {
  if (c.cca2 === 'EG') return 'africa';
  if (['IR', 'TR', 'CY'].includes(c.cca2)) return 'middle-east';
  if (c.cca2 === 'UM') return 'oceania'; // Wake, Midway and the others lie in the Pacific.
  if (c.region === 'Africa' || c.region === 'Europe' || c.region === 'Oceania') return c.region.toLowerCase();
  if (c.region === 'Americas') return c.subregion === 'South America' ? 'south-america' : 'north-america';
  if (c.region === 'Asia') return c.subregion === 'Western Asia' && !['AM', 'AZ', 'GE'].includes(c.cca2) ? 'middle-east' : 'asia';
  return null;
};
const T = {};
for (const c of listed) {
  const r = region(c);
  if (r) T[c.cca2] = { name: c.name.common, region: r, lat: Math.round(c.latlng[0] * 10) / 10, lng: Math.round(c.latlng[1] * 10) / 10, id: c.ccn3 || '' };
}
// Short names people actually use
const short = { CD: 'DR Congo', CG: 'Congo', US: 'United States', GB: 'United Kingdom', AE: 'UAE', KR: 'South Korea', KP: 'North Korea', CI: 'Ivory Coast', CZ: 'Czechia', CF: 'Central African Republic', BA: 'Bosnia', VA: 'Vatican' };
for (const [k, v] of Object.entries(short)) if (T[k]) T[k].name = v;

// ---- Whose land is it ----
// Where the United Nations and those who hold the land see it differently, the map follows the United Nations.
const PLACE = {
  Somaliland: ['SO'], UNDOF: ['SY'], 'Northern Cyprus': ['CY'], 'Cyprus No Mans Area': ['CY'], 'Akrotiri Sovereign Base Area': ['CY'], 'Dhekelia Sovereign Base Area': ['CY'], Melilla: ['ES'],
  'US Naval Base Guantanamo Bay': ['CU'], 'Korean Demilitarized Zone (south)': ['KR'], 'Korean Demilitarized Zone (north)': ['KP'], Crimea: ['UA'], 'Bir Tawil': ['EG', 'SD'], 'Southern Patagonian Ice Field': ['AR', 'CL'],
};
// Islands that the shapes file counts as the country that runs them. Nobody lives on the last two for good.
const ISLANDS = { 'Saint Helena': ['SH'], 'British Indian Ocean Territory': ['IO'], 'United States Minor Outlying Islands': ['UM'], 'South Georgia and the Islands': [], 'Clipperton Island': [] };
// Land that several countries claim belongs to each of them: its dots light up with any of them.
const CLAIMED = {
  'Jammu and Kashmir': ['IN', 'PK'], 'Gilgit-Baltistan': ['IN', 'PK'], 'Azad Kashmir': ['IN', 'PK'], 'Siachen Glacier': ['IN', 'PK'], 'Aksai Chin': ['CN', 'IN'], 'Shaksam Valley': ['CN', 'IN'],
  'W. Sahara': ['EH'], 'Golan Heights': ['SY'],
};
const land = [];
const box = (ring) => ring.reduce((b, [x, y]) => [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)], [999, 999, -999, -999]);
const RAD = Math.PI / 180;
/** Roughly the size of a piece of land, and its middle. */
const measure = (ring) => {
  let a = 0, x = 0, y = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const f = ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1]; a += f; x += (ring[j][0] + ring[i][0]) * f; y += (ring[j][1] + ring[i][1]) * f; }
  const at = a ? [x / (3 * a), y / (3 * a)] : ring[0];
  return { size: Math.abs(a / 2) * Math.cos(at[1] * RAD), at };
};
const add = (f, owners, first) => {
  for (const rings of f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates) land[first ? 'unshift' : 'push']({ rings, box: box(rings[0]), owners, ...measure(rings[0]) });
};
for (const f of await shapesOf('ne_10m_admin_0_map_subunits')) {
  const p = f.properties;
  const owners = PLACE[p.SUBUNIT] ?? ISLANDS[p.ADMIN] ?? [[p.ISO_A2_EH, p.ISO_A2].find((x) => T[x])].filter(Boolean);
  if (owners.length) add(f, owners);
}
for (const f of await shapesOf('ne_10m_admin_0_disputed_areas')) { const owners = CLAIMED[f.properties.BRK_NAME ?? f.properties.NAME]; if (owners) add(f, owners, true); }

// A coarse index, so that a point is only compared with the land around it.
const near = new Map();
land.forEach((s, i) => { for (let x = Math.floor(s.box[0] / 4); x <= Math.floor(s.box[2] / 4); x++) for (let y = Math.floor(s.box[1] / 4); y <= Math.floor(s.box[3] / 4); y++) { const k = `${x},${y}`; if (!near.has(k)) near.set(k, []); near.get(k).push(i); } });
const inside = (rings, x, y) => {
  let is = false;
  for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > y !== r[j][1] > y && x < ((r[j][0] - r[i][0]) * (y - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) is = !is;
  return is;
};
const ownersAt = ([x, y]) => {
  for (const i of near.get(`${Math.floor(x / 4)},${Math.floor(y / 4)}`) ?? []) { const s = land[i]; if (x >= s.box[0] && x <= s.box[2] && y >= s.box[1] && y <= s.box[3] && inside(s.rings, x, y)) return s.owners; }
  return null;
};
// The size of every country and the middle of its largest piece.
const size = {}, middle = {}, most = {};
for (const s of land) for (const o of s.owners) { size[o] = (size[o] ?? 0) + s.size; if (s.size >= (most[o] ?? 0)) { most[o] = s.size; middle[o] = s.at; } }
for (const iso of Object.keys(T)) if (!middle[iso]) throw new Error(`No land for ${T[iso].name}`);

// ---- The maps ----
/** Fills a grid with dots. `from` goes from the grid to [longitude, latitude], `to` goes back. `must` are the countries that have to be there. */
function grid({ cols, rows, from, to, must, mid = middle }) {
  const cells = new Map(), n = {}, FINE = 4;
  const put = (key, who) => { for (const o of (cells.get(key) ?? '').split('+')) if (o) n[o]--; cells.set(key, who); for (const o of who.split('+')) n[o] = (n[o] ?? 0) + 1; };
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const seen = {};
    let all = 0;
    for (let i = 0; i < FINE; i++) for (let j = 0; j < FINE; j++) {
      const p = from(c + (i + 0.5) / FINE, r + (j + 0.5) / FINE), who = p && ownersAt(p);
      if (who) { all++; seen[who.join('+')] = (seen[who.join('+')] ?? 0) + 1; }
    }
    if (all / FINE ** 2 >= 0.42) put(`${c},${r}`, Object.entries(seen).sort((a, b) => b[1] - a[1])[0][0]);
  }
  // Every country has a dot of its own, as close to its middle as possible. The smallest ones choose first, and a big neighbour gives one away.
  const taken = new Set();
  for (const iso of [...must].sort((a, b) => size[a] - size[b])) {
    if (n[iso]) continue;
    const [x, y] = to(mid[iso] ?? middle[iso]);
    let best = null, far = 1e9;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const d = (c + 0.5 - x) ** 2 + (r + 0.5 - y) ** 2, key = `${c},${r}`, has = cells.get(key);
      if (d < far && !taken.has(key) && (!has || has.split('+').every((o) => n[o] > 1))) { far = d; best = key; }
    }
    if (!best || far > 9) throw new Error(`No room for ${T[iso].name}`);
    put(best, iso);
    taken.add(best);
  }
  const lost = must.filter((iso) => ![...cells.values()].some((w) => w.split('+').includes(iso)));
  if (lost.length) throw new Error(`Not on the map: ${lost.map((iso) => T[iso].name).join(', ')}`);
  return { cols, rows, cells };
}

const everyone = Object.keys(T);
const miller = (lat) => 1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * lat * RAD)), unmiller = (y) => (2.5 * (Math.atan(Math.exp(0.8 * y)) - Math.PI / 4)) / RAD;
const STEP = 2.4, TOP = 83.7, BOTTOM = -56.2, unit = STEP * RAD, high = miller(TOP);
const world = { step: STEP, top: TOP, ...grid({ cols: 360 / STEP, rows: Math.ceil((high - miller(BOTTOM)) / unit), from: (x, y) => [-180 + x * STEP, unmiller(high - y * unit)], to: ([lng, lat]) => [(lng + 180) / STEP, (high - miller(lat)) / unit], must: everyone }) };

/** One part of the world, seen from straight above its middle, so that shapes and sizes are right. */
function part(key, center, { without = [], also = [], mid } = {}) {
  const P = geoAzimuthalEqualArea().rotate([-center[0], -center[1]]).scale(1).translate([0, 0]).precision(0.1), ROWS = 40, EDGE = 0.7;
  const must = everyone.filter((iso) => T[iso].region === key);
  const points = [...also.map((p) => P(p)), ...must.filter((iso) => !without.includes(iso) || mid?.[iso]).map((iso) => P(mid?.[iso] ?? middle[iso]))];
  for (const s of land) if (s.size > 0.25 && must.includes(s.owners[0]) && !without.includes(s.owners[0])) for (const p of s.rings[0]) points.push(P(p));
  const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]), [x0, x1, y0, y1] = [xs, ys].flatMap((l) => [l.reduce((a, b) => Math.min(a, b)), l.reduce((a, b) => Math.max(a, b))]);
  const u = (y1 - y0) / (ROWS - 2 * EDGE), left = x0 - EDGE * u, up = y0 - EDGE * u;
  return grid({
    cols: Math.ceil((x1 - x0) / u + 2 * EDGE), rows: ROWS, must, mid,
    from: (x, y) => (Math.hypot(left + x * u, up + y * u) < 1.9 ? P.invert([left + x * u, up + y * u]) : null),
    to: (p) => { const [x, y] = P(p); return [(x - left) / u, (y - up) / u]; },
  });
}
const parts = {
  africa: part('africa', [17, 0]), asia: part('asia', [92, 24]), 'middle-east': part('middle-east', [44, 28]),
  // Russia goes on to the east of the frame. Svalbard and Jan Mayen are one entry, and Jan Mayen fits.
  europe: part('europe', [17, 54], { without: ['RU', 'SJ'], also: [[60, 56]], mid: { RU: [45, 57], SJ: [-8.4, 71] } }),
  'north-america': part('north-america', [-92, 45]), 'south-america': part('south-america', [-60, -21]), oceania: part('oceania', [168, -14]),
};

// ---- Writing ----
const order = [...new Set([world, ...Object.values(parts)].flatMap((m) => [...m.cells.values()]))].sort();
/** Row by row: two signs for whose dots (00 is the sea), one for how many follow each other. */
const pack = ({ cols, rows, cells }) => {
  let out = '', last = null, run = 0;
  const end = () => { if (run) out += last.toString(36).padStart(2, '0') + run.toString(36); run = 0; };
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const w = cells.has(`${c},${r}`) ? order.indexOf(cells.get(`${c},${r}`)) + 1 : 0; if (w !== last || run === 35) end(); last = w; run++; }
  end();
  return out;
};
writeFileSync('src/data/geo.json', JSON.stringify({ countries: T }));
writeFileSync('src/data/maps.json', JSON.stringify({ order, world: { cols: world.cols, rows: world.rows, step: STEP, top: TOP, dots: pack(world) }, parts: Object.fromEntries(Object.entries(parts).map(([k, m]) => [k, { cols: m.cols, rows: m.rows, dots: pack(m) }])) }));
console.log(`${everyone.length} countries and territories, all of them on the world map (${world.cols} x ${world.rows}, ${world.cells.size} dots) and on the map of their part of the world`);
for (const [k, m] of Object.entries(parts)) console.log(`  ${k}: ${m.cols} x ${m.rows}, ${everyone.filter((iso) => T[iso].region === k).length} countries, ${m.cells.size} dots`);
