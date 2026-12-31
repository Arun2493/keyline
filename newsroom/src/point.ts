import { isPaid } from '../../src/lib/paid';
import { claimOf, cleanStart, pointIn, quotable, standsAlone } from '../../src/lib/takeaway';
import { sentences, wordCount } from '../../src/lib/text';
import type { Opinion } from '../../src/types';
import { alike, meanings } from './meaning';
import { bodyOf, getPublic } from './net';
import { settings } from './settings';
import type { State } from './state';

/**
 * The key takeaway of every editorial and magazine piece. Where everybody can read the piece for free, its own text is read once,
 * and the one sentence that carries its point is quoted, with the way to the whole piece. A site can say no to that in several ways,
 * and we listen to all of them. Of a piece that is for sale nothing is read: there the lines of its editors have to do.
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
    const text = plain(body.slice(start + 1, end));
    if (wordCount(text) >= 6) out.push(text);
    i = end;
  }
  return out;
}

// ---- The point of it ----

const bare = (s: string) => s.toLowerCase().replace(/[^\p{L}\d]/gu, '');
interface Candidate { text: string; place: number; whole: number }
/** The sentences of a piece that could be its point. */
export function candidates(list: string[], headline: string): Candidate[] {
  const head = bare(headline), seen = new Set<string>(), n = list.length;
  return list.flatMap((p, i) => quotable(sentences(p)).map(({ text, whole }) => ({ text: cleanStart(text), whole, place: n < 2 ? 0.5 : i / (n - 1) })))
    .filter(({ text }) => { const k = bare(text); return standsAlone(text, 7, 38) && k !== head && !seen.has(k) && !!seen.add(k); }).slice(0, 90);
}
/** How well each one tells what the author wants: it is about the subject, close to everything else in the piece, and it claims something. */
export function weigh(c: Candidate[], v: Float32Array[], about: Float32Array): number[] {
  const middle = new Float32Array(about.length);
  for (const x of v) for (let i = 0; i < x.length; i++) middle[i] += x[i] / v.length;
  const size = Math.sqrt(alike(middle, middle)) || 1;
  return c.map((x, i) => {
    const near = alike(v[i], about);
    // Close to the end stands what follows from it all, and at the start what happened to somebody.
    const place = x.place > 0.96 ? 0.02 : x.place > 0.72 ? 0.06 : x.place < 0.08 ? -0.03 : 0;
    return near * 0.55 + (alike(v[i], middle) / size) * 0.3 + x.whole * 0.17 + place - (near > 0.93 ? 0.2 : 0);
  });
}

async function readPage(url: string): Promise<string[] | undefined> {
  const res = await getPublic(url, { headers: { 'User-Agent': AGENT, Accept: 'text/html', 'Accept-Language': 'en' }, signal: AbortSignal.timeout(12000) });
  if (!res.ok || !/html/i.test(res.headers.get('content-type') ?? 'text/html')) { await res.body?.cancel().catch(() => {}); if (res.status >= 500 || res.status === 429) throw new Error(`HTTP ${res.status}`); return undefined; }
  const html = (await bodyOf(res, 4e6)).toString('utf8');
  return saysNo(html, res.headers) ? undefined : paragraphs(html);
}

