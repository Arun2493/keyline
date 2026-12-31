import type { Place } from '../types';
import { countryName } from './geo';
import { packed, Packed } from './places.data';

/** 14,000 cities and towns with more than 30,000 people, and every capital. The search runs on the phone. */
interface Row { place: Place; key: string; rank: number }

/** Names people type that the list spells in another way. */
const ALSO: Record<string, string> = Object.assign(Object.create(null), {
  bangalore: 'Bengaluru', bombay: 'Mumbai', calcutta: 'Kolkata', madras: 'Chennai', cochin: 'Kochi', ernakulam: 'Kochi', trivandrum: 'Thiruvananthapuram', calicut: 'Kozhikode',
  trichur: 'Thrissur', alleppey: 'Alappuzha', quilon: 'Kollam', cannanore: 'Kannur', palghat: 'Palakkad', trichy: 'Tiruchirappalli', poona: 'Pune', baroda: 'Vadodara', vizag: 'Visakhapatnam',
  mysore: 'Mysuru', mangalore: 'Mangaluru', gurgaon: 'Gurugram', pondicherry: 'Puducherry', allahabad: 'Prayagraj', benares: 'Varanasi', banaras: 'Varanasi', goa: 'Panaji', tanjore: 'Thanjavur',
  kiev: 'Kyiv', odessa: 'Odesa', kharkov: 'Kharkiv', peking: 'Beijing', canton: 'Guangzhou', saigon: 'Ho Chi Minh City', rangoon: 'Yangon', penang: 'George Town', bali: 'Denpasar',
  koln: 'Cologne', munchen: 'Munich', nurnberg: 'Nuremberg', wien: 'Vienna', praha: 'Prague', warszawa: 'Warsaw', roma: 'Rome', milano: 'Milan', napoli: 'Naples', firenze: 'Florence', venezia: 'Venice',
  torino: 'Turin', lisboa: 'Lisbon', sevilla: 'Seville', geneve: 'Geneva', genf: 'Geneva', kobenhavn: 'Copenhagen', goteborg: 'Gothenburg', antwerpen: 'Antwerp', bruxelles: 'Brussels', moskva: 'Moscow',
  nyc: 'New York', 'new york city': 'New York', la: 'Los Angeles', sf: 'San Francisco', dc: 'Washington, D.C.', vegas: 'Las Vegas', makkah: 'Mecca', madinah: 'Medina', kuwait: 'Kuwait City',
});
export const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ø/g, 'o').replace(/ł/g, 'l').replace(/ß/g, 'ss').replace(/[’'‘ʻ`.,-]/g, ' ').replace(/\s+/g, ' ').trim();

export function unpack({ z, c }: Packed): Row[] {
  const rows: Row[] = [];
  for (const [country, lines] of Object.entries(c)) {
    for (const line of lines.split('\n')) {
      const [name, lat, lng, zone, rank, state] = line.split('|');
      rows.push({ key: plain(name), rank: Number(rank), place: { id: `${country}:${name}:${lat},${lng}`, name, country, ...(state ? { state } : {}), lat: Number(lat), lng: Number(lng), zone: z[parseInt(zone, 36)] } });
    }
  }
  return rows.sort((a, b) => a.rank - b.rank);
}

let rows: Promise<Row[]> | undefined;
export const allPlaces = () => (rows ??= packed().then(unpack).catch((e) => { rows = undefined; throw e; }));

/** Best matches first: the whole name, then its start, then a later word. Larger cities win, and so do those that share the phone's clock. "portland, or" works too. */
export function search(list: Row[], text: string, zone?: string, most = 12): Place[] {
  const [first, ...more] = text.split(',').map(plain);
  if (!first) return [];
  const words = [first, ...(ALSO[first] ? [plain(ALSO[first])] : [])];
  const where = more.join(' ').trim();
  const hits: { row: Row; score: number }[] = [];
  for (const row of list) {
    let score = 9;
    for (const w of words) {
      const i = row.key === w ? 0 : row.key.startsWith(w) ? 2 : row.key.includes(` ${w}`) ? 4 : 9;
      if (i < score) score = i;
    }
    if (score === 9) continue;
    if (where && !plain(`${countryName(row.place.country)} ${stateName(row.place.state)} ${row.place.state ?? ''} ${row.place.country}`).split(' ').some((x) => x.startsWith(where.split(' ')[0]))) continue;
    hits.push({ row, score: score * 1.6 + row.rank - (row.place.zone === zone ? 2.5 : 0) });
  }
  return hits.sort((a, b) => a.score - b.score).slice(0, most).map((h) => h.row.place);
}
export const phoneZone = (): string | undefined => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { return undefined; } };
/** Cities many people care about, one for each country. Shown after the large cities near the phone. */
const KNOWN = 'IN Mumbai|IN Delhi|GB London|FR Paris|US New York|JP Tokyo|SG Singapore|AE Dubai|NG Lagos|KE Nairobi|EG Cairo|BR São Paulo|MX Mexico City|AU Sydney|DE Berlin|ZA Johannesburg|KR Seoul|CA Toronto|PH Manila|ID Jakarta|AR Buenos Aires|TR Istanbul'.split('|').map((x) => [x.slice(0, 2), x.slice(3)]);
/** Large cities to start with: those that share the phone's clock, then well-known ones from every part of the world. */
export function ideas(list: Row[], zone: string | undefined, most = 18): Place[] {
  const near = list.filter((r) => r.place.zone === zone).slice(0, 6).map((r) => r.place);
  const lands = new Set(near.map((p) => p.country));
  const far = KNOWN.flatMap(([country, name]) => {
    if (lands.has(country)) return [];
    const row = list.find((r) => r.place.country === country && r.place.name === name);
    return row ? [row.place] : [];
  });
  return [...near, ...far].slice(0, most);
}

const STATES: Record<string, string> = Object.fromEntries('AL Alabama|AK Alaska|AZ Arizona|AR Arkansas|CA California|CO Colorado|CT Connecticut|DE Delaware|DC District of Columbia|FL Florida|GA Georgia|HI Hawaii|ID Idaho|IL Illinois|IN Indiana|IA Iowa|KS Kansas|KY Kentucky|LA Louisiana|ME Maine|MD Maryland|MA Massachusetts|MI Michigan|MN Minnesota|MS Mississippi|MO Missouri|MT Montana|NE Nebraska|NV Nevada|NH New Hampshire|NJ New Jersey|NM New Mexico|NY New York|NC North Carolina|ND North Dakota|OH Ohio|OK Oklahoma|OR Oregon|PA Pennsylvania|RI Rhode Island|SC South Carolina|SD South Dakota|TN Tennessee|TX Texas|UT Utah|VT Vermont|VA Virginia|WA Washington|WV West Virginia|WI Wisconsin|WY Wyoming'.split('|').map((x) => [x.slice(0, 2), x.slice(3)]));
export const stateName = (code?: string) => (code ? STATES[code] ?? code : '');
/** "California" for a city in the US, "India" for Kochi, "Kerala, India" for a town that only the online search knows. */
export const placeNote = (p: Pick<Place, 'country' | 'state' | 'name'>) => {
  const state = stateName(p.state);
  if (p.country === 'US') return state && state !== p.name ? state : 'United States';
  return [state !== p.name ? state : '', countryName(p.country)].filter(Boolean).join(', ');
};

const rad = (d: number) => (d * Math.PI) / 180;
export function kmBetween(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

/** The town somebody is in. Only this town is used and kept, not the exact position. */
export function nearestPlace(list: Row[], lat: number, lng: number): Place {
  const spot = { lat, lng };
  let best = list[0].place, km = Infinity;
  for (const wide of [2.5, 180]) {
    for (const { place } of list) {
      if (Math.abs(place.lat - lat) > wide) continue;
      const d = kmBetween(place, spot);
      if (d < km) { km = d; best = place; }
    }
    if (km < Infinity) break;
  }
  if (km <= 30) return best;
  // Far from every town we know: the weather of the area, rounded to about ten kilometres.
  const a = Math.round(lat * 10) / 10, b = Math.round(lng * 10) / 10;
  return { ...best, id: `near:${a},${b}`, name: `Near ${best.name}`, lat: a, lng: b };
}

/** Towns that are too small for our list. Asks the open service of Open-Meteo, which uses GeoNames. */
export async function searchOnline(text: string): Promise<Place[]> {
  const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(text.split(',')[0].trim())}&count=10&language=en&format=json`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return readPlaces(await res.json());
}
export function readPlaces(j: any): Place[] {
  return (j?.results ?? []).flatMap((x: any): Place[] => {
    const lat = Math.round(Number(x.latitude) * 100) / 100, lng = Math.round(Number(x.longitude) * 100) / 100;
    if (!x.name || !x.country_code || !Number.isFinite(lat) || !Number.isFinite(lng)) return [];
    const state = x.country_code === 'US' ? Object.keys(STATES).find((k) => STATES[k] === x.admin1) ?? x.admin1 : x.admin1;
    return [{ id: `${x.country_code}:${x.name}:${lat},${lng}`, name: String(x.name), country: String(x.country_code), ...(state ? { state: String(state) } : {}), lat, lng, zone: String(x.timezone ?? 'UTC') }];
  });
}
