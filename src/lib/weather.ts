import { tongue } from './lang';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { APP_NAME, PREVIEW, SITE_URL } from '../config';
import { useStore } from '../store';
import type { Place, Sky, Warning, Weather, WeatherDay, WeatherHour } from '../types';
import { kmBetween } from './places';
import { now } from './time';

/**
 * The weather at the places somebody chose. Open-Meteo first, and MET Norway when it does not answer.
 * Both are open data (CC BY 4.0) and need no key. Official warnings for the US come from the National Weather Service.
 */
const FRESH = 12 * 60000;
export const MOST_PLACES = 12;

// ---- What the numbers mean ----
/** The World Meteorological Organization has a number for each kind of weather. */
export const skyOf = (code: number): Sky =>
  code === 0 ? 'clear' : code <= 2 ? 'fair' : code === 3 ? 'cloudy' : code <= 48 ? 'fog' : code <= 55 ? 'drizzle' : code <= 57 ? 'sleet'
    : code <= 63 ? 'rain' : code === 65 ? 'downpour' : code <= 67 ? 'sleet' : code <= 77 ? 'snow' : code <= 81 ? 'rain' : code === 82 ? 'downpour' : code <= 86 ? 'snow' : 'thunder';
/** MET Norway uses words, such as "lightrainshowers_day". */
export const skyFrom = (symbol: string): Sky =>
  /thunder/.test(symbol) ? 'thunder' : /snow/.test(symbol) ? 'snow' : /sleet/.test(symbol) ? 'sleet' : /heavyrain/.test(symbol) ? 'downpour' : /lightrain/.test(symbol) ? 'drizzle' : /rain/.test(symbol) ? 'rain'
    : /fog/.test(symbol) ? 'fog' : /clearsky/.test(symbol) ? 'clear' : /^cloudy/.test(symbol) ? 'cloudy' : 'fair';
const NAME: Record<Sky, string> = { clear: 'Clear', fair: 'Some clouds', cloudy: 'Cloudy', fog: 'Fog', drizzle: 'Light rain', rain: 'Rain', downpour: 'Heavy rain', sleet: 'Sleet', snow: 'Snow', thunder: 'Thunderstorms' };
export const skyName = (s: Sky, day = true) => (s === 'clear' && day ? 'Sunny' : NAME[s]);
const WET: Sky[] = ['drizzle', 'rain', 'downpour', 'sleet', 'snow', 'thunder'];
export const isWet = (s: Sky) => WET.includes(s);
/** How much each kind of weather matters, for picking the one that stands for a day. */
const WEIGHT: Record<Sky, number> = { clear: 0, fair: 1, cloudy: 2, fog: 3, drizzle: 4, rain: 5, sleet: 6, snow: 7, downpour: 8, thunder: 9 };

const HOT_LANDS = ['US', 'LR', 'BS', 'BZ', 'KY', 'PW', 'FM', 'MH', 'PR', 'GU', 'VI', 'AS', 'MP'];
/** Fahrenheit and miles for readers whose phone is set to the US and a few others, unless they choose. */
export function usesFahrenheit(chosen?: boolean): boolean {
  if (chosen !== undefined) return chosen;
  try { return HOT_LANDS.includes(/-([A-Z]{2})\b/.exec(new Intl.DateTimeFormat().resolvedOptions().locale)?.[1] ?? ''); } catch { return false; }
}
/** "4 pm" where people say it that way, "16:00" elsewhere. */
const twelve = (() => { try { return !!new Intl.DateTimeFormat(undefined, { hour: 'numeric' }).resolvedOptions().hour12; } catch { return false; } })();
export const degrees = (c: number, f: boolean) => `${Math.round(f ? c * 1.8 + 32 : c)}°`;
export const speed = (kmh: number, f: boolean) => `${Math.round(f ? kmh * 0.6214 : kmh)} ${f ? 'mph' : 'km/h'}`;
export const windName = (kmh: number) => (kmh < 12 ? 'Light wind' : kmh < 30 ? 'Some wind' : kmh < 50 ? 'Windy' : 'Strong wind');
export const airName = (n: number) => (n <= 50 ? 'good' : n <= 100 ? 'fair' : n <= 150 ? 'poor for sensitive people' : n <= 200 ? 'unhealthy' : n <= 300 ? 'very unhealthy' : 'dangerous');

