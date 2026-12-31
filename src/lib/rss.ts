import { XMLParser } from 'fast-xml-parser';
import { decodeEntities, plain } from './text';

export interface FeedItem {
  title: string;
  link: string;
  summary: string;
  picture?: string;
  published?: number;
  author?: string;
  categories: string[];
}
export interface Feed { title: string; items: FeedItem[]; rights?: string }

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@',
  textNodeName: '#',
  parseTagValue: false,
  parseAttributeValue: false,
  trimValues: true,
  processEntities: false,
});

type Node = any;
const list = (v: Node): Node[] => (v == null ? [] : Array.isArray(v) ? v : [v]);
const text = (v: Node): string => {
  if (v == null) return '';
  if (Array.isArray(v)) return text(v[0]);
  if (typeof v === 'object') return text(v['#'] ?? '');
  return String(v);
};

const MONTHS: Record<string, number> = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
const ZONES: Record<string, number> = { ut: 0, gmt: 0, utc: 0, z: 0, est: -300, edt: -240, cst: -360, cdt: -300, mst: -420, mdt: -360, pst: -480, pdt: -420, bst: 60, cet: 60, cest: 120, eet: 120, msk: 180, ist: 330, sgt: 480, hkt: 480, jst: 540, kst: 540, aest: 600, aedt: 660, nzst: 720, nzdt: 780, sast: 120, eat: 180, wat: 60 };

/** Feeds use many date styles, and phones parse fewer of them than browsers do. */
export function parseDate(raw: string): number | undefined {
  const s = raw.trim();
  if (!s) return undefined;
  const m = /^(?:[a-z]{3,9},?\s*)?(\d{1,2})[\s-]+([a-z]{3})[a-z]*[\s-]+(\d{2,4})(?:,?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?\s*([a-z]{1,4}|[+-]\d{2}:?\d{2})?/i.exec(s);
  if (m && MONTHS[m[2].toLowerCase()] !== undefined) {
    let year = +m[3];
    if (year < 100) year += 2000;
    const zone = (m[7] ?? 'gmt').toLowerCase();
    const sign = /^[+-]/.test(zone) ? (zone[0] === '-' ? -1 : 1) : 0;
    const off = sign ? sign * (+zone.slice(1, 3) * 60 + +zone.slice(-2)) : (ZONES[zone] ?? 0);
    return Date.UTC(year, MONTHS[m[2].toLowerCase()], +m[1], +(m[4] ?? 0), +(m[5] ?? 0), +(m[6] ?? 0)) - off * 60000;
  }
  const iso = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?\s*(z|[+-]\d{2}:?\d{2})?)?/i.exec(s);
  if (iso) {
    const z = (iso[7] ?? 'z').toLowerCase();
    const off = z === 'z' ? 0 : (z[0] === '-' ? -1 : 1) * (+z.slice(1, 3) * 60 + +z.slice(-2));
    return Date.UTC(+iso[1], +iso[2] - 1, +iso[3], +(iso[4] ?? 0), +(iso[5] ?? 0), +(iso[6] ?? 0)) - off * 60000;
  }
  const t = Date.parse(s);
  return Number.isNaN(t) ? undefined : t;
}

const isWeb = (u: string) => /^https?:\/\//i.test(u);
const badPicture = (u: string) => !isWeb(u) || /\.(gif|svg|mp3|mp4|m4a)(\?|$)|pixel|tracking|feedburner|gravatar|\/1x1|spacer|undefined|doubleclick/i.test(u);

