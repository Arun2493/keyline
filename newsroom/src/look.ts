import { webLink } from '../../src/lib/address';
import { bodyOf, getPublic } from './net';
import type { SourceRow } from './read';
import { settings } from './settings';
import type { State } from './state';

/**
 * Sites without a feed. Their page of new articles leads to each article, and every article carries a title, a line and a date for
 * those who link to it, the same that a messenger shows under a link. Nothing else of the page is used.
 */
export interface Seen { title: string; summary: string; published: number; picture?: string; at: number }
interface Item { title: string; link: string; summary: string; published: number; picture?: string; author?: string }

const NAMED: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', ndash: '–', mdash: '—', hellip: '…' };
const plain = (t: string) => t.replace(/<[^>]{0,400}>/g, ' ').replace(/&(?:#(\d{1,6})|#x([\da-f]{1,5})|(\w{2,8}));/gi, (all, d, h, n) => (d || h ? String.fromCodePoint(Math.min(0x10ffff, parseInt(d ?? h, d ? 10 : 16))) : NAMED[String(n).toLowerCase()] ?? all)).replace(/\s+/g, ' ').trim();
/** What the head of a page says about itself: <meta property="og:title" content="...">, in any order. */
function metaOf(html: string): (...names: string[]) => string | undefined {
  const said = new Map<string, string>(), low = html.toLowerCase();
  for (let i = low.indexOf('<meta'), n = 0; i >= 0 && n < 400; i = low.indexOf('<meta', i + 5), n++) {
    const end = html.indexOf('>', i);
    if (end < 0) break;
    // Far too long for a tag: go on close before its end.
    if (end - i > 4000) { i = end - 4000; continue; }
    const tag = html.slice(i, end), key = /\b(?:property|name|itemprop)\s*=\s*["']([^"']{1,80})["']/i.exec(tag)?.[1]?.toLowerCase();
    const text = /\bcontent\s*=\s*"([^"]*)"/i.exec(tag)?.[1] ?? /\bcontent\s*=\s*'([^']*)'/i.exec(tag)?.[1];
    if (key && text?.trim() && !said.has(key)) said.set(key, plain(text));
  }
  return (...names) => names.map((n) => said.get(n)).find(Boolean);
}
const day = (t: string | undefined) => { const n = t ? Date.parse(t) : NaN; return Number.isFinite(n) ? n : 0; };
/** The day in an address such as /2026/12/29/ or /2026/12/. */
const dated = (url: string) => { const m = /\/(20\d\d)\/(0[1-9]|1[0-2])(?:\/([0-2]\d|3[01]))?\//.exec(url); return m?.[3] ? Date.parse(`${m[1]}-${m[2]}-${m[3]}T09:00:00Z`) : 0; };

/** What an article says about itself. */
export function headOf(html: string, url: string): Omit<Seen, 'at'> | undefined {
  const head = html.slice(0, 400000), meta = metaOf(head), title = (meta('og:title', 'twitter:title') ?? plain(/<title[^>]{0,200}>([^<]{3,300})/i.exec(head)?.[1] ?? '')).replace(/\s+[|–—-]\s+[^|–—-]{2,50}$/, '');
  const summary = meta('og:description', 'description', 'twitter:description') ?? '';
  const published = day(meta('article:published_time', 'date', 'datepublished', 'dc.date', 'publish-date')) || day(/"datePublished"\s*:\s*"([^"]{8,40})"/.exec(html)?.[1]) || day(/<time\b[^>]{0,200}\bdatetime\s*=\s*["']([^"']{8,40})["']/i.exec(html)?.[1]) || dated(url);
  return title.length > 5 && published ? { title, summary, published, picture: webLink(meta('og:image')) } : undefined;
}

const AGENT = { 'User-Agent': `${settings.app}/1.0 (+${settings.site})`, Accept: 'text/html, text/markdown;q=0.9, */*;q=0.5', 'Accept-Language': 'en' };
/** A web page, up to 3 MB of it. */
async function read(url: string): Promise<string> {
  const res = await getPublic(url, { headers: AGENT, signal: AbortSignal.timeout(15000) });
  if (!res.ok) { await res.body?.cancel().catch(() => {}); throw new Error(`HTTP ${res.status}`); }
  return (await bodyOf(res, 3e6)).toString('utf8');
}

const MOST = 9;
export async function lookAt(s: SourceRow, state: State, at: number, download = read): Promise<{ title: string; items: Item[] }> {
  const page = await download(s.url), fits = new RegExp(s.links!, 'i'), known = (state.looked ??= {}), items: Item[] = [];
  const found = new Map<string, { title?: string; summary?: string }>(), add = (raw: string, more: { title?: string; summary?: string } = {}) => {
    let url: string;
    try { url = new URL(raw.replace(/&amp;/g, '&'), s.url).href.replace(/[?#].*$/, ''); } catch { return; }
    if (webLink(url) && fits.test(url) && !found.has(url)) found.set(url, more);
  };
  // A list in plain text brings the title and often a line about each article.
  for (const m of page.matchAll(/^\s*[-*] \[([^\]\n]{5,300})\]\((https?:[^)\s]+)\)((?:\n(?!\s*[-*] \[|#)[^\n]*){0,6})/gm)) add(m[2], { title: plain(m[1]), summary: plain(/Summary:\s*([^\n]+)/i.exec(m[3])?.[1] ?? '') });
  for (const m of page.matchAll(/\bhref\s*=\s*["']([^"'\s]{8,400})["']/gi)) add(m[1]);
  if (!found.size) throw new Error('no articles on the page');
  let asked = 0, failed: unknown;
  for (const [url, { title, summary }] of [...found].slice(0, 16)) {
    if (!known[url] && title && (summary?.split(' ').length ?? 0) > 7 && dated(url)) known[url] = { title, summary: summary!, published: dated(url), at };
    if (!known[url] && asked < MOST) {
      asked++;
      try { const x = headOf(await download(url), url); if (x) known[url] = { ...x, at }; } catch (e) { failed = e; }
    }
    const x = known[url];
    if (x) items.push({ title: x.title, link: url, summary: x.summary, published: x.published, picture: x.picture });
  }
  if (!items.length) throw failed ?? new Error('no article says what it is about');
  return { title: s.outlet, items: items.sort((a, b) => b.published - a.published) };
}
