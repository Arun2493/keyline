import { PREVIEW } from '../config';
import type { EarthEvent, EarthKind, Edition } from '../types';
import { countryName } from './geo';
import { now } from './time';

/**
 * What nature does right now: storms, floods, wildfires, droughts, volcanoes, earthquakes and more. Free and open data from
 * GDACS (the disaster service of the UN and the EU), NASA and the US Geological Survey.
 * The newsroom collects it once an hour for everybody. The phone adds the newest earthquakes, and does all of it when there is no newsroom.
 */
const QUAKES = 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_week.geojson';
const NASA = 'https://eonet.gsfc.nasa.gov/api/v3/events?status=open&days=14&limit=50&category=severeStorms,volcanoes,dustHaze,tempExtremes,snow,landslides';
const ICE = 'https://eonet.gsfc.nasa.gov/api/v3/events?status=open&days=30&limit=12&category=seaLakeIce';
const day = (t: number) => new Date(t).toISOString().slice(0, 10);
const GDACS = (types: string, days: number) => `https://www.gdacs.org/gdacsapi/api/events/geteventlist/SEARCH?eventlist=${types}&fromdate=${day(now() - days * 864e5)}&todate=${day(now() + 864e5)}&alertlevel=green;orange;red`;

export const KINDS: { key: EarthKind; name: string }[] = [
  { key: 'storm', name: 'Storms' }, { key: 'flood', name: 'Floods' }, { key: 'fire', name: 'Wildfires' }, { key: 'drought', name: 'Droughts' }, { key: 'heat', name: 'Heat and cold' }, { key: 'snow', name: 'Snow' },
  { key: 'volcano', name: 'Volcanoes' }, { key: 'quake', name: 'Earthquakes' }, { key: 'dust', name: 'Dust' }, { key: 'slide', name: 'Landslides' }, { key: 'ice', name: 'Icebergs' },
];
const FROM_NASA: Record<string, EarthKind> = { severeStorms: 'storm', volcanoes: 'volcano', floods: 'flood', wildfires: 'fire', drought: 'drought', dustHaze: 'dust', tempExtremes: 'heat', snow: 'snow', landslides: 'slide', seaLakeIce: 'ice' };
const FROM_GDACS: Record<string, EarthKind> = { TC: 'storm', FL: 'flood', VO: 'volcano', DR: 'drought', WF: 'fire', EQ: 'quake' };