/** Every piece gets its point. `state` remembers it, so each page is read only once. */
export async function addPoints(opinions: Opinion[], state: State, at: number, log: (s: string) => void, get = readPage, robots?: (host: string) => Promise<Rule[] | null>): Promise<void> {
  const known = (state.points ??= {}), stopAt = Date.now() + 100000, asked = new Map<string, Promise<Rule[] | null>>(), busy = new Map<string, number>();
  const ask = robots ?? (async (host: string): Promise<Rule[] | null> => {
    try {
      const res = await getPublic(`https://${host}/robots.txt`, { headers: { 'User-Agent': AGENT }, signal: AbortSignal.timeout(9000) });
      if (res.status >= 400 && res.status < 500) { await res.body?.cancel().catch(() => {}); return res.status === 429 || res.status === 403 || res.status === 401 ? null : []; }
      return res.ok ? rulesFor((await bodyOf(res, 1e6)).toString('utf8'), NAME) : null;
    } catch { return null; }
  });
  const read = new Map<string, string[]>(), queue = opinions.filter((o) => !o.takeaway && !known[o.id] && !isPaid(o.outlet) && /^https:/.test(o.url)), n = { page: 0, no: 0, late: 0 };
  const one = async (o: Opinion) => {
    const host = new URL(o.url).host;
    if (!asked.has(host)) asked.set(host, ask(host));
    const rules = await asked.get(host)!;
    if (!rules || !mayRead(rules, o.url)) { n.no++; known[o.id] = { at }; return; }
    try {
      const list = await get(o.url);
      if (list && list.length > 3 && list.join(' ').length > 900) { read.set(o.id, list); n.page++; } else { known[o.id] = { at }; n.no++; }
    } catch { n.late++; }
  };
  await Promise.all(Array.from({ length: 14 }, async () => {
    while (queue.length && Date.now() < stopAt) {
      const i = queue.findIndex((o) => (busy.get(new URL(o.url).host) ?? 0) < 2);
      if (i < 0) { await wait(80); continue; }
      const [o] = queue.splice(i, 1), host = new URL(o.url).host;
      busy.set(host, (busy.get(host) ?? 0) + 1);
      await one(o);
      busy.set(host, busy.get(host)! - 1);
    }
  }));
  // Compare everything in one go, because starting the model takes the longest.
  const work = opinions.filter((o) => read.has(o.id)).map((o) => {
    const first = pointIn(o.summary, o.headline), list = candidates(read.get(o.id)!, o.headline);
    // The lines of the editors count, unless they are only the first words of the article.
    const start = bare(read.get(o.id)!.slice(0, 3).join(' ')), own = !start.includes(bare(o.summary).slice(0, 60));
    return { o, list, first, own };
  }).filter((x) => x.list.length > 3);
  const texts = work.flatMap(({ o, list, first }) => [`${o.headline}. ${o.summary}`.slice(0, 500), cleanStart(first), ...list.map((c) => c.text)]);
  const v = await meanings(texts, log);
  let i = 0, quoted = 0;
  for (const { o, list, first, own } of work) {
    const about = v?.[i], mine = v?.[i + 1], theirs = v?.slice(i + 2, i + 2 + list.length);
    i += 2 + list.length;
    if (!v || !about || !mine || !theirs) continue;
    const all: Candidate[] = [...list, { text: cleanStart(first), place: 0.5, whole: claimOf(cleanStart(first)) }], points = weigh(all, [...theirs, mine], about);
    // What the editors wrote stands closest to itself, so that part does not count for it.
    points[points.length - 1] = (own ? 0.5 : 0.3) + claimOf(cleanStart(first)) * 0.17 + (alike(mine, about) - 0.7) * 0.2;
    const order = points.map((p, k) => [p, k] as const).sort((a, b) => b[0] - a[0]), best = order[0][1], isOwn = best === all.length - 1;
    known[o.id] = isOwn ? { at } : { at, t: all[best].text };
    if (!isOwn) quoted++;
    if (settings.show) log(`Point | ${o.outlet} | ${o.headline} | ${order.slice(0, 3).map(([p, k]) => `${p.toFixed(2)}${k === all.length - 1 ? ' (editors)' : ''} ${all[k].text.split(' ').slice(0, 30).join(' ')}`).join(' || ')}`);
  }
  for (const o of opinions) {
    if (o.takeaway) continue;
    const mine = known[o.id]?.t, first = pointIn(o.summary, o.headline);
    if (mine) { o.takeaway = mine; o.quoted = true; } else if (first) o.takeaway = cleanStart(first);
  }
  for (const [id, x] of Object.entries(known)) if (at - x.at > 25 * 24 * 3.6e6) delete known[id];
  log(`Key takeaways: ${opinions.filter((o) => o.takeaway).length} of ${opinions.length} pieces. Read ${n.page} free pages now, ${quoted} of them bring a sentence of their own, ${n.no} may not be read or show little, ${n.late} did not answer`);
}

