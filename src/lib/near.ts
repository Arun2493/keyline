import data from '../data/near.json';
import { PREVIEW } from '../config';
import { homeOf, useStore } from '../store';
import type { Edition, Headline, Place, Story } from '../types';
import { docsFrom } from './docs';
import { getText } from './edition';
import { kmBetween, plain } from './places';
import { leftOut } from './skip';
import { isSoft } from './topics';
import { hash } from './text';
import { now } from './time';
import { allOf } from './all';

/** News from where the reader is. The phone reads a few news sites of the city, the state or the country by itself. */
type Local = [outlet: string, country: string, state: string, lat: number, lng: number, url: string];
export interface Site { outlet: string; url: string; local: boolean }

/** The sites of the reader's own area first, then those of the country. */
export function sitesFor(p: Pick<Place, 'country' | 'state' | 'lat' | 'lng'>, skip?: string[]): Site[] {
  const all = (data.local as Local[]).filter((x) => x[1] === p.country && !leftOut(x[5], skip)).map((x) => ({ x, km: kmBetween(p, { lat: x[3], lng: x[4] }) })).sort((a, b) => a.km - b.km);
  // Up to 160 km away is near. In the US the same state will do. A second site only counts when it is about as near as the first.
  const near = all.filter(({ x, km }) => km < 160 || (!!x[2] && x[2] === p.state)).filter((y, _i, l) => y.km < l[0].km + 40).slice(0, 2);
  const land = ((data.country as unknown as Record<string, [string, string][]>)[p.country] ?? []).filter(([, url]) => !leftOut(url, skip));
  return [...near.map(({ x }) => ({ outlet: x[0], url: x[5], local: true })), ...land.map(([outlet, url]) => ({ outlet, url, local: false }))];
}

/** Local news first, and the newest of it. A headline that names the town moves up by some hours. */
export function arrange(list: Headline[], town: string): Headline[] {
  const seen = new Set<string>(), name = plain(town.replace(/^Near /, ''));
  const when = (h: Headline) => Date.parse(h.at) + (plain(h.title).includes(name) ? 8 * 3.6e6 : 0);
  return list
    .filter((h) => { const k = plain(h.title).slice(0, 60); return h.title.length > 12 && !seen.has(k) && !!seen.add(k); })
    .sort((a, b) => Number(!!b.local) - Number(!!a.local) || when(b) - when(a));
}

export async function readNear(p: Place, skip?: string[], get: (url: string, ms?: number) => Promise<string> = getText): Promise<Headline[]> {
  const lists = await Promise.all(sitesFor(p, skip).map(async (s): Promise<Headline[]> => {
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
    const list = await readNear(p, st.edition?.skip), after = useStore.getState();
    // Nothing came, for example without internet: what we had stays.
    if (after.home === p.id && (list.length || after.near?.place !== p.id)) after.set({ near: { place: p.id, at: now(), list } });
  })().finally(() => { busy = null; });
  return busy;
}