const json = async (url: string) => {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), 15000);
  try {
    const res = await fetch(url, { signal: stop.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as any;
  } finally {
    clearTimeout(timer);
  }
};

/** One odd record must never take the whole page down. */
const timeOf = (x: unknown) => { const d = new Date(typeof x === 'string' && /^\d{4}-\d\d-\d\dT[\d:.]+$/.test(x) ? `${x}Z` : (x as string)); return x === null || x === undefined || Number.isNaN(d.getTime()) ? '' : d.toISOString(); };
const sound = (e: EarthEvent) => Number.isFinite(e.lat) && Number.isFinite(e.lng) && Math.abs(e.lat) <= 90 && !!e.at;

export function readQuakes(j: any): EarthEvent[] {
  return (j?.features ?? [])
    .map((f: any): EarthEvent => ({
      id: String(f.id), kind: 'quake', title: String(f.properties?.place ?? 'At sea'), size: Number(f.properties?.mag), at: timeOf(f.properties?.time),
      lng: Number(f.geometry?.coordinates?.[0]), lat: Number(f.geometry?.coordinates?.[1]), url: String(f.properties?.url ?? ''), ...(Number(f.properties?.mag) >= 7 ? { level: 3 as const } : {}),
    }))
    .filter((e: EarthEvent) => e.size! >= 5.4 && sound(e))
    .slice(0, 14);
}
export function readEvents(j: any): EarthEvent[] {
  return (j?.events ?? []).flatMap((e: any): EarthEvent[] => {
    const kind = FROM_NASA[e.categories?.[0]?.id];
    const spots = (e.geometry ?? []).filter((g: any) => g?.type === 'Point' && Array.isArray(g.coordinates));
    const last = spots.at(-1);
    if (!kind || !last) return [];
    // Wind comes in knots and ice in square sea miles.
    const n = Number(last.magnitudeValue), size = !(n > 0) ? undefined : last.magnitudeUnit === 'kts' ? Math.round(n * 1.852) : last.magnitudeUnit === 'NM^2' ? Math.round(n * 3.43) : undefined;
    const since = timeOf(spots[0].date), at = timeOf(last.date);
    return [{ id: String(e.id), kind, title: String(e.title), lng: Number(last.coordinates[0]), lat: Number(last.coordinates[1]), at, ...(since && since.slice(0, 10) < at.slice(0, 10) && Date.parse(at) - Date.parse(since) < 300 * 864e5 ? { since } : {}), ...(size ? { size } : {}), url: kind === 'ice' ? 'https://usicecenter.gov/Products/AntarcIcebergs' : String(e.sources?.[0]?.url ?? e.link ?? '') }];
  }).filter(sound);
}
/** GDACS rates each event: green, orange or red. Many fires or floods in one country become one line. */
export function readGdacs(j: any): EarthEvent[] {
  const all: EarthEvent[] = (j?.features ?? []).flatMap((f: any): EarthEvent[] => {
    const p = f?.properties ?? {}, kind = FROM_GDACS[p.eventtype], sev = p.severitydata ?? {};
    if (!kind || kind === 'quake') return [];
    const n = Number(sev.severity), at = timeOf(p.todate), since = timeOf(p.fromdate);
    const level = p.alertlevel === 'Red' ? 3 : p.alertlevel === 'Orange' ? 2 : undefined;
    const countries = [...new Set((p.affectedcountries ?? []).map((c: any) => String(c.iso2 ?? '')).filter((c: string) => /^[A-Z]{2}$/.test(c)))] as string[];
    return [{
      id: `${p.eventtype}${p.eventid}`, kind, lng: Number(f.geometry?.coordinates?.[0]), lat: Number(f.geometry?.coordinates?.[1]), at, ...(since ? { since } : {}),
      title: kind === 'storm' ? stormName(String(p.eventname ?? ''), String(sev.severitytext ?? ''), Number(f.geometry?.coordinates?.[1]), Number(f.geometry?.coordinates?.[0])) : String((kind === 'volcano' && p.eventname) || p.name || ''),
      ...(n > 0 ? { size: Math.round(kind === 'fire' ? n / 100 : n) } : {}), ...(countries.length ? { countries } : {}), ...(level ? { level } : {}), url: String(p.url?.report ?? 'https://www.gdacs.org/'),
    }];
  }).filter(sound);
  const lead = new Map<string, EarthEvent>();
  for (const e of all) {
    const key = e.kind === 'fire' || e.kind === 'flood' ? `${e.kind} ${e.countries?.[0] ?? e.id}` : e.id;
    const had = lead.get(key);
    if (!had) { lead.set(key, { ...e, count: 1 }); continue; }
    const better = (e.level ?? 1) - (had.level ?? 1) || (e.kind === 'fire' ? (e.size ?? 0) - (had.size ?? 0) : Date.parse(e.at) - Date.parse(had.at));
    lead.set(key, { ...(better > 0 ? e : had), count: had.count! + 1 });
  }
  return [...lead.values()].map(({ count, ...e }) => (count! > 1 ? { ...e, count } : e));
}
/** "ZITA-26" in the South Pacific becomes "Cyclone Zita". */
function stormName(raw: string, text: string, lat: number, lng: number): string {
  const name = raw.replace(/-\d+$/, '').toLowerCase().replace(/(^|[\s-])\p{L}/gu, (x) => x.toUpperCase());
  const what = /tropical (storm|depression)/i.test(text) ? 'Tropical storm' : lat < 0 || (lng > 40 && lng < 100) ? 'Cyclone' : lng >= 100 ? 'Typhoon' : 'Hurricane';
  return name ? `${what} ${name}` : what;
}

const order = (a: EarthEvent, b: EarthEvent) => (b.level ?? 1) - (a.level ?? 1) || (a.kind === b.kind && a.kind !== 'quake' && a.kind !== 'storm' ? (b.size ?? 0) - (a.size ?? 0) : 0) || Date.parse(b.at) - Date.parse(a.at);
/** Kinds take turns, the most serious of each first. So earthquakes never fill the page. */
export function mixEarth(list: EarthEvent[], kinds: EarthKind[] = []): EarthEvent[] {
  const lines = KINDS.filter((k) => !kinds.length || kinds.includes(k.key)).map((k) => list.filter((e) => e.kind === k.key).sort(order)).filter((l) => l.length);
  return Array.from({ length: Math.max(0, ...lines.map((l) => l.length)) }, (_, i) => lines.flatMap((l) => (l[i] ? [l[i]] : [])).sort((a, b) => (i ? 0 : (b.level ?? 1) - (a.level ?? 1)))).flat();
}
/** NASA and GDACS often have the same storm or volcano. */
const same = (a: EarthEvent, b: EarthEvent) => a.kind === b.kind && (Math.hypot(a.lat - b.lat, a.lng - b.lng) < (a.kind === 'storm' ? 6 : 0.6) || (a.kind === 'storm' && a.title.split(' ').pop()!.length > 3 && b.title.toLowerCase().includes(a.title.split(' ').pop()!.toLowerCase())));

/** Everything from all services. Throws only when none of them answers. */
export async function collectEarth(ice = false): Promise<EarthEvent[]> {
  const got = await Promise.allSettled([json(GDACS('TC;FL;VO;DR', 4)).then(readGdacs), json(GDACS('WF', 2)).then(readGdacs), json(NASA).then(readEvents), json(QUAKES).then(readQuakes), ...(ice ? [json(ICE).then(readEvents)] : [])]);
  if (got.every((g) => g.status === 'rejected')) throw new Error('None of the services for nature events answered');
  const out: EarthEvent[] = [];
  for (const g of got) if (g.status === 'fulfilled') for (const e of g.value) if (!out.some((x) => same(x, e))) out.push(e);
  // The largest few are enough where a service lists hundreds.
  const most: Partial<Record<EarthKind, number>> = { fire: 10, flood: 14, drought: 8, ice: 2, quake: 10 };
  return KINDS.flatMap((k) => out.filter((e) => e.kind === k.key).sort(order).slice(0, most[k.key] ?? 8));
}

let kept: { at: number; list: EarthEvent[] } | null = null;
export async function earthNow(edition?: Pick<Edition, 'earth' | 'generatedAt'>): Promise<EarthEvent[]> {
  if (PREVIEW) return edition?.earth ?? [];
  if (kept && now() - kept.at < 20 * 60000) return kept.list;
  const ours = edition?.earth?.length && now() - Date.parse(edition.generatedAt) < 6 * 3.6e6 ? edition.earth : undefined;
  let list: EarthEvent[];
  try {
    // The newsroom has done the work already, only earthquakes may be newer.
    list = ours ? await json(QUAKES).then((j) => [...ours.filter((e) => e.kind !== 'quake'), ...readQuakes(j)], () => ours) : await collectEarth();
  } catch (e) {
    if (kept) return kept.list;
    throw e;
  }
  kept = { at: now(), list };
  return list;
}

const DIRECTION: Record<string, string> = { N: 'north', S: 'south', E: 'east', W: 'west' };
/** "50 km WNW of San Antonio, Argentina" becomes "50 km north-west of San Antonio, Argentina". */
export function plainPlace(title: string): string {
  const m = /^(\d+) km ([NSEW]{1,3}) of (.+)$/.exec(title);
  if (!m) return title.replace(/ Volcano,/, ',');
  const d = m[2].length === 3 ? m[2].slice(1) : m[2];
  return `${m[1]} km ${[...d].map((x) => DIRECTION[x]).join('-')} of ${m[3]}`;
}
export function eventName(e: EarthEvent): string {
  const volcano = e.title.replace(/^eruption (of )?/i, '').split(/ volcano|,/i)[0].trim();
  switch (e.kind) {
    case 'quake': return `Earthquake of ${e.size!.toFixed(1)}`;
    case 'storm': return e.title || 'Storm';
    case 'flood': return (e.count ?? 1) > 1 ? 'Floods' : 'Flood';
    case 'fire': return 'Wildfires';
    case 'drought': return 'Drought';
    case 'volcano': return volcano ? `Volcano ${volcano}` : 'Active volcano';
    case 'ice': return e.title;
    default: return e.title.split(',')[0] || KINDS.find((k) => k.key === e.kind)!.name;
  }
}
/** Where it is: "Türkiye", or "Aruba, Bolivia, Brazil and 8 more". */
export function eventPlace(e: EarthEvent): string {
  if (e.kind === 'quake') return plainPlace(e.title);
  if (e.kind === 'ice') return e.lat < -50 ? 'Off Antarctica' : 'At sea';
  const names = (e.countries ?? []).map(countryName);
  if (names.length) return names.length > 4 ? `${names.slice(0, 3).join(', ')} and ${names.length - 3} more countries` : names.join(', ');
  return e.title.split(',').slice(1).join(',').trim() || 'At sea';
}
/** What a size means, in words. */
export const quakeNote = (size: number) => (size >= 7 ? 'Major. Can do heavy damage over a wide area.' : size >= 6 ? 'Strong. Can do damage near the centre.' : 'Moderate. Often felt, rarely harmful.');
const area = (km2: number, miles: boolean) => { const n = miles ? km2 * 0.3861 : km2; return `${n >= 1e6 ? `${(n / 1e6).toFixed(1)} million` : Math.round(n >= 1000 ? Math.round(n / 100) * 100 : n).toLocaleString('en-US')} square ${miles ? 'miles' : 'km'}`; };
export function eventNote(e: EarthEvent, miles = false): string {
  const bad = e.level === 3 ? 'Severe. ' : e.level === 2 ? 'Serious. ' : '';
  switch (e.kind) {
    case 'quake': return quakeNote(e.size!);
    case 'storm': return `${bad}${e.size ? `Winds of up to ${Math.round(miles ? e.size * 0.6214 : e.size)} ${miles ? 'mph' : 'km/h'}.` : ''}`.trim();
    case 'fire': return `${bad}${(e.count ?? 1) > 1 ? `${e.count} large fires. The largest burned about ${area(e.size ?? 0, miles)}.` : e.size ? `About ${area(e.size, miles)} burned.` : ''}`.trim();
    case 'drought': return `${bad}${e.size ? `Fields are too dry on about ${area(e.size, miles)}.` : ''}`.trim();
    case 'ice': return e.size ? `About ${area(e.size, miles)}, drifting.` : 'Drifting.';
    default: return bad.trim();
  }
}