// ---- Clocks ----
const HOUR = 3600000;
/** The clock of a place as text: "2026-12-30T16:05". */
export const localTime = (offset: number, t = now()) => new Date(t + offset * 1000).toISOString().slice(0, 16);
/** "2026-12-30T16:00" becomes "4 pm" or "16:00". */
export function clock(at: string, exact = false, pm = twelve): string {
  const h = Number(at.slice(11, 13)), m = at.slice(14, 16);
  if (!pm) return `${String(h).padStart(2, '0')}:${m}`;
  return `${h % 12 || 12}${exact ? `:${m}` : ''} ${h < 12 ? 'am' : 'pm'}`;
}
/** "8:30 pm" or "20:30", for a time of the settings. In other languages the sentence around it expects figures. */
export const timeText = (t: string) => (tongue() === 'en' ? clock(`2026-01-01T${t}`, true) : t);
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const dayName = (date: string, today: string) => (date === today ? 'Today' : DAYS[new Date(`${date}T12:00:00Z`).getUTCDay()]);
/** Seconds between a time zone and UTC at a moment. */
export function offsetOf(zone: string, t = now()): number {
  try {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(new Date(t)).map((x) => [x.type, Number(x.value)]));
    return Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - Math.floor(t / 60000) * 60000) / 1000);
  } catch { return 0; }
}

// ---- Reading what the services send ----
const num = (x: unknown): number | undefined => (x === null || x === undefined || !Number.isFinite(Number(x)) ? undefined : Number(x));
export function readMeteo(j: any): Weather[] {
  return (Array.isArray(j) ? j : [j]).map((x: any): Weather => {
    const n = x.current, h = x.hourly ?? {}, d = x.daily ?? {}, offset = Number(x.utc_offset_seconds ?? 0);
    if (num(n?.temperature_2m) === undefined || !Array.isArray(d.time)) throw new Error('No weather in the answer');
    return {
      at: new Date(now()).toISOString(), offset, from: 'Open-Meteo', warnings: [],
      temp: Number(n.temperature_2m), feels: num(n.apparent_temperature), sky: skyOf(Number(n.weather_code)), day: n.is_day !== 0, wind: Number(n.wind_speed_10m ?? 0), humidity: num(n.relative_humidity_2m),
      hours: (h.time ?? []).map((at: string, i: number): WeatherHour => ({ at, temp: Number(h.temperature_2m?.[i]), sky: skyOf(Number(h.weather_code?.[i])), day: h.is_day?.[i] !== 0, chance: num(h.precipitation_probability?.[i]) })).filter((y: WeatherHour) => Number.isFinite(y.temp)),
      days: d.time.map((date: string, i: number): WeatherDay => ({ date, low: Number(d.temperature_2m_min?.[i]), high: Number(d.temperature_2m_max?.[i]), sky: skyOf(Number(d.weather_code?.[i])), chance: num(d.precipitation_probability_max?.[i]), mm: num(d.precipitation_sum?.[i]), gust: num(d.wind_gusts_10m_max?.[i]) })).filter((y: WeatherDay) => Number.isFinite(y.low) && Number.isFinite(y.high)),
    };
  });
}
export function readMet(j: any, offset: number): Weather {
  const line: any[] = j?.properties?.timeseries ?? [];
  const first = line[0]?.data?.instant?.details;
  if (num(first?.air_temperature) === undefined) throw new Error('No weather in the answer');
  const step = (x: any) => x.data.next_1_hours ?? x.data.next_6_hours ?? x.data.next_12_hours;
  const hours: WeatherHour[] = [], days = new Map<string, { temps: number[]; skies: Sky[]; mm: number }>();
  let last = '';
  for (const x of line) {
    const at = localTime(offset, Date.parse(x.time)), temp = num(x.data?.instant?.details?.air_temperature), s = step(x);
    if (temp === undefined) continue;
    const symbol = String(s?.summary?.symbol_code ?? '');
    if (x.data.next_1_hours && hours.length < 24) hours.push({ at, temp, sky: skyFrom(symbol), day: !/_night/.test(symbol) && (/_day/.test(symbol) || (Number(at.slice(11, 13)) >= 6 && Number(at.slice(11, 13)) < 19)) });
    const day = days.get(at.slice(0, 10)) ?? { temps: [], skies: [], mm: 0 };
    day.temps.push(temp);
    const h = Number(at.slice(11, 13));
    if (symbol && h >= 6 && h <= 20) day.skies.push(skyFrom(symbol));
    // One amount per stretch of time, so nothing is counted twice.
    if (x.time > last) { day.mm += num(s?.details?.precipitation_amount) ?? 0; last = x.data.next_1_hours ? x.time : new Date(Date.parse(x.time) + 5 * HOUR).toISOString(); }
    days.set(at.slice(0, 10), day);
  }
  const most = (l: Sky[]): Sky => {
    const wet = l.filter(isWet);
    // A day counts as wet when it rains for a good part of it, or when there is a storm.
    const pool = wet.length >= Math.max(2, l.length / 4) || wet.some((s) => WEIGHT[s] >= 8) ? wet : l.filter((s) => !isWet(s));
    const by = new Map<Sky, number>();
    for (const s of pool.length ? pool : l) by.set(s, (by.get(s) ?? 0) + 1 + WEIGHT[s] / 20);
    return [...by].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'fair';
  };
  const symbol = String(step(line[0])?.summary?.symbol_code ?? '');
  return {
    at: new Date(now()).toISOString(), offset, from: 'MET Norway', warnings: [],
    temp: Number(first.air_temperature), sky: skyFrom(symbol), day: !/_night/.test(symbol) && hours[0]?.day !== false, wind: Number(first.wind_speed ?? 0) * 3.6, humidity: num(first.relative_humidity),
    hours, days: [...days].filter(([, d]) => d.temps.length >= 3).slice(0, 7).map(([date, d]) => ({ date, low: Math.min(...d.temps), high: Math.max(...d.temps), sky: most(d.skies), mm: Math.round(d.mm * 10) / 10 })),
  };
}
export function readWarnings(j: any, p: Pick<Place, 'lat' | 'lng'>): Warning[] {
  const seen = new Set<string>();
  const order = ['Extreme', 'Severe', 'Moderate', 'Minor'];
  return (j?.features ?? [])
    .map((f: any) => f?.properties ?? {})
    .filter((x: any) => x.event && x.status !== 'Test' && x.messageType !== 'Cancel' && !seen.has(x.event) && seen.add(x.event))
    .sort((a: any, b: any) => (order.indexOf(a.severity) + 9) % 9 - (order.indexOf(b.severity) + 9) % 9)
    .slice(0, 4)
    // Their times carry the offset of the place: "2026-12-31T18:00:00-08:00".
    .map((x: any): Warning => ({ title: String(x.event), until: typeof (x.ends ?? x.expires) === 'string' ? String(x.ends ?? x.expires).slice(0, 16) : undefined, url: `https://forecast.weather.gov/MapClick.php?lat=${p.lat}&lon=${p.lng}`, severe: x.severity === 'Extreme' || x.severity === 'Severe' }));
}

