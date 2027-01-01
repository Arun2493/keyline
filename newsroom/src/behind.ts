import { Doc, tokens } from '../../src/lib/cluster';
import { COUNTRIES, isWorldwide, placesIn } from '../../src/lib/geo';
import { oneSided } from '../../src/lib/explain';
import { isPaid } from '../../src/lib/paid';
import { CAPTION, sentences, shorten, tidyText, tidyTitle, wordCount } from '../../src/lib/text';
import type { Opinion, SourceRef, Story } from '../../src/types';
import { lookUp } from './background';
import { alike, meanings } from './meaning';
import type { State } from './state';

/**
 * What stands behind a view. Many magazines sell their articles, so a reader without a subscription only gets the first lines.
 * Every piece therefore brings its own context: what it is about, what free news sites report on the same subject, and where to
 * read on without paying. Nothing is taken from the paid article itself.
 */
const WEEK = 7 * 24 * 3.6e6;
/** Words that magazines use about everything. */
const EMPTY = new Set(tokens('new year years time life way ways people thing things man men woman women work working make making long short big small good bad better best worse worst first last old young day days week month future past today history story stories book books world age era end start beginning question questions answer answers problem problems lesson lessons reason reasons case idea ideas power money war peace politics political government leader leaders'));

/** Magazines have a spelling and a word of their own for some things. */
const SAME: [RegExp, string][] = [
  [/\bhizbullah\b/gi, 'Hezbollah'], [/\btaxing\b/gi, 'tax'], [/\bartificial intelligence\b/gi, 'AI'], [/\bnew[- ]year\b/gi, ' '], [/\b(the )?(UN|United Nations)\b/g, 'UN'], [/\btobacco|cigarettes?\b/gi, 'tobacco smoking'],
  [/\bsecretary[- ]general\b/gi, 'secretary-general leader'], [/\b(renewables?|solar|wind power)\b/gi, '$1 renewables'], [/\b(elections?|presidential race|candidates?)\b/gi, '$1 election'], [/\bmigrants?|refugees|asylum seekers\b/gi, 'migrants'],
];
const plain = (t: string) => SAME.reduce((x, [re, to]) => x.replace(re, to), t);
/** Every country has a budget, a parliament and schools of its own. A paper that writes about them and names no place means those at home. */
const AT_HOME = /\b(?:budget|tax(?:es|payers?)?|parliament|lawmakers?|mps?|senators?|minist(?:er|ers|ry)|government|governor|mayor|council(?:lors?)?|police|courts?|schools?|teachers?|hospitals?|farmers?|tenants?|homes?|housing|homeless|families|households|pensions?|elections?|electricity|roads?|traffic|labou?r law|the country)\b/i;
/** Where a text is about: what it names, or else the country of its paper. */
const homeOf = (t: string, paper: string | undefined) => { const at = placesIn(t); return (at.length || isWorldwide(paper) || !AT_HOME.test(t) ? at : [paper!]).map((iso) => `@${iso}`); };
interface Known { d: Doc; title: Set<string>; all: Set<string>; lands: string[] }
export interface Shelf { docs: Known[]; idf: (t: string) => number }
/** The words of a text. "French" and "France" are both the country, so they fit together. */
const wordsOf = (t: string) => new Set([...tokens(plain(t)), ...placesIn(t).map((iso) => `@${iso}`)]);
/** Everything we read, ready to be compared. Words that few articles share count most. */
/** A greeting or a list of everything explains no editorial. */
const NO_REPORT = /^(?:a )?(?:very )?(?:happy|merry|blessed) (?:new|christmas|holidays?)\b|^season['’]?s greetings|\b(?:warm|best) wishes from\b|\b(?:and|plus|&) (?:more|other) (?:top )?(?:headlines|stories|news)\b|\b(?:newsletter|horoscopes?|crossword|sudoku|quiz)\b/i;
export function shelve(docs: Doc[]): Shelf {
  const n = new Map<string, number>(), seen = new Set<string>(), list: Known[] = [];
  for (const d of docs) {
    if (seen.has(d.url) || NO_REPORT.test(d.title)) continue;
    seen.add(d.url);
    const title = wordsOf(d.title), all = new Set([...title, ...wordsOf(d.summary)]);
    for (const t of all) n.set(t, (n.get(t) ?? 0) + 1);
    list.push({ d, title, all, lands: homeOf(`${d.title}. ${d.summary}`, d.country) });
  }
  return { docs: list, idf: (t) => Math.log((list.length + 1) / ((n.get(t) ?? 0) + 1)) };
}

const NAME = /(?<![.!?:]\s|^)\b\p{Lu}[\p{L}\p{M}’'-]+/gu;
const LAND = new Set(Object.values(COUNTRIES).flatMap((c) => tokens(c.name)));
export interface Match { d: Doc; score: number }
/** What a view speaks of: the words that carry its subject, and the countries in it. */
function subject(o: { headline: string; summary: string; country?: string }, shelf: Shelf) {
  const head = wordsOf(o.headline), names = new Set(tokens([...`${o.headline}. ${o.summary}`.matchAll(NAME)].map((m) => m[0]).join(' ')));
  const all = [...new Set([...head, ...wordsOf(o.summary)])].filter((t) => !/^\d+$/.test(t) && !EMPTY.has(t));
  return { lands: homeOf(`${o.headline}. ${o.summary}`, o.country), theme: all.filter((t) => !t.startsWith('@') && !LAND.has(t) && !names.has(t) && shelf.idf(t) > 2.4) };
}
/**
 * The articles on the same subject, the closest first. What they mean counts most. Words in common and the same country make it surer,
 * and without the model they have to be enough on their own.
 */
export function near(o: { headline: string; summary: string; country?: string }, shelf: Shelf, mine?: Float32Array, theirs?: Map<string, Float32Array>): Match[] {
  const { lands, theme } = subject(o, shelf), out: Match[] = [];
  for (const k of shelf.docs) {
    const v = mine && theirs?.get(k.d.url), here = lands.some((t) => k.lands.includes(t)), shared = theme.filter((t) => k.all.has(t)), title = shared.some((t) => k.title.has(t));
    const words = shared.reduce((s, t) => s + Math.min(shelf.idf(t), 6), 0);
    if (mine) {
      if (!v) continue;
      // Another country is another story.
      const away = lands.length > 0 && !here && k.lands.length > 0;
      const score = alike(mine, v) + Math.min(0.13, words * 0.011) + (here ? 0.035 : 0) - (away ? (lands.length < 3 ? 0.17 : 0.1) : 0);
      // Without a word in common it has to be very close.
      if (score >= (shared.length ? 0.615 : 0.7)) out.push({ d: k.d, score });
    } else if (title && shared.length > 1 && words >= (here ? 7 : 11)) out.push({ d: k.d, score: Math.min(0.99, 0.5 + words * 0.015 + (here ? 0.05 : 0)) });
  }
  return out.sort((a, b) => b.score - a.score || b.d.published - a.d.published);
}

/** A call to the readers, or the guests of a programme: "Cubans: tell us what it means to you" and "we're joined by our commentator". */
const CALLS = /\b(?:tell us|share your|get in touch|we want to hear|joined by|joins us|stay with us|our (?:\w+ ){0,3}(?:commentator|correspondent|editor|reporter)s?)\b/i;
/** The first lines of a report, when they say more than its headline. */
function firstLines(d: Doc): string | undefined {
  const head = new Set(tokens(d.title)), list = sentences(tidyText(d.summary.replace(/^By:? \p{Lu}[\p{L}.’' -]{3,40}\.\s+/u, ''))).filter((x) => !CAPTION.test(x) && !CALLS.test(x) && !/\b(newsdesk|staff (writer|reporter))\b/i.test(x)), text = shorten(list.join(' '), 44);
  const more = tokens(text).filter((t) => !head.has(t)).length;
  return wordCount(text) >= 9 && more >= 5 && !oneSided(text) && !/https?:|\b(subscribe|sign up|newsletter|click here)\b/i.test(text) ? text : undefined;
}

/** Papers that never let anybody read for free. */
const WALL = /^(the )?(economist|financial times|wall street journal|new york times|washington post|times|telegraph|bloomberg|athletic)$/i;
/** These look back on a year or welcome a new one, so the year is their subject. */
const OF_YEAR = /\b(?:year in (?:review|pictures|photos)|biggest|(?:top|best|most|favou?rite)\b.{0,40}\bof 20\d\d|moments|(?:defined|shaped|captured)\b.{0,30}\b20\d\d|ring(?:s|ing)? in|ushers? in|new year)\b/i;
/** In January half of all headlines have the year in them. That makes them sound alike, and it says nothing about their subject. */
const text = (x: { headline?: string; title?: string; summary: string }) => { const t = `${x.headline ?? x.title}. ${x.summary.slice(0, 260)}`; return OF_YEAR.test(x.headline ?? x.title ?? '') ? t : t.replace(/\b(?:(?:in|for|of|since|by|the year) )?20[2-3]\d(?:['’]s)?\b/g, ' ').replace(/\s+/g, ' '); };

/** The free reports closest to each piece, more of them than a page can show. One of them may say what could follow. */
export const nearby = new Map<string, Doc[]>();
export async function addBehind(opinions: Opinion[], docs: Doc[], stories: Story[], state: State, at: number, log: (s: string) => void): Promise<void> {
  const shelf = shelve(docs.filter((d) => at - d.published < 3 * WEEK)), told = stories.map((s) => ({ id: s.id, title: s.headline, summary: s.summary, outlet: '', country: '', url: `story:${s.id}`, published: at, depth: 0 }) as Doc), own = shelve(told);
  const v = await meanings([...opinions.map(text), ...shelf.docs.map((k) => text(k.d)), ...told.map(text)], log), n = opinions.length;
  const theirs = v && new Map([...shelf.docs.map((k, i) => [k.d.url, v[n + i]] as const), ...told.map((d, i) => [d.url, v[n + shelf.docs.length + i]] as const)]);
  const landsOf = (o: Opinion) => placesIn(o.headline, o.summary);
  const about = await lookUp(opinions.map((o) => ({ id: o.id, headline: o.headline, summary: o.summary, place: landsOf(o).slice(0, 2).map((iso) => COUNTRIES[iso]?.name).filter(Boolean).join(', '), countries: landsOf(o), points: [], sources: [{ outlet: o.outlet, country: o.country, title: o.headline, url: o.url }] }) as unknown as Story), state, at, log);
  const n2 = { background: 0, news: 0, none: 0, same: 0 };
  opinions.forEach((o, i) => {
    const mine = near(o, shelf, v?.[i], theirs).filter((x) => x.d.outlet !== o.outlet && x.d.url !== o.url), head = new Set(tokens(o.headline));
    const twin = (d: Doc) => { const t = tokens(d.title); return head.size > 2 && t.length > 2 && t.filter((w) => head.has(w)).length >= Math.max(head.size, t.length) * 0.8; };
    // Some papers may print the article of a magazine. There it can often be read in full.
    const same = mine.find((x) => x.score > 0.85 && twin(x.d) && !WALL.test(x.d.outlet))?.d, free: Doc[] = [], titles: Set<string>[] = [];
    for (const { d } of mine) {
      const t = new Set(tokens(d.title));
      // The same report in ten papers is one report.
      if (isPaid(d.outlet) || twin(d) || free.some((x) => x.outlet === d.outlet) || titles.some((x) => [...t].filter((w) => x.has(w)).length >= Math.min(t.size, x.size) * 0.7)) continue;
      free.push(d); titles.push(t);
      if (free.length === 6) break;
    }
    nearby.set(o.id, mine.filter((x) => !isPaid(x.d.outlet)).slice(0, 16).map((x) => x.d));
    const wiki = about.get(o.id)?.[0];
    o.known = wiki ? { context: [{ text: wiki.text, by: 'Wikipedia', url: wiki.url }] } : undefined;
    const ref = (d: Doc, text?: string): SourceRef => ({ outlet: d.outlet, country: d.country, title: tidyTitle(d.title, d.outlet), url: d.url, ...(text ? { text } : {}) });
    o.same = same && ref(same);
    o.reads = free.length ? free.slice(0, 4).map((d) => ref(d, firstLines(d))) : undefined;
    const s = near(o, own, v?.[i], theirs)[0];
    o.story = s && s.score >= 0.66 ? s.d.id : undefined;
    if (wiki) n2.background++; if (free.length) n2.news++; if (same) n2.same++; if (!wiki && !free.length && !same) n2.none++;
  });
  log(`Behind ${opinions.length} views: background for ${n2.background}, free reports for ${n2.news}, the same article elsewhere for ${n2.same}, nothing for ${n2.none}`);
}
