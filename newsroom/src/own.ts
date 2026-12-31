import { Cluster, Doc, group, rank, tokens } from '../../src/lib/cluster';
import { countryName } from '../../src/lib/geo';
import { HOMES } from '../../src/lib/lang';
import { hash } from '../../src/lib/text';
import type { Story, Topic } from '../../src/types';
import type { Article } from './read';

/**
 * The important news of the places where a language is spoken, in the words of the papers there. Nobody translates it.
 * A reader who changes to Hindi finds what India talks about, written in Hindi, among the big stories of the world.
 */
const MOST = 18;
const FITS = (code: string, lang: string) => (code === 'zh' ? /^zh(-Hans|-CN|-SG)?$/.test(lang) : code === 'ar' ? /^(ar|arq)$/.test(lang) : lang.split('-')[0] === code);
/** Stars, lottery numbers, recipes and shopping are no news. */
const NO_NEWS = /horóscop|horoscop|horoskop|гороскоп|ramalan|zodiak|星座|占い|運勢|运势|राशिफल|राशि|पंचांग|رحلة الأبراج|برجك|الأبراج|রাশিফল|রাশি|రాశి|ராசி|രാശി|നക്ഷത്ര|lotter|lotería|loterie|loteria|लॉटरी|लॉटरी|லாட்டரி|ലോട്ടറി|భాగ్యలక్ష్మి|sorteo|resultados? de la|quina|mega-sena|black friday|code promo|gutschein|cupom|cupón|quiz|wordle|live ?blog|en vivo|en direct|ao vivo|liveticker|онлайн-трансляц|直播|速報一覧/i;
/** What feeds put behind a text, in many languages. */
const TAIL = /\s*(?:(?:The post|El post|L['’]article|O post|Der Beitrag)\b.{0,240}|(?:Read more|Continue reading|Leer más|Lire la suite|Leia mais|Mehr lesen|Weiterlesen|Baca (?:juga|selengkapnya)|Читать (?:далее|полностью)|और पढ़ें|पूरी खबर|আরও পড়ুন|మరింత చదవండి|மேலும் படிக்க|കൂടുതൽ വായിക്കുക|اقرأ (?:أيضا|المزيد)|続きを読む|阅读(?:更多|全文)|繼續閱讀).{0,120})\s*$/iu;
const clean = (t: string) => t.replace(/<!\[CDATA\[|\]\]>/g, '').replace(/https?:\/\/\S+/g, '').replace(/&nbsp;/g, ' ').replace(TAIL, '').replace(/\s*(?:\[…\]|\[\.\.\.\]|\(…\))\s*$/, '…').replace(/\s+/g, ' ').trim();
/** "Headline | Paper" and "Headline - Paper". */
export const headOf = (d: Pick<Doc, 'title' | 'outlet'>) => {
  const t = clean(d.title), m = /^(.{12,}?)\s+[|–—-]\s+([^|–—]{2,40})$/u.exec(t), flat = (x: string) => x.toLowerCase().replace(/[^\p{L}\p{M}\d]/gu, '');
  return m && (flat(d.outlet).includes(flat(m[2])) || flat(m[2]).includes(flat(d.outlet)) || /\|/.test(t.slice(m[1].length, m[1].length + 3))) ? m[1].trim() : t;
};
const SPACELESS = /^(zh|ja)$/;
const split = (t: string) => t.match(/[^.!?।॥。！？؟…]+(?:[.!?।॥。！？؟…]+["”’」』)]*|$)/gu)?.map((x) => x.trim()).filter(Boolean) ?? [];
/** Whole sentences, as many as fit on one page. */
export function shortOwn(raw: string, code: string): string {
  const most = SPACELESS.test(code) ? 150 : 340, list = split(clean(raw));
  let out = '';
  for (const s of list) { if (out && out.length + s.length > most) break; out += (out && !SPACELESS.test(code) ? ' ' : '') + s; if (out.length > most) break; }
  if (out.length <= most + 60) return out;
  return `${SPACELESS.test(code) ? out.slice(0, most) : out.slice(0, most).replace(/\s+\S*$/, '')}…`;
}
const near = (a: string, b: string) => { const x = new Set(tokens(a)), y = tokens(b); return y.length ? y.filter((t) => x.has(t)).length / y.length : 1; };

function storyOf(c: Cluster, code: string): Story | null {
  const least = SPACELESS.test(code) ? 24 : 50, long = (d: Doc) => shortOwn(d.summary, code);
  const good = (d: Doc) => Math.min(long(d).length, 260) / 260 + (d.picture ? 0.4 : 0) + (1 - d.depth) * 0.3 - (/…$/.test(long(d)) ? 0.25 : 0) - (long(d).length < least ? 1 : 0);
  const docs = [...c.docs].sort((a, b) => good(b) - good(a)), lead = docs[0], headline = headOf(lead), summary = long(lead);
  // Without a text of its own it would be a headline and nothing else.
  if (summary.length < least || near(headline, summary) > 0.95 || headline.length < 12) return null;
  const seen = new Set<string>(), sources = docs.filter((d) => !seen.has(d.outlet) && seen.add(d.outlet)).slice(0, 12);
  // What the other papers add, each in one sentence.
  const points: string[] = [], had = [headline, summary];
  for (const d of sources.slice(1)) {
    const s = split(clean(d.summary))[0] ?? '';
    if (points.length > 2 || s.length < least || s.length > 240 || /…$/.test(s) || had.some((x) => near(x, s) > 0.6)) continue;
    points.push(`${d.outlet}: ${s}`);
    had.push(s);
  }
  const votes = new Map<string, number>();
  for (const d of docs) if (d.topic && d.topic !== 'world') votes.set(d.topic, (votes.get(d.topic) ?? 0) + 1);
  const topic = ([...votes].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'world') as Topic, photo = lead.picture ? lead : docs.find((d) => d.picture), lands = [...new Set(docs.map((d) => d.country).filter(Boolean))];
  return {
    id: hash([...docs].sort((a, b) => a.published - b.published)[0].url), topic, countries: [lead.country], place: countryName(lead.country), headline, summary, keyline: '', points, why: '', words: [],
    picture: photo?.picture ? { url: photo.picture, credit: photo.outlet, link: photo.url } : undefined,
    sources: sources.map((d) => ({ outlet: d.outlet, country: d.country, title: headOf(d), url: d.url })), outlets: c.outlets, nations: Math.max(1, lands.length),
    publishedAt: new Date(Math.min(...docs.map((d) => d.published))).toISOString(), updatedAt: new Date(c.newest).toISOString(), toldAt: new Date(lead.published).toISOString(),
  };
}

/** The big stories in one language, the most important first. No paper and no country takes all the places. */
export function ownNews(articles: Article[], code: string, at: number): Story[] {
  const homes = HOMES[code] ?? [], docs = articles.filter((a) => !a.kind && a.country && FITS(code, a.lang) && !NO_NEWS.test(a.title));
  if (docs.length < 8) return [];
  const papers = new Map<string, number>(), lands = new Map<string, number>(), out: Story[] = [];
  for (const c of rank(group(docs), at)) {
    if (out.length === MOST) break;
    const s = storyOf(c, code);
    if (!s) continue;
    const paper = s.sources[0].outlet, land = s.countries[0];
    // One paper alone gets two places. What several papers report always gets one.
    if (c.outlets < 2 && ((papers.get(paper) ?? 0) >= 2 || (homes.length > 1 && (lands.get(land) ?? 0) >= 6))) continue;
    papers.set(paper, (papers.get(paper) ?? 0) + 1);
    lands.set(land, (lands.get(land) ?? 0) + 1);
    out.push(s);
  }
  return out;
}
