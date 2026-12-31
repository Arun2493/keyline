import { isParty } from '../../src/lib/cluster';
import { NO_NEWS } from '../../src/lib/compose';
import near from '../../src/data/near.json';
import { hash, tidyTitle } from '../../src/lib/text';
import { Article, readAll, SourceRow } from './read';
import { settings } from './settings';
import type { State } from './state';

/**
 * The news sites of single towns, for "Near you". Most sites let no browser read them from another page, so the web app only ever
 * showed the one or two that do. Now the newsroom reads them all, and each one gets a small file next to the edition.
 */
export const localRows = (near.local as unknown as [string, string, string, number, number, string][]).map(([outlet, country, , , , url]): SourceRow => ({ outlet, country, url, topic: 'world', town: true }));
/** What stands among the news of a town and is none. */
const NO_TOWN = /\b(best ?reviews|sponsored|advertisement|horoscopes?|powerball|mega millions|lottery numbers|crossword|obituar(y|ies)|gift guide|coupons?|promo codes?)\b/i;
const MOST = 14;

export interface TownNews { gone: string[]; files: Map<string, string>; /** What the town sites wrote, for readers who add one of them to their own sites. */ news?: Article[] }
export async function readTowns(state: State, at: number, log: (s: string) => void, reader = readAll): Promise<TownNews> {
  const files = new Map<string, string>();
  if (!settings.local) return { gone: [], files };
  const { news, reports } = await reader(localRows, { fails: {}, firstSeen: (state.townSeen ??= {}) } as unknown as State, at, () => {});
  for (const row of localRows) {
    const list = news.filter((a) => a.lang === 'en' && a.feeds?.includes(row.url) && !NO_TOWN.test(`${a.title} ${a.url}`) && !NO_NEWS.test(a.title) && !isParty(a.title)).sort((a, b) => b.published - a.published).slice(0, MOST);
    if (list.length) files.set(hash(row.url), JSON.stringify({ at: new Date(at).toISOString(), outlet: row.outlet, list: list.map((a) => [tidyTitle(a.title, row.outlet), a.url, new Date(a.published).toISOString()]) }));
  }
  // Only what we still see is worth remembering.
  for (const [id, when] of Object.entries(state.townSeen ?? {})) if (at - when > 30 * 24 * 3.6e6) delete state.townSeen![id];
  // Phones leave out what is gone or silent and take the next one. A site that only refuses us may still work on a phone.
  const gone = reports.filter((r) => (r.ok ? !r.items : /HTTP 4(04|10)|ENOTFOUND|no articles|Not a news feed/.test(r.note)));
  // When most of them fail, the trouble is ours.
  if (gone.length > localRows.length / 2) log('Most local news sites did not answer, so the last list stays');
  else state.local = { gone: gone.map((r) => r.url), at };
  log(`Local news sites: ${files.size} of ${localRows.length} have news. Not today: ${reports.filter((r) => !r.ok || !r.items).map((r) => `${r.outlet} (${r.note || 'nothing new'})`).join(', ').slice(0, 6000)}`);
  return { gone: state.local?.gone ?? [], files, news };
}