// ---- What to tell people ----
/** The hours that are still to come, from this one on. */
export const nextHours = (w: Weather, n = 12): WeatherHour[] => { const t = localTime(w.offset).slice(0, 13); return w.hours.filter((h) => h.at.slice(0, 13) >= t).slice(0, n); };
export const nextDays = (w: Weather, n = 6): WeatherDay[] => { const t = localTime(w.offset).slice(0, 10); return w.days.filter((d) => d.date >= t).slice(0, n); };
/** One sentence that says what is coming. */
export function outlook(w: Weather, f: boolean): string {
  // By the clock, not by the number of entries: some forecasts have a step for every hour, others one for every three.
  const list = nextHours(w, 13), at = (h: WeatherHour) => Date.parse(`${h.at}:00Z`) / HOUR, hours = list.filter((h) => at(h) - at(list[0]) <= 13), [today, tomorrow] = nextDays(w, 2);
  const span = hours.length > 1 ? Math.round(at(hours[hours.length - 1]) - at(hours[0])) : 0;
  const soon = (i: number) => hours.slice(i).filter((h) => at(h) - at(hours[i]) < 4);
  const wet = (h: WeatherHour) => isWet(h.sky) && (h.chance === undefined || h.chance >= 35);
  const words = (h: WeatherHour, i: number) => (h.sky === 'snow' ? 'Snow' : h.sky === 'sleet' ? 'Sleet' : soon(i).some((x) => x.sky === 'thunder') ? 'Thunderstorms' : soon(i).some((x) => x.sky === 'downpour') ? 'Heavy rain' : soon(i).every((x) => x.sky === 'drizzle' || !isWet(x.sky)) ? 'Light rain' : 'Rain');
  if (span >= 5) {
    const start = hours.findIndex(wet);
    if (start === 0) {
      const stop = hours.findIndex((h, i) => i > 0 && !wet(h) && !(hours[i + 1] && wet(hours[i + 1])));
      return stop < 0 ? `${words(hours[0], 0)} for the next ${span} hours.` : `${words(hours[0], 0)} until about ${clock(hours[stop].at)}.`;
    }
    if (start > 0) return `${words(hours[start], start)} from about ${clock(hours[start].at)}.`;
  }
  if (!tomorrow) return span ? `Dry for the next ${span} hours.` : `${skyName(w.sky, w.day)} now.`;
  const change = today ? tomorrow.high - today.high : 0;
  const step = change >= 4 ? 'warmer' : change <= -4 ? 'colder' : '';
  const sky = `${tomorrow.sky === 'snow' ? 'Snow' : tomorrow.sky === 'thunder' ? 'Thunderstorms' : tomorrow.sky === 'downpour' ? 'Heavy rain' : 'Rain'}`;
  if (isWet(tomorrow.sky)) return `${sky} tomorrow, up to ${degrees(tomorrow.high, f)}.`;
  return `Dry tomorrow${step ? ` and ${step}` : ''}, up to ${degrees(tomorrow.high, f)}.`;
}
export interface HeadsUp { key: string; title: string; text: string }
/** Weather that can hurt or spoil plans within the next day. From the forecast, so it is a hint and not an official warning. */
export function headsUp(w: Weather, f: boolean): HeadsUp[] {
  const hours = nextHours(w, 24), day = nextDays(w, 2), out: HeadsUp[] = [];
  const when = (i: number) => (i <= 0 ? 'now' : `from about ${clock(hours[i].at)}`);
  const sure = (h: WeatherHour) => h.chance === undefined || h.chance >= 45;
  const storm = hours.findIndex((h) => h.sky === 'thunder' && sure(h));
  if (storm >= 0) out.push({ key: `thunder ${hours[storm].at.slice(0, 10)}`, title: 'Thunderstorms', text: `Expected ${when(storm)}.` });
  const flood = day.find((d) => (d.mm ?? 0) >= 40 && !['snow', 'sleet'].includes(d.sky));
  if (flood) out.push({ key: `rain ${flood.date}`, title: (flood.mm ?? 0) >= 100 ? 'Very heavy rain' : 'Heavy rain', text: `About ${f ? `${(flood.mm! / 25.4).toFixed(1)} inches` : `${Math.round(flood.mm!)} mm`} ${flood.date === day[0].date ? 'today' : 'tomorrow'}. Streets can flood.` });
  const snow = day.find((d) => d.sky === 'snow' && (d.mm ?? 0) >= 10);
  if (snow) out.push({ key: `snow ${snow.date}`, title: 'Heavy snow', text: `Expected ${snow.date === day[0].date ? 'today' : 'tomorrow'}. Roads can be hard to use.` });
  const wind = day.find((d) => (d.gust ?? 0) >= 80);
  if (wind) out.push({ key: `wind ${wind.date}`, title: 'Strong wind', text: `Gusts of up to ${speed(wind.gust!, f)} ${wind.date === day[0].date ? 'today' : 'tomorrow'}.` });
  const hot = day.find((d) => d.high >= 40);
  if (hot) out.push({ key: `heat ${hot.date}`, title: 'Great heat', text: `Up to ${degrees(hot.high, f)} ${hot.date === day[0].date ? 'today' : 'tomorrow'}. Drink enough and stay in the shade.` });
  const cold = day.find((d) => d.low <= -20);
  if (cold) out.push({ key: `cold ${cold.date}`, title: 'Bitter cold', text: `Down to ${degrees(cold.low, f)} ${cold.date === day[0].date ? 'today' : 'tomorrow'}.` });
  if ((w.air ?? 0) > 150) out.push({ key: `air ${localTime(w.offset).slice(0, 10)}`, title: 'Bad air', text: `The air is ${airName(w.air!)} right now.` });
  return out;
}

