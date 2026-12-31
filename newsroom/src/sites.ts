import { NO_NEWS } from '../../src/lib/compose';
import { countryName, isCountry, placesIn } from '../../src/lib/geo';
import { hash, tidyText, tidyTitle } from '../../src/lib/text';
import { guessTopic } from '../../src/lib/topics';
import type { Story, Topic } from '../../src/types';
import { headOf, shortOwn } from './own';
import type { Article } from './read';

/**
 * Every site that we read, one small file for each, so a reader can add any of them to "My sites". A browser may not read another
 * site by itself, and most sites say no. Here the newsroom has already read them, so adding one works everywhere.
 */
const MOST = 12;
/** outlet, country, host, language, file, and how many articles it had */
export type SiteRow = [string, string, string, string, string, number];

/** One article as a story of its own. */
export function single(a: Article): Story | null {
  const english = a.lang === 'en', code = a.lang.slice(0, 2), headline = english ? tidyTitle(a.title, a.outlet) : headOf(a), summary = english ? tidyText(shortOwn(a.summary, code)) : shortOwn(a.summary, code);
  if (headline.length < 8 || (english && NO_NEWS.test(headline))) return null;
  const lands = (english ? placesIn(headline, summary.slice(0, 300)) : []).slice(0, 3), countries = lands.length ? lands : a.country && isCountry(a.country) ? [a.country] : [];
  return {
    id: a.id, topic: (english ? guessTopic(headline, summary, a.topic) : a.topic && a.topic !== 'mine' ? a.topic : 'world') as Topic, countries, place: countries.slice(0, 2).map(countryName).join(', '),
    headline, summary: summary || headline, keyline: '', points: [], why: '', words: [],
    picture: a.picture ? { url: a.picture, credit: a.outlet, link: a.url } : undefined,
    sources: [{ outlet: a.outlet, country: a.country, title: headline, url: a.url }], outlets: 1, nations: 1, publishedAt: new Date(a.published).toISOString(),
  };
}

export function sitesOf(articles: Article[], at: number): { index: SiteRow[]; files: Map<string, string> } {
  const by = new Map<string, Article[]>(), index: SiteRow[] = [], files = new Map<string, string>();
  for (const a of articles) by.set(a.outlet, [...(by.get(a.outlet) ?? []), a]);
  for (const [outlet, list] of by) {
    const stories = [...new Map(list.map((a) => [a.id, a])).values()].sort((a, b) => b.published - a.published).slice(0, MOST * 2).flatMap((a) => single(a) ?? []).slice(0, MOST);
    if (stories.length < 2 || outlet.length > 60) continue;
    // The address of the paper, and not of the service that sends out its feed.
    const hosts = new Map<string, number>();
    for (const a of list) { try { const h = new URL(a.url).hostname.replace(/^(www|m|amp|en|english)\./, ''); hosts.set(h, (hosts.get(h) ?? 0) + 1); } catch { /* not an address */ } }
    const host = [...hosts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '', langs = new Map<string, number>();
    for (const a of list) langs.set(a.lang, (langs.get(a.lang) ?? 0) + 1);
    const lang = [...langs].sort((a, b) => b[1] - a[1])[0][0].slice(0, 2), id = hash(`site ${outlet}`);
    index.push([outlet, list.find((a) => a.country)?.country ?? '', host, lang, id, list.length]);
    files.set(id, JSON.stringify({ at: new Date(at).toISOString(), outlet, stories }));
  }
  return { index: index.sort((a, b) => a[0].localeCompare(b[0])), files };
}
