import { EDITION_URL, PREVIEW } from '../config';
import { MySource, useStore } from '../store';
import { getJson } from './json';
import { plain } from './places';

/**
 * Every news site that the newsroom reads can be added to "My sites", also in a browser, because its stories lie next to the edition.
 * Any other site can be added by its address. The phone app reads it itself. A browser may only do that when the site allows it.
 */
export interface SiteInfo { outlet: string; country: string; host: string; lang: string; id: string; /** How much it writes, so the large ones come first. */ n: number }
let kept: { at: string; list: SiteInfo[] } | undefined;
const is = (x: unknown): x is string => typeof x === 'string';

export async function siteList(): Promise<SiteInfo[]> {
  const at = useStore.getState().edition?.generatedAt ?? '';
  if (PREVIEW || !EDITION_URL) return [];
  if (kept?.at === at) return kept.list;
  const x = (await getJson(EDITION_URL.replace(/[^/]*$/, 'sites.json'), 15000, 2e6)) as { list?: unknown };
  const list = (Array.isArray(x?.list) ? x.list : []).filter((r): r is string[] => Array.isArray(r) && r.length > 4 && r.slice(0, 5).every(is) && !!r[0] && r[0].length < 80 && /^[a-z0-9]{3,40}$/i.test(r[4])).slice(0, 5000)
    .map(([outlet, country, host, lang, id, n]) => ({ outlet, country, host, lang, id, n: Number(n) || 0 }));
  kept = { at, list };
  return list;
}

/** The sites that fit what the reader types. Without a word, those of the reader's own country and language. */
export function findSites(list: SiteInfo[], raw: string, land?: string, lang = 'en'): SiteInfo[] {
  const typed = raw.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/.*$/, ''), word = plain(typed);
  if (!word) return list.filter((x) => x.country === land || (lang !== 'en' && x.lang === lang)).sort((a, b) => Number(b.lang === lang) - Number(a.lang === lang) || b.n - a.n).slice(0, 60);
  const points = (x: SiteInfo) => { const n = plain(x.outlet), h = x.host.toLowerCase(); return n === word || h === typed ? 5 : n.startsWith(word) ? 4 : h.startsWith(typed) ? 3.5 : n.replace(/^the /, '').startsWith(word) || n.includes(` ${word}`) ? 3 : (typed.includes('.') && typed.length > 5 && h.split('.')[0] === typed.split('.')[0]) ? 2.5 : n.includes(word) || h.includes(typed) ? 2 : 0; };
  return list.map((x) => ({ x, n: points(x) + (x.country === land ? 0.4 : 0) })).filter((y) => y.n >= 1).sort((a, b) => b.n - a.n || a.x.outlet.length - b.x.outlet.length).slice(0, 60).map((y) => y.x);
}
export const asSource = (x: SiteInfo): MySource => ({ url: `https://${x.host}/`, name: x.outlet, file: x.id });