// ---- Asking the services ----
async function json(url: string, headers?: Record<string, string>): Promise<any> {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), 12000);
  try {
    const res = await fetch(url, { signal: stop.signal, headers });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally { clearTimeout(timer); }
}
const spots = (list: Place[]) => `latitude=${list.map((p) => p.lat).join()}&longitude=${list.map((p) => p.lng).join()}`;
const METEO = (list: Place[]) => `https://api.open-meteo.com/v1/forecast?${spots(list)}&current=temperature_2m,apparent_temperature,relative_humidity_2m,is_day,weather_code,wind_speed_10m&hourly=temperature_2m,weather_code,is_day,precipitation_probability&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,wind_gusts_10m_max&timezone=auto&forecast_days=7&forecast_hours=36`;
const AIR = (list: Place[]) => `https://air-quality-api.open-meteo.com/v1/air-quality?${spots(list)}&current=us_aqi`;
const MET = (p: Place) => `https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${p.lat}&lon=${p.lng}`;
/** MET Norway and the US service ask every app to say who it is. */
const WHO = { 'User-Agent': `${APP_NAME}/1.0 (+${SITE_URL}/support.html)` };

async function ask(list: Place[]): Promise<Record<string, Weather>> {
  const out: Record<string, Weather> = {};
  try {
    const got = readMeteo(await json(METEO(list)));
    if (got.length !== list.length) throw new Error('Not all places came back');
    list.forEach((p, i) => { out[p.id] = got[i]; });
  } catch {
    await Promise.allSettled(list.map(async (p) => { out[p.id] = readMet(await json(MET(p), WHO), offsetOf(p.zone)); }));
    if (!Object.keys(out).length) throw new Error('No weather service answered');
  }
  // Nice to have. The weather shows without them too.
  await Promise.allSettled([
    json(AIR(list)).then((j) => (Array.isArray(j) ? j : [j]).forEach((x: any, i: number) => { const n = num(x?.current?.us_aqi); if (n !== undefined && out[list[i]?.id]) out[list[i].id].air = Math.round(n); })),
    ...list.filter((p) => p.country === 'US').map(async (p) => { const l = readWarnings(await json(`https://api.weather.gov/alerts/active?point=${p.lat},${p.lng}`, WHO), p); if (out[p.id]) out[p.id].warnings = l; }),
  ]);
  return out;
}