function pictureOf(it: Node): string | undefined {
  const found: { url: string; width: number }[] = [];
  const add = (url: string, width = 0) => {
    const u = decodeEntities(url).replace(/^\/\//, 'https://').replace(/^http:/, 'https:');
    if (!badPicture(u)) found.push({ url: u, width });
  };
  const media = (n: Node) => {
    for (const c of list(n?.['media:content'])) {
      const type = `${c['@medium'] ?? ''} ${c['@type'] ?? ''}`;
      if (!/video|audio/.test(type) && c['@url']) add(c['@url'], +(c['@width'] ?? 0) || 400);
      for (const t of list(c['media:thumbnail'])) if (t['@url']) add(t['@url'], +(t['@width'] ?? 0));
    }
    for (const t of list(n?.['media:thumbnail'])) if (t['@url']) add(t['@url'], +(t['@width'] ?? 0));
  };
  media(it);
  for (const g of list(it['media:group'])) media(g);
  for (const e of list(it.enclosure)) if (/image/.test(e['@type'] ?? '') && e['@url']) add(e['@url'], 700);
  for (const i of list(it.image)) { const u = text(i?.url ?? i); if (u) add(u, 500); }
  if (!found.length) {
    const html = decodeEntities(text(it['content:encoded']) || text(it.content) || text(it.description) || text(it.summary));
    const m = /<img[^>]+src=["']([^"']+)["']/i.exec(html);
    if (m) add(m[1]);
  }
  if (!found.length) return undefined;
  // The widest one that is still sensible on a phone.
  found.sort((a, b) => (a.width > 1600 ? -1 : a.width) - (b.width > 1600 ? -1 : b.width));
  return found[found.length - 1].url
    .replace(/(ichef\.bbci\.co\.uk\/(?:ace\/)?(?:standard|news))\/\d{2,3}\//, '$1/976/');
}

function linkOf(it: Node): string {
  for (const l of list(it.link)) {
    if (typeof l === 'string' && isWeb(l)) return decodeEntities(l);
    if (l && typeof l === 'object') {
      const href = l['@href'] ?? l['#'];
      if (href && isWeb(href) && (!l['@rel'] || l['@rel'] === 'alternate')) return decodeEntities(href);
    }
  }
  const guid = list(it.guid ?? it.id)[0];
  const g = text(guid);
  return isWeb(g) && guid?.['@isPermaLink'] !== 'false' ? decodeEntities(g) : '';
}

/** Reads RSS 2.0, RSS 1.0 (RDF) and Atom. Throws when the text is none of them. */
export function parseFeed(xml: string): Feed {
  const clean = xml.replace(/^[^<]+/, '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
  const doc = parser.parse(clean);
  const rdf = doc['rdf:RDF'] ?? doc.RDF;
  const channel = doc.rss?.channel ?? rdf?.channel ?? doc.feed ?? doc.channel;
  if (!channel) throw new Error('Not a news feed');
  const first = Array.isArray(channel) ? channel[0] : channel;
  const raw = list(first.item ?? rdf?.item ?? first.entry);
  const items: FeedItem[] = [];
  for (const it of raw) {
    if (!it || typeof it !== 'object') continue;
    const title = plain(text(it.title));
    const link = linkOf(it);
    if (!title || !link) continue;
    const full = text(it['content:encoded']) || text(it.content);
    let summary = plain(text(it.description) || text(it.summary) || text(it['media:description']) || text(it['media:group']?.['media:description']));
    if (summary.length < 60 && full) summary = plain(full.slice(0, 6000));
    if (summary.toLowerCase() === title.toLowerCase()) summary = '';
    // Many sites end the text with their own headline, as a link back to the page.
    else if (summary.slice(-title.length).toLowerCase() === title.toLowerCase()) summary = plain(summary.slice(0, -title.length));
    items.push({
      title,
      link,
      summary,
      picture: pictureOf(it),
      published: parseDate(text(it.pubDate) || text(it['dc:date']) || text(it.published) || text(it.updated) || text(it.date)),
      author: plain(text(it['dc:creator']) || text(it.author?.name ?? it.author)) || undefined,
      categories: list(it.category).map((c) => plain(text(c) || c?.['@term'] || '')).filter(Boolean).slice(0, 8),
    });
  }
  return { title: plain(text(first.title)), items, rights: plain(text(first.copyright) || text(first.rights) || text(first['dc:rights'])) || undefined };
}

const CP1252 = '€\u0081‚ƒ„…†‡ˆ‰Š‹Œ\u008dŽ\u008f\u0090‘’“”•–—˜™š›œ\u009džŸ';

/** Decodes a downloaded feed, whatever alphabet setting it uses. */
export function decodeBody(buf: ArrayBuffer, contentType = ''): string {
  const bytes = new Uint8Array(buf);
  let head = '';
  for (let i = 0; i < Math.min(bytes.length, 160); i++) head += String.fromCharCode(bytes[i]);
  const label = (/encoding=["']([\w-]+)["']/i.exec(head)?.[1] ?? /charset=([\w-]+)/i.exec(contentType)?.[1] ?? 'utf-8').toLowerCase();
  if (/8859-1|1252|latin|ascii/.test(label)) return western(bytes);
  let out: string;
  try {
    out = new TextDecoder(label).decode(bytes);
  } catch {
    out = new TextDecoder().decode(bytes);
  }
  // Some feeds say UTF-8 and are not.
  return (out.match(/\ufffd/g)?.length ?? 0) > 3 ? western(bytes) : out;
}

function western(bytes: Uint8Array): string {
  let s = '';
  for (let i = 0; i < bytes.length; i++) {
    const c = bytes[i];
    s += c >= 0x80 && c <= 0x9f ? CP1252[c - 0x80] : String.fromCharCode(c);
  }
  return s;
}
