import { webLink } from '../../src/lib/address';
import { wordCount } from '../../src/lib/text';
import { bodyOf, getPublic } from './net';
import { settings } from './settings';

/**
 * The article behind a headline, where everybody can read it for free. A site can say no to that in several ways, and we listen to all
 * of them: its robots.txt, a note in the page or in the answer, and an article that is for sale. We quote single sentences, each with
 * the name of the paper and the way to the whole article.
 */
const NAME = `${settings.app}Newsroom`, AGENT = `${NAME}/1.0 (+${settings.site}/support.html)`;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

// ---- What a site allows ----

interface Rule { allow: boolean; path: string }
/** The rules of a robots.txt that count for us: those for our name, or else those for everybody. */
export function rulesFor(text: string, name: string): Rule[] {
  const groups: { names: string[]; rules: Rule[] }[] = [];
  let open = false;
  for (const line of text.slice(0, 500000).split(/\r?\n/).slice(0, 20000)) {
    const at = line.indexOf(':'), key = line.slice(0, Math.max(0, at)).trim().toLowerCase(), value = line.slice(at + 1).split('#')[0].trim();
    if (at < 0) continue;
    if (key === 'user-agent') {
      if (!open) groups.push({ names: [], rules: [] });
      groups[groups.length - 1].names.push(value.toLowerCase());
      open = true;
    } else if (key === 'allow' || key === 'disallow') {
      open = false;
      if (groups.length && (value || key === 'allow')) groups[groups.length - 1].rules.push({ allow: key === 'allow', path: value });
    } else open = false;
  }
  const me = name.toLowerCase(), mine = groups.filter((g) => g.names.some((n) => n !== '*' && n && me.startsWith(n)));
  return (mine.length ? mine : groups.filter((g) => g.names.includes('*'))).flatMap((g) => g.rules);
}
/** "/news/*.pdf$" against an address, without a regular expression, so nobody can make it slow. */
function covers(rule: string, path: string): boolean {
  const end = rule.endsWith('$'), parts = (end ? rule.slice(0, -1) : rule).split('*');
  if (!path.startsWith(parts[0])) return false;
  let i = parts[0].length;
  for (const p of parts.slice(1)) { const at = path.indexOf(p, i); if (at < 0) return false; i = at + p.length; }
  return !end || (parts.length > 1 ? path.endsWith(parts[parts.length - 1]) : i === path.length);
}
/** The longest rule wins, and a yes wins against a no of the same length. */
export function mayRead(rules: Rule[], url: string): boolean {
  const { pathname, search } = new URL(url), path = pathname + search;
  const best = rules.filter((r) => r.path && covers(r.path, path)).sort((a, b) => b.path.length - a.path.length || Number(b.allow) - Number(a.allow))[0];
  return !best || best.allow;
}

// ---- The text of a page ----