let line: Promise<void> = Promise.resolve();
/** New weather for the chosen places, if what we have is older than a few minutes. Throws when nothing could be read. */
export function refreshWeather(force = false): Promise<void> {
  const { places, weather, edition } = useStore.getState();
  if (PREVIEW) {
    // The preview cannot ask a weather service. It has the weather of some cities, and uses the nearest within 90 km.
    const have = edition?.weather ?? [];
    const near = (p: Place) => have.map((x) => ({ x, km: kmBetween(p, x) })).sort((a, b) => a.km - b.km)[0];
    const next = Object.fromEntries(places.flatMap((p) => { const n = near(p); return n && n.km < 90 ? [[p.id, { ...n.x.weather, from: n.km > 12 ? `${n.x.name}, ${Math.round(n.km)} km away` : n.x.weather.from }]] : []; }));
    if (JSON.stringify(next) !== JSON.stringify(weather)) useStore.getState().set({ weather: next });
    return Promise.resolve();
  }
  // One question at a time. A place that was added meanwhile is asked for right after.
  line = line.catch(() => {}).then(async () => {
    const st = useStore.getState();
    const old = st.places.filter((p) => !st.weather[p.id] || now() - Date.parse(st.weather[p.id].at) > (force ? 60000 : FRESH));
    if (!old.length) return;
    const got = await ask(old), { places: still, weather: had, set } = useStore.getState();
    const all: Record<string, Weather> = { ...had, ...got };
    set({ weather: Object.fromEntries(still.flatMap((p) => (all[p.id] ? [[p.id, all[p.id]]] : []))) });
  });
  return line;
}

/** Keeps the weather fresh while a page that shows it is open. */
export function useWeather() {
  const places = useStore((s) => s.places), weather = useStore((s) => s.weather), ready = useStore((s) => !!s.edition);
  const [state, setState] = useState<'busy' | 'ready' | 'offline'>('ready');
  const ids = places.map((p) => p.id).join();
  useEffect(() => {
    let here = true;
    const go = (force = false) => {
      if (!places.length) return;
      if (places.some((p) => !weather[p.id])) setState('busy');
      refreshWeather(force).then(() => here && setState('ready'), () => here && setState('offline'));
    };
    go();
    const timer = setInterval(go, FRESH);
    const sub = AppState.addEventListener('change', (st) => { if (st === 'active') go(); });
    return () => { here = false; clearInterval(timer); sub.remove(); };
  }, [ids, ready]);
  return { places, weather, state, again: () => { setState('busy'); refreshWeather(true).then(() => setState('ready'), () => setState('offline')); } };
}
