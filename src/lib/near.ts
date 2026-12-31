import data from '../data/near.json';
import { Platform } from 'react-native';
import { EDITION_URL, PREVIEW } from '../config';
import { homeOf, useStore } from '../store';
import type { Edition, Headline, Place, Story } from '../types';
import { docsFrom } from './docs';
import { getText } from './edition';
import { soundTown } from './guard';
import { getJson } from './json';
import { openLand } from './land';
import { kmBetween, plain } from './places';
import { leftOut } from './skip';
import { isSoft } from './topics';
import { hash } from './text';
import { now } from './time';
import { allOf } from './all';

/** News from where the reader is: the news sites of the town, and what the papers of the country write. */
type Local = [outlet: string, country: string, state: string, lat: number, lng: number, url: string];
export interface Site { outlet: string; url: string; local: boolean }

/** The sites of the reader's own area first, then those of the country. */
export function sitesFor(p: Pick<Place, 'country' | 'state' | 'lat' | 'lng'>, skip?: string[]): Site[] {
  const all = (data.local as Local[]).filter((x) => x[1] === p.country && !leftOut(x[5], skip)).map((x) => ({ x, km: kmBetween(p, { lat: x[3], lng: x[4] }) })).sort((a, b) => a.km - b.km);
  // Up to 160 km away is near. In the US the same state will do. More sites only count when they are about as near as the first.
  const near = all.filter(({ x, km }) => km < 160 || (!!x[2] && x[2] === p.state)).filter((y, _i, l) => y.km < l[0].km + 50).slice(0, 8);
  const land = ((data.country as unknown as Record<string, [string, string][]>)[p.country] ?? []).filter(([, url]) => !leftOut(url, skip));
  return [...near.map(({ x }) => ({ outlet: x[0], url: x[5], local: true })), ...land.map(([outlet, url]) => ({ outlet, url, local: false }))];
}

/**
 * Local news first, and the newest of it. A headline that names the town moves up by some hours. Every further headline of the same
 * outlet moves down by some, so a site that writes all day long does not fill the list alone.
 */
export function arrange(list: Headline[], town: string): Headline[] {
  const seen = new Set<string>(), name = plain(town.replace(/^Near /, '')), nth = new Map<string, number>();
  const when = (h: Headline) => Date.parse(h.at) + (plain(h.title).includes(name) ? 8 * 3.6e6 : 0);
  const once = list.filter((h) => { const k = plain(h.title).slice(0, 60); return h.title.length > 12 && !seen.has(k) && !!seen.add(k); }).sort((a, b) => when(b) - when(a));
  const points = new Map(once.map((h) => { const n = nth.get(h.outlet) ?? 0; nth.set(h.outlet, n + 1); return [h, when(h) - n * 7 * 3.6e6] as const; }));
  return inTurns(once.sort((a, b) => Number(!!b.local) - Number(!!a.local) || points.get(b)! - points.get(a)!), (h) => `${!!h.local} ${h.outlet}`);
}
/** The same order, but nobody speaks twice in a row while somebody else has something to say. */
export function inTurns<T>(list: T[], who: (x: T) => string): T[] {
  const rest = [...list], out: T[] = [];
  while (rest.length) {
    const last = out.length ? who(out[out.length - 1]) : '', i = rest.slice(0, 12).findIndex((x) => who(x) !== last);
    out.push(...rest.splice(Math.max(0, i), 1));
  }
  return out;
}
/** Each outlet in turn, with its best story first. */
export function oneByOne<T>(list: T[], who: (x: T) => string): T[] {
  const by = new Map<string, T[]>();
  for (const x of list) by.set(who(x), [...(by.get(who(x)) ?? []), x]);
  return Array.from({ length: Math.max(0, ...[...by.values()].map((l) => l.length)) }, (_, n) => [...by.values()].flatMap((l) => l[n] ?? [])).flat();
}

/** What the newsroom read at this site in the last hours. */
async function fromUs(s: Site): Promise<Headline[]> {
  if (!s.local || !EDITION_URL) return [];
  try {
    const { at, list } = soundTown(await getJson(EDITION_URL.replace(/[^/]*$/, `near/${hash(s.url)}.json`), 9000, 2e5), s.outlet);
    return now() - at < 5 * 3.6e6 ? list : [];
  } catch { return []; }
}

/** `country` is off when the newsroom has enough from there. Then the phone need not ask the large papers as well. */
export async function readNear(p: Place, skip?: string[], get: (url: string, ms?: number) => Promise<string> = getText, country = true): Promise<Headline[]> {
  const lists = await Promise.all(sitesFor(p, skip).filter((s) => s.local || country).map(async (s): Promise<Headline[]> => {
    const ours = await fromUs(s);
    // A browser may ask only a few sites by itself, so there the newsroom has to do.
    if (ours.length || (Platform.OS === 'web' && s.local)) return ours;
    try {
      return docsFrom(await get(s.url, 9000), { outlet: s.outlet, country: p.country, topic: 'world' }, now(), s.local ? 72 : 36).slice(0, s.local ? 16 : 6)
        .map((d) => ({ id: d.id, title: d.title, outlet: d.outlet, url: d.url, at: new Date(d.published).toISOString(), ...(s.local ? { local: true } : {}) }));
    } catch { return []; }
  }));
  return arrange(lists.flat(), p.name);
}

/** The preview cannot read news sites. It has the local headlines of some cities, and the sources of its own stories for the country. */
function fromPreview(e: Edition | undefined, p: Place): Headline[] {
  const spot = (e?.near ?? []).map((x) => ({ x, km: kmBetween(p, x) })).sort((a, b) => a.km - b.km)[0];
  const all = allOf(e).filter((s) => !isSoft(s.topic)), about = all.filter((s) => s.countries.includes(p.country));
  const from = (l: Story[]) => l.flatMap((s) => s.sources.filter((r) => r.country === p.country && r.title && !r.lang).map((r): Headline => ({ id: hash(r.url), title: r.title!, outlet: r.outlet, url: r.url, at: s.publishedAt })));
  const own = from(about), land = own.length > 3 ? own : from(all);
  return arrange([...(spot && spot.km < 120 ? spot.x.list : []), ...land], p.name);
}

let busy: Promise<void> | null = null;
/** New headlines for the place of the reader, when the last ones are older than half an hour. */
export function refreshNear(force = false): Promise<void> {
  busy ??= (async () => {
    const st = useStore.getState(), p = homeOf(st);
    if (!p) return;
    if (PREVIEW) return st.set({ near: { place: p.id, at: now(), list: fromPreview(st.edition, p) } });
    if (!force && st.near?.place === p.id && st.near.list.length && now() - st.near.at < 30 * 60000) return;
    await openLand(p.country);
    const enough = (useStore.getState().more[p.country]?.stories.length ?? 0) > 3;
    const list = await readNear(p, st.edition?.skip, getText, !enough), after = useStore.getState();
    // Nothing came, for example without internet: what we had stays.
    if (after.home === p.id && (list.length || after.near?.place !== p.id)) after.set({ near: { place: p.id, at: now(), list } });
  })().finally(() => { busy = null; });
  return busy;
}
