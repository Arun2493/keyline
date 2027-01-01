import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Doc } from '../../src/lib/cluster';
import { decodeBody, parseFeed } from '../../src/lib/rss';
import { refrains } from './refrain';
import { COUNTRIES, isLarge, placesIn } from '../../src/lib/geo';
import { fromPaper, hash } from '../../src/lib/text';
import { calm, isWord, rightly, spelled } from './case';
import { languageOf, otherThan, splitWords } from './language';
import { paperName } from './names';
import { lookAt } from './look';
import { bodyOf, getPublic } from './net';
import { settings } from './settings';
import type { State } from './state';

export interface SourceRow { url: string; outlet: string; country: string; topic: string; lang?: string; kind?: 'opinion' | 'magazine' | 'fact' | 'score' | 'market' | /** A site that reports nothing but good news. */ 'good'; /** The sport, or the market, that a feed for results is about. */ part?: string; /** It writes about its own country, also when it does not name it. */ home?: boolean; /** It publishes only a few times a week, so its pieces stay for three weeks. */ slow?: boolean; /** The news site of a town. */ town?: boolean; /** The site has no feed. Then `url` is its page of new articles, and this is how the address of an article looks. */ links?: string }
/** An article as the newsroom sees it. `lang` is a language code, "en" for English. */
export interface Article extends Doc { lang: string; kind?: SourceRow['kind']; part?: string; /** Every feed that has it. */ feeds?: string[] }
export interface FeedReport { url: string; outlet: string; country: string; ok: boolean; note: string; items: number }

/** How we introduce ourselves to every site. The page it names says who we are and how to reach us. */
const AGENT = `${settings.app}Newsroom/1.0 (+${settings.site}/support.html)`;
const ACCEPT = 'application/rss+xml, application/atom+xml, application/xml;q=0.9, text/xml;q=0.9, */*;q=0.5';
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Downloads a feed. Asks "anything new?" first, so sites send the whole thing only when it changed. */
async function download(url: string): Promise<string> {
  const base = join(settings.cache, 'feeds', createHash('sha1').update(url).digest('hex'));
  let kept: { etag?: string; modified?: string } = {};
  try { kept = JSON.parse(readFileSync(`${base}.json`, 'utf8')); } catch { /* Not read before. */ }
  const headers: Record<string, string> = { 'User-Agent': AGENT, Accept: ACCEPT };
  if (existsSync(`${base}.xml`)) {
    if (kept.etag) headers['If-None-Match'] = kept.etag;
    if (kept.modified) headers['If-Modified-Since'] = kept.modified;
  }
  let last: unknown;
  for (let go = 0; go < 2; go++) {
    if (go) await wait(1500);
    try {
      const res = await getPublic(url, { headers, signal: AbortSignal.timeout(15000) });
      if (res.status === 304) return readFileSync(`${base}.xml`, 'utf8');
      if (!res.ok) {
        last = new Error(`HTTP ${res.status}`);
        if (res.status >= 500) continue;
        throw last;
      }
      const body = await bodyOf(res, 6e6);
      const text = decodeBody(body.buffer.slice(body.byteOffset, body.byteOffset + body.byteLength) as ArrayBuffer, res.headers.get('content-type') ?? '');
      writeFileSync(`${base}.xml`, text);
      writeFileSync(`${base}.json`, JSON.stringify({ etag: res.headers.get('etag') ?? undefined, modified: res.headers.get('last-modified') ?? undefined }));
      return text;
    } catch (e) {
      last = e;
      if (/^HTTP 4/.test((e as Error).message)) break;
    }
  }
  throw last;
}

/** "bbc.co.uk" from "https://feeds.bbc.co.uk/news.xml". */
const siteOf = (url: string) => new URL(url).hostname.split('.').slice(/\.(com?|org|gov|net|ac|edu|gob|or|ne)\.[a-z]{2}$/i.test(new URL(url).hostname) ? -3 : -2).join('.');
const letters = (s: string) => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
const NOISE = /\b(rss|feeds?|xml|atom|latest|headlines|home ?page|home|top stories|breaking news|all news|news feed)\b/gi;
/** "Malaysia | Free Malaysia Today" names a page of the paper first. */
const LANDS = new Set(Object.values(COUNTRIES).map((c) => c.name.toLowerCase()));
/** A readable name from the feed's own title, such as "Free Press Journal" from "Home | Free Press Journal". */
export function outletName(title: string, url: string): string {
  const host = new URL(url).hostname.replace(/^(www|feeds?|rss|en|english)\./, '');
  const stem = letters(host.split('.').slice(0, -1).join('').replace(/(com|co|org|gov|net)$/, '') || host);
  const parts = title.split(/\s[-–—|»›:•·]\s|\s*[|»›]\s*|:\s/).map((p) => p.replace(NOISE, ' ').replace(/\s+/g, ' ').replace(/^[\s,.-]+|[\s,.-]+$/g, '')).filter((p) => p.length > 2 && p.length < 42 && !/[{}<>]|undefined/.test(p));
  const match = (p: string) => { const l = letters(p); return l.length > 2 && (stem.includes(l) || l.includes(stem) || initials(p) === stem) ? 1 : 0; };
  const best = parts.filter((p) => !LANDS.has(p.toLowerCase())).sort((a, b) => match(b) - match(a) || a.length - b.length)[0];
  if (best && (match(best) || parts.length === 1)) return best.replace(/^www\./i, '');
  return host;
}
const initials = (s: string) => letters(s.split(/\s+/).map((w) => w[0] ?? '').join(''));

