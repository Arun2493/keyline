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
const NO_NEWS = /horóscop|horoscop|horoskop|гороскоп|ramalan|zodiak|星座|占い|運勢|运势|राशिफल|राशि|पंचांग|رحلة الأبراج|برجك|الأبراج|রাশিফল|রাশি|రాశి|ராசி|രാശി|നക്ഷത്ര|lotter|lotería|loterie|loteria|लॉटरी|लॉटरी|லாட்டரி|ലോട്ടറി|భాగ్యలక్ష్మి|sorteo|resultados? de la|quina|mega-sena|black friday|code promo|gutschein|cupom|cupón|quiz|wordle|live ?blog|en vivo|en direct|ao vivo|liveticker|онлайн-трансляц|直播|速報一覧|न्यूज ब्रीफ|मॉर्निंग ब्रीफ|मुख्य समाचार|टॉप न्यूज|ताजा खबरें|ప్రధానాంశాలు|மிகு செய்திகள்|தலைப்புச் செய்திகள்|今日头条新闻|レシピ|福袋|漫画『|[|｜]\s*ライフ\s*$|初売り|早报|晚报|一周回顾|Mondkalender|calendario 20\d\d|daily horoscope|rashi ?phalam/i;
/** Pages of a paper that hold no news: the stars, prayers, opinions, films to look at, jobs and offers. */
const NO_PAGE = /[/-](?:astro\w*|zodiac\w*|horosc?k?op\w*|jyotish\w*|rash?i\w*phal\w*|rasi\w*|religio(?:n|us)|spiritual\w*|devotional|bhakt?h?i|dharma?|margazhi[\w-]*|aanmeegam|opini(?:on|ones|ao|e|oes)|editorials?|thalayangam|column(?:s|a|as|ists?|istas?)?|kolumnen?|blogs?|videos?|watch|photo-?(?:galler(?:y|ies)|story|stories|s)?|photos|galler(?:y|ies)|web-?stor(?:y|ies)|visual-?stor(?:y|ies)|shorts|reels?|podcasts?|programas?|programs|multimedia|replay[\w-]*|quiz\w*|avisos|offers?|deals|coupons?|gutscheine?|jobs?|careers?|portal-de-emprego|recipes?|food|recetas?|feuilleton|off-the-record|varieties|red-de-expertos|la-playlist[\w-]*|sponsored|advertorial|brand[\w-]*|promo\w*|partner\w*|baba-vanga[\w-]*|teaser[\w-]*|trailer[\w-]*|glimpse[\w-]*)(?=[/-]|$)|janayugo?a?m-(?:editorial|article)/i;
/** The address of an article often names its section. */
const PART: [Topic, RegExp][] = [
  ['sport', /\/(?:[\w-]*sports?(?:-news)?|deportes?|esportes?|futbol[\w-]*|futebol[\w-]*|fussball|football|cricket[\w-]*|tennis|hockey|eishockey|wintersport|basquetbol|gimnasia|puro-deporte|kayikam|khel|olahraga|bola)\//i],
  ['business', /\/(?:business[\w-]*|econom\w*|wirtschaft|ekonomi|bisnis|money|finan[zc]\w*|mercados?|markets?|empresas|negocios|bolsa|globoeconomia|bizpliz|utility)\//i],
  ['entertainment', /\/(?:[\w-]*entertainment|entreten\w*|[\w-]*movies?(?:-news)?|[\w-]*cinema(?:-news)?|bollywood|tollywood|kollywood|mollywood|showbiz|celeb\w*|stars?|hiburan|unterhaltung|espectaculos?|famosos|fama-y-vida|television|tv|musi[ck]a?|gossip\w*|trending)\//i],
  ['politics', /\/(?:politi\w*|elections?|eleicoes|wahlen?)\//i],
  ['health', /\/(?:health|salud[\w-]*|saude|gesundheit|sante|kesehatan)\//i],
  ['tech', /\/(?:tech\w*|tecnologia|high-tech|netzwelt|digital|gadgets?|ebusiness)\//i],
  ['science', /\/(?:science|ciencia|wissen|sciences)\//i],
  ['climate', /\/(?:climate|environment|environnement|medio-ambiente|meio-ambiente|umwelt)\//i],
  ['lifestyle', /\/(?:life-?style|estilo-de-vida|vida|viva|ocio|pets|travel|viajes|viagem|relationship)\//i],
  ['culture', /\/(?:cultur[ae][\w-]*|kultur|arts)\//i],
];
const partOf = (url: string): Topic | undefined => { const way = `${url.replace(/^https?:\/\/[^/]+/, '').split(/[?#]/)[0]}`; return PART.find(([, re]) => re.test(way))?.[0]; };
/** What feeds put behind a text, in many languages. */
const TAIL = /\s*(?:(?:The post|El post|L['’]article|O post|Der Beitrag)\b.{0,240}|(?:Read more|Continue reading|Leer más|Lire la suite|Leia mais|Mehr lesen|Weiterlesen|Baca (?:juga|selengkapnya)|Читать (?:далее|полностью)|और पढ़ें|पूरी खबर|আরও পড়ুন|మరింత చదవండి|மேலும் படிக்க|കൂടുതൽ വായിക്കുക|اقرأ (?:أيضا|المزيد)|続きを読む|阅读(?:更多|全文)|繼續閱讀).{0,120})\s*$/iu;
const clean = (t: string) => t.replace(/<!\[CDATA\[|\]\]>/g, '').replace(/https?:\/\/\S+/g, '').replace(/&nbsp;/g, ' ').replace(TAIL, '').replace(/\s*(?:\[…\]|\[\.\.\.\]|\(…\))\s*$/, '…').replace(/\s+/g, ' ').trim();
/** "Headline | Paper" and "Headline - Paper". */
export const headOf = (d: Pick<Doc, 'title' | 'outlet'>) => {
  // Telugu and Hindi papers often put an English label in front: "Hyderabad Crime News: …". The news comes after it.
  const t = clean(d.title).replace(/^[\x20-\x7e’‘–]{3,60}?\s?[:|]\s*(?=.*[\u0900-\u0dff])(?=.{24,})/u, ''), m = /^(.{12,}?)\s+[|–—-]\s+([^|–—]{2,40})$/u.exec(t), flat = (x: string) => x.toLowerCase().replace(/[^\p{L}\p{M}\d]/gu, '');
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
  for (const d of docs) { const t = partOf(d.url) ?? (d.topic !== 'world' ? d.topic : undefined); if (t) votes.set(t, (votes.get(t) ?? 0) + 1); }
  const topic = ([...votes].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'world') as Topic, photo = lead.picture ? lead : docs.find((d) => d.picture), lands = [...new Set(docs.map((d) => d.country).filter(Boolean))];
  return {
    id: hash([...docs].sort((a, b) => a.published - b.published)[0].url), topic, countries: [lead.country], place: countryName(lead.country), headline, summary, keyline: '', points, why: '', words: [],
    picture: photo?.picture ? { url: photo.picture, credit: photo.outlet, link: photo.url } : undefined,
    sources: sources.map((d) => ({ outlet: d.outlet, country: d.country, title: headOf(d), url: d.url })), outlets: c.outlets, nations: Math.max(1, lands.length),
    publishedAt: new Date(Math.min(...docs.map((d) => d.published))).toISOString(), updatedAt: new Date(c.newest).toISOString(), toldAt: new Date(lead.published).toISOString(),
  };
}

/** "You won't believe …!!" wants a click. A plain headline wants to tell. */
const shouts = (t: string) => (/[!?]\s*[!?.]|\.\.+\s*[!?]?$|!\s*$/.test(t) ? 0.6 : /[?？]\s*$|\.\.\s|…$/.test(t) ? 0.75 : 1);
/** How many stories about films, style and sport stand among the news, when only one paper has them. */
const LIGHT: Partial<Record<Topic, number>> = { entertainment: 1, lifestyle: 0, culture: 1, sport: 2, tech: 2, health: 2 };
/** The big stories in one language, the most important first. No paper and no country takes all the places. */
export function ownNews(articles: Article[], code: string, at: number): Story[] {
  const homes = HOMES[code] ?? [], docs = articles.filter((a) => !a.kind && a.country && FITS(code, a.lang) && !NO_NEWS.test(a.title) && !NO_NEWS.test(a.summary.slice(0, 160)) && !NO_PAGE.test(a.url.replace(/^https?:\/\/[^/]+/, '').split(/[?#]/)[0]));
  if (docs.length < 8) return [];
  const papers = new Map<string, number>(), lands = new Map<string, number>(), light = new Map<Topic, number>(), out: Story[] = [];
  const order = rank(group(docs), at).map((c) => ({ c, worth: c.score * (c.outlets > 1 ? 1.5 : shouts(c.docs[0].title)) })).sort((a, b) => b.worth - a.worth);
  // Where few papers write in a language, each of them gets more room, so that the page is not empty.
  const taken = new Set<Cluster>();
  for (const [room, most] of [[2, MOST], [5, 12]]) for (const { c } of order) {
    if (out.length >= most) break;
    if (taken.has(c)) continue;
    const s = storyOf(c, code);
    if (!s) continue;
    const paper = s.sources[0].outlet, land = s.countries[0];
    // One paper alone gets two places. What several papers report always gets one.
    if (c.outlets < 2 && (light.get(s.topic) ?? 0) >= (LIGHT[s.topic] ?? MOST)) continue;
    if (c.outlets < 2 && ((papers.get(paper) ?? 0) >= room || (homes.length > 1 && (lands.get(land) ?? 0) >= 6))) continue;
    papers.set(paper, (papers.get(paper) ?? 0) + 1);
    lands.set(land, (lands.get(land) ?? 0) + 1);
    light.set(s.topic, (light.get(s.topic) ?? 0) + 1);
    taken.add(c);
    out.push(s);
  }
  return out;
}