const NAMED: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', ndash: '–', mdash: '—', hellip: '…', eacute: 'é', egrave: 'è', uuml: 'ü', ouml: 'ö', auml: 'ä', ccedil: 'ç', ntilde: 'ñ', pound: '£', euro: '€' };
const plain = (t: string) => t.replace(/<[^<>]{0,2000}>/g, (tag) => (/^<\/?(?:br|p|div|li)\b/i.test(tag) ? ' ' : '')).replace(/&(?:#(\d{1,6})|#x([\da-f]{1,5})|(\w{2,8}));/gi, (all, d, h, n) => (d || h ? String.fromCodePoint(Math.min(0x10ffff, parseInt(d ?? h, d ? 10 : 16)) || 32) : NAMED[String(n).toLowerCase()] ?? all)).replace(/\s+/g, ' ').trim();
/** Cuts out everything between a tag and its end, such as scripts, menus and pictures. */
function cutOut(html: string, tag: string): string {
  const low = html.toLowerCase(), first = `<${tag}`, last = `</${tag}`, out: string[] = [];
  let i = 0;
  for (;;) {
    let at = low.indexOf(first, i);
    // "<header" is no "<head".
    while (at >= 0 && /[\w-]/.test(low[at + first.length] ?? '')) at = low.indexOf(first, at + first.length);
    if (at < 0) break;
    out.push(html.slice(i, at));
    const end = low.indexOf(last, at);
    if (end < 0) return out.join(' ');
    i = low.indexOf('>', end);
    if (i < 0) return out.join(' ');
    i++;
  }
  out.push(html.slice(i));
  return out.join(' ');
}
/** Does the page say no? It can forbid pieces of its text in search results, or keep its text out of data mining, or be for sale. */
export function saysNo(html: string, head?: Headers): boolean {
  if (/\b1\b/.test(head?.get('tdm-reservation') ?? '') || /nosnippet|noai\b|max-snippet:\s*0/i.test(head?.get('x-robots-tag') ?? '')) return true;
  if (/"isAccessibleForFree"\s*:\s*"?false/i.test(html)) return true;
  for (let i = html.search(/<meta\b/i), n = 0; i >= 0 && n < 300; n++) {
    const end = html.indexOf('>', i), tag = html.slice(i, Math.min(end < 0 ? i + 2000 : end, i + 2000));
    if (/\bname\s*=\s*["']?(robots|googlebot-news|tdm-reservation)\b/i.test(tag) && /nosnippet|noai\b|max-snippet:\s*0|content\s*=\s*["']?1\b/i.test(tag)) return true;
    const next = html.slice(i + 5).search(/<meta\b/i);
    if (next < 0) break;
    i += 5 + next;
  }
  return false;
}
/** The name of the writer often stands in front of the first line: "By Ama Aidoo<br>Oil prices rose". A line that ends in the middle of a sentence goes on in the next one. */
const linesOf = (html: string) => html.slice(0, 20000).split(/<br\b[^>]{0,80}>/i).map(plain).filter(Boolean).reduce<string[]>((all, x) => { const last = all[all.length - 1]; if (last !== undefined && !/[.!?:…]["”’)]?$/.test(last) && /^[\p{Ll}\d(–—-]/u.test(x)) all[all.length - 1] = `${last} ${x}`; else all.push(x); return all; }, []);
/** The paragraphs of the article on a page. */
export function paragraphs(html: string): string[] {
  let t = html;
  for (const tag of ['script', 'style', 'noscript', 'template', 'svg', 'figure', 'aside', 'nav', 'footer', 'form', 'header', 'button', 'iframe']) t = cutOut(t, tag);
  const low = t.toLowerCase(), from = [low.indexOf('<article'), low.indexOf('<main')].filter((x) => x >= 0).sort((a, b) => a - b)[0] ?? 0;
  const until = low.lastIndexOf('</article'), body = t.slice(from, until > from ? until : undefined), small = body.toLowerCase(), out: string[] = [];
  for (let i = small.indexOf('<p'), n = 0; i >= 0 && n < 600; i = small.indexOf('<p', i + 2), n++) {
    if (!/[\s>]/.test(small[i + 2] ?? '')) continue;
    const start = small.indexOf('>', i), end = small.indexOf('</p', start);
    if (start < 0 || end < 0) break;
    if (/data-nosnippet/.test(small.slice(i, start)) || end - start > 20000) { i = end; continue; }
    for (const text of linesOf(body.slice(start + 1, end))) if (wordCount(text) >= 6) out.push(text);
    i = end;
  }
  return out;
}

/** The photo that a page offers to everybody who links to it. */
export function sharePicture(html: string): string | undefined {
  for (let i = html.search(/<meta\b/i), n = 0; i >= 0 && n < 300; n++) {
    const end = html.indexOf('>', i), tag = html.slice(i, Math.min(end < 0 ? i + 2000 : end, i + 2000));
    if (/\b(?:property|name)\s*=\s*["']?og:image(?::(?:secure_)?url)?["'\s>/]/i.test(`${tag} `)) { const m = /\bcontent\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(tag), to = webLink(plain(m?.[1] ?? m?.[2] ?? '').replace(/^\/\//, 'https://').replace(/^http:/, 'https:')); if (to) return to; }
    const next = html.slice(i + 5).search(/<meta\b/i);
    if (next < 0) break;
    i += 5 + next;
  }
  return undefined;
}

// ---- Reading many of them, politely ----
/** The paragraphs of a page, and the photo that it offers for links to it. */
export type Text = string[] & { picture?: string };

async function readPage(url: string): Promise<Text | undefined> {
  const res = await getPublic(url, { headers: { 'User-Agent': AGENT, Accept: 'text/html', 'Accept-Language': 'en' }, signal: AbortSignal.timeout(12000) });
  if (!res.ok || !/html/i.test(res.headers.get('content-type') ?? 'text/html')) { await res.body?.cancel().catch(() => {}); if (res.status >= 500 || res.status === 429) throw new Error(`HTTP ${res.status}`); return undefined; }
  const html = (await bodyOf(res, 4e6)).toString('utf8');
  return saysNo(html, res.headers) ? undefined : Object.assign(paragraphs(html), { picture: sharePicture(html) });
}
async function askRules(host: string): Promise<Rule[] | null> {
  try {
    const res = await getPublic(`https://${host}/robots.txt`, { headers: { 'User-Agent': AGENT }, signal: AbortSignal.timeout(9000) });
    if (res.status >= 400 && res.status < 500) { await res.body?.cancel().catch(() => {}); return res.status === 429 || res.status === 403 || res.status === 401 ? null : []; }
    return res.ok ? rulesFor((await bodyOf(res, 1e6)).toString('utf8'), NAME) : null;
  } catch { return null; }
}
export interface Pages { read: Map<string, string[]>; no: Set<string>; late: Set<string>; pictures?: Map<string, string> }
const rules = new Map<string, Promise<Rule[] | null>>();
/**
 * Reads the articles behind these addresses, never more than two at a time from one site. `no` are those that may not be read or show
 * little, `late` those that did not answer in time. A site is asked for its rules once in a run.
 */
export async function readArticles(urls: string[], seconds: number, get: (url: string) => Promise<Text | undefined> = readPage, robots: (host: string) => Promise<Rule[] | null> = askRules): Promise<Pages> {
  const out: Pages & { pictures: Map<string, string> } = { read: new Map(), no: new Set(), late: new Set(), pictures: new Map() }, stopAt = Date.now() + seconds * 1000, busy = new Map<string, number>(), queue = [...new Set(urls)].filter((u) => /^https:/.test(u));
  const one = async (url: string) => {
    const host = new URL(url).host;
    if (!rules.has(host)) rules.set(host, robots(host));
    const r = await rules.get(host)!;
    if (!r || !mayRead(r, url)) { out.no.add(url); return; }
    try {
      const list = await get(url);
      if (list?.picture) out.pictures.set(url, list.picture);
      if (list && list.length > 3 && list.join(' ').length > 900) out.read.set(url, list); else out.no.add(url);
    } catch { out.late.add(url); }
  };
  await Promise.all(Array.from({ length: 24 }, async () => {
    while (queue.length && Date.now() < stopAt) {
      const i = queue.findIndex((u) => (busy.get(new URL(u).host) ?? 0) < 2);
      if (i < 0) { await wait(80); continue; }
      const [u] = queue.splice(i, 1), host = new URL(u).host;
      busy.set(host, (busy.get(host) ?? 0) + 1);
      await one(u);
      busy.set(host, busy.get(host)! - 1);
    }
  }));
  for (const u of queue) out.late.add(u);
  return out;
}