export interface Reading { news: Article[]; opinion: Article[]; facts: Article[]; reports: FeedReport[]; /** English news of the last three weeks that is too old for the edition. It stands in for a country without any news. */ older: Article[]; /** Reports of matches and of the markets, for the results. Most of them do not stand among the news. */ results: Article[]; markets: Article[]; /** From sites that report nothing but good news. */ good: Article[] }
const THREE_WEEKS = 21 * 24;
/** What the BBC plays in Britain alone: its programmes, and the videos of its sports pages. Everybody else only sees an error there. */
/** The services that send out what companies write about themselves. */
const PAID = /\/?\bPR ?Newswire\b|\bMedia ?OutReach\b|\bGLOBE ?NEWSWIRE\b|\bBusiness ?Wire\)? ?[–—-]|\bEIN ?Presswire\b|\bACCESS ?WIRE\b|\bACN Newswire\b|\bNewsfile Corp\b|^\(?(?:SPONSORED|ADVERTORIAL|PAID CONTENT|PARTNER CONTENT)\b/i;
export const HOME_ONLY = /\bbbc\.(?:co\.uk|com)\/(?:iplayer|sounds|sport\/(?:[^?#]*\/)?(?:videos?|av))\//i;

/** Reads every feed: many at once, but never more than two at a time from the same site. */
/** The form of a newsletter with its blanks still empty: "{beacon} Business & Economy ...". */
const LEFTOVER = /\{\s?(?:beacon|[a-z]+_[a-z_]+)\s?\}|\{\{/i;
const ENDED = /[.?!…)\]:][”"’')\]»]*$/;
/** Some sites cut their texts after 150 letters and do not say so. Their other texts tell: most of them end with a full stop, or the long ones are all equally long. */
export function unfinished(texts: string[]): (t: string) => string {
  const all = texts.map((t) => t.trim()).filter((t) => t.length > 40), open = all.filter((t) => !ENDED.test(t)), most = Math.max(0, ...open.map((t) => t.length)), near = open.filter((t) => t.length > most - 14).length;
  const good = all.length - open.length >= all.length * 0.6, even = near > 3 && near >= all.length * 0.4;
  return (raw) => { const t = raw.trim(); return all.length > 5 && t.length > 69 && !ENDED.test(t) && (good || (even && t.length > most - 14)) ? `${t}…` : raw; };
}
/** "... conditions of workers — MOI Eritrea": what stands behind every headline of a feed is the name of the site. */
export function sameEnd(titles: string[]): (t: string) => string {
  const last = (t: string) => /\s[|–—-]\s([^|–—]{2,40})$/.exec(t.trim())?.[1], n = new Map<string, number>();
  for (const t of titles) { const x = last(t); if (x) n.set(x, (n.get(x) ?? 0) + 1); }
  const [end, count] = [...n].sort((a, b) => b[1] - a[1])[0] ?? ['', 0];
  return (t) => (count > 3 && count >= titles.length * 0.5 && last(t) === end ? t.trim().slice(0, -end.length).replace(/\s[|–—-]\s$/, '').trim() : t);
}
/** AllAfrica and DW put the country in front of every headline. Where the headline names it again, once is enough. With other papers it can be who says it: "Iran: US must leave". */
export function onceOnly(t: string, outlet: string): string {
  const m = /^(\p{Lu}[\p{L}.' ’-]{1,30}): (\S.+)$/u.exec(t);
  if (!m || !/^(?:allafrica|dw|deutsche welle)\b/i.test(outlet)) return t;
  const land = placesIn(m[1]);
  return land.length === 1 && (placesIn(m[2]).includes(land[0]) || (land[0] === 'US' && /\b(?:Trump|White House|Pentagon|Congress|Senate|Supreme Court)\b/.test(m[2]))) ? m[2].replace(/^\p{Ll}/u, (c) => c.toUpperCase()) : t;
}
/** "By Love Nana Ama Aidoo Oil prices rose by 5%": a name of four words, of which one stayed behind in front of the text. */
export const noSurname = (t: string, raw: string) => { const at = raw.lastIndexOf(t.slice(0, 50)), last = at > 0 && /\b[Bb]y\b/.test(raw.slice(0, at)) ? /(?<!\p{L})((?:Deputy|Vice|Former|Acting|Prime|Foreign|Defen[cs]e|Interior|Finance|Health|Police|Army|Chief|Senior|Assistant|President|Minister|Governor|Senator|Justice|Judge|Opposition|Education|Energy|Trade|Labou?r|Former|State|National|Central|Supreme|High|World|United|South|North|East|West|New|Saudi|Sri)) $/u.exec(raw.slice(0, at))?.[1] : undefined; if (last) return `${last} ${t}`; const m = /^(\p{Lu}[\p{L}'’-]+) (?=\p{Lu}[\p{L}'’-]*\s+[\p{Ll}\d])/u.exec(t); return m && !isWord(m[1]) && !placesIn(m[1]).length && new RegExp(`\\b[Bb]y:? (?:\\p{Lu}[\\p{L}.'’-]* ){1,4}${m[1]} `, 'u').test(raw) ? t.slice(m[0].length) : t; };
/** "MANICALAND Province has recorded 14 cases": the headline shows how the word is written. */
export const sameCase = (text: string, title: string) => text.replace(/^\p{Lu}{4,}(?=\s\p{L})/u, (w) => { const x = w[0] + w.slice(1).toLowerCase(); return new RegExp(`(?<!\\p{L})${x}(?!\\p{L})`, 'u').test(title) ? x : w; });

export async function readAll(sources: SourceRow[], state: State, at: number, log: (s: string) => void): Promise<Reading> {
  mkdirSync(join(settings.cache, 'feeds'), { recursive: true });
  const firstRun = !Object.keys(state.firstSeen).length;
  const hour = Math.floor(at / 3.6e6);
  // A feed that has failed for two days gets one try a day until it comes back.
  const queue = sources.filter((s, i) => (state.fails[s.url] ?? 0) < 48 || (hour + i) % 24 === 0);
  const resting = sources.length - queue.length;
  const busy = new Map<string, number>();
  const reports: FeedReport[] = [];
  const all = new Map<string, Article>(), older = new Map<string, Article>();
  const stopAt = Date.now() + 8 * 60000;
  // A site without a name in our list says itself what it is called. It may not take the name of another one.
  const owner = new Map(sources.filter((s) => s.outlet).map((s) => [letters(s.outlet), siteOf(s.url)]));
  // One site, one name. Where many papers live on one site, it says nothing.
  const names = new Map<string, Set<string>>();
  for (const s of sources) if (s.outlet && !s.kind) names.set(siteOf(s.url), (names.get(siteOf(s.url)) ?? new Set()).add(s.outlet));
  const nameAt = (url: string) => { const n = names.get(siteOf(url)); return n?.size === 1 && !/(?:feedburner|wordpress|blogspot|substack|google|medium|rss|github)\./i.test(siteOf(url)) ? [...n][0] : ''; };

  const one = async (s: SourceRow) => {
    try {
      const feed = s.links ? await lookAt(s, state, at) : parseFeed(await download(s.url));
      if (!feed.items.length) throw new Error('no articles in it');
      const says = s.outlet || outletName(feed.title, s.url), known = s.outlet ? '' : nameAt(s.url), own = known && letters(known).length > 3 && (letters(says).includes(letters(known)) || letters(known).includes(letters(says)) || !/\s/.test(says)) ? known : says, taken = !s.outlet && owner.get(letters(own));
      const outlet = paperName(taken && taken !== siteOf(s.url) ? siteOf(s.url) : own, feed.items[0].link || s.url);
      const plain = s.kind === 'score' || s.kind === 'market', items = feed.items.slice(0, plain ? 60 : 30);
      const sample = items.slice(0, 12).map((i) => `${i.title}. ${i.summary.slice(0, 160)}`).join(' ');
      const lang = languageOf(sample, s.lang);
      // In a small country few papers write in English, and not every day.
      const maxAge = s.kind === 'score' ? 200 : plain ? 50 : s.kind === 'fact' || s.kind === 'magazine' || s.slow ? THREE_WEEKS : s.kind === 'good' ? 12 * 24 : s.kind ? 7 * 24 : s.town ? 96 : !s.country || isLarge(s.country) ? 40 : 110;
      let kept = 0;
      const feedLang = lang, clean = plain ? (t: string) => t : refrains(feed.items.map((i) => i.summary)), end = plain ? (t: string) => t : unfinished(feed.items.map((i) => i.summary)), head = plain ? (t: string) => t : sameEnd(feed.items.map((i) => i.title));
      items.forEach((it, i) => {
        const lang = (feedLang === 'en' && otherThan(`${it.title}. ${it.summary.slice(0, 400)}`)) || feedLang;
        // Of a match it still tells the result, and the link then goes to somebody else.
        if (s.kind !== 'score' && HOME_ONLY.test(it.link)) return;
        // A company wrote it and paid for it. That is no news.
        if (PAID.test(`${it.title} ${it.summary.slice(0, 300)}`) || LEFTOVER.test(`${it.title} ${it.summary.slice(0, 400)}`)) return;
        const id = hash(it.link);
        let published = it.published;
        if (!published) {
          // No date: count from when we first saw it. On the very first run everything is new to us, so treat it as a day old.
          state.firstSeen[id] ??= firstRun ? at - 30 * 3.6e6 : at;
          published = state.firstSeen[id];
        }
        published = Math.min(published, at);
        const age = (at - published) / 3.6e6, late = age > maxAge;
        if (late && (s.kind || lang !== 'en' || age > THREE_WEEKS)) return;
        if (!late) kept++;
        const old = all.get(id);
        if (old || (late && older.has(id))) {
          if (!old) return;
          old.feeds?.push(s.url);
          old.part ??= s.part;
          // A report that also stands in the news of its paper belongs to the news, as long as it is new.
          if (!late && (old.kind === 'score' || old.kind === 'market') && !s.kind) { old.kind = undefined; old.depth = i / items.length; old.topic = s.topic; }
          if (plain) return;
          if (s.topic !== 'world' && old.topic === 'world') old.topic = s.topic; return; }
        const whole = end(it.summary), title = lang === 'en' ? rightly(onceOnly(head(it.title), outlet)) : onceOnly(head(it.title), outlet), text = lang === 'en' ? rightly(sameCase(noSurname(fromPaper(clean(whole), title, outlet), clean(whole)), title)) : clean(whole);
        const a: Article = {
          id, title: lang === 'en' && !plain ? calm(spelled(title), text) : title, summary: text, outlet, country: s.country, url: it.link, published,
          depth: i / items.length, topic: s.topic, picture: it.picture, author: it.author, lang, kind: s.kind, part: s.part, magazine: s.kind === 'magazine' || undefined, home: s.home, ...(s.town ? { feeds: [s.url] } : {}),
        };
        if (lang !== 'en') a.key = [splitWords(it.title, lang), splitWords(it.summary.slice(0, 400), lang)];
        (late ? older : all).set(id, a);
      });
      state.fails[s.url] = 0;
      reports.push({ url: s.url, outlet, country: s.country, ok: true, note: kept ? '' : 'nothing new', items: kept });
    } catch (e) {
      state.fails[s.url] = (state.fails[s.url] ?? 0) + 1;
      const why = (e as Error).name === 'TimeoutError' ? 'too slow' : ((e as Error).cause as Error)?.message ?? (e as Error).message;
      reports.push({ url: s.url, outlet: s.outlet || new URL(s.url).hostname, country: s.country, ok: false, note: String(why).slice(0, 80), items: 0 });
    }
  };
  const worker = async () => {
    while (queue.length && Date.now() < stopAt) {
      const i = queue.findIndex((s) => (busy.get(new URL(s.url).hostname) ?? 0) < 2);
      if (i < 0) { await wait(60); continue; }
      const [s] = queue.splice(i, 1);
      const host = new URL(s.url).hostname;
      busy.set(host, (busy.get(host) ?? 0) + 1);
      await one(s);
      busy.set(host, busy.get(host)! - 1);
    }
  };
  await Promise.all(Array.from({ length: 48 }, worker));
  const good = reports.filter((r) => r.ok);
  log(`Read ${good.length} of ${reports.length} feeds${resting ? `, ${resting} resting` : ''}, ${all.size} recent articles`);
  const list = [...all.values()];
  return { older: [...older.values()].filter((a) => !all.has(a.id)), news: list.filter((a) => !a.kind), opinion: list.filter((a) => a.kind === 'opinion' || a.kind === 'magazine'), facts: list.filter((a) => a.kind === 'fact'), results: list.filter((a) => a.kind === 'score' || (a.topic === 'sport' && !a.kind)), markets: list.filter((a) => a.kind === 'market' || (a.topic === 'business' && !a.kind)), good: list.filter((a) => a.kind === 'good' && a.lang === 'en'), reports };
}
