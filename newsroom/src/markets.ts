import { sentences } from '../../src/lib/text';
import type { Quote } from '../../src/types';
import type { Article } from './read';
import { bodyOf, getPublic } from './net';

/**
 * What the markets did, out of the market reports of the papers, each number with the report that it comes from.
 * The exchanges want money from everybody who shows their own tables. What a paper writes about the day is free to tell.
 * The exchange rates come from the European Central Bank, which gives them to everybody.
 */
interface Index { key: string; name: string; land: string; kind: Quote['kind']; re: string; range: [number, number]; unit?: string }
const INDEXES: Index[] = [
  { key: 'spx', name: 'S&P 500', land: 'US', kind: 'index', re: 'S&P ?500|S&amp;P 500', range: [3000, 15000] },
  { key: 'ixic', name: 'Nasdaq', land: 'US', kind: 'index', re: '(?:tech-heavy )?N(?:asdaq|ASDAQ)(?: [Cc]omposite)?(?! 100|-listed|:|-100)', range: [9000, 70000] },
  { key: 'dji', name: 'Dow Jones', land: 'US', kind: 'index', re: 'Dow(?: Jones)?(?: [Ii]ndustrial(?:s| [Aa]verage))?(?! Jones)', range: [22000, 110000] },
  { key: 'nifty', name: 'Nifty 50', land: 'IN', kind: 'index', re: '(?:NSE )?N(?:ifty|IFTY)(?: ?50)?(?! (?:Bank|IT|Midcap|Smallcap|Auto|Pharma|Next|500|Metal|FMCG|Realty|Energy|PSU|Financial))', range: [14000, 70000] },
  { key: 'sensex', name: 'Sensex', land: 'IN', kind: 'index', re: '(?:BSE )?S(?:ensex|ENSEX)', range: [45000, 220000] },
  { key: 'n225', name: 'Nikkei 225', land: 'JP', kind: 'index', re: 'Nikkei(?: 225)?(?: [Ss]tock [Aa]verage| [Ii]ndex| [Aa]verage)?(?! Asia)', range: [20000, 140000] },
  { key: 'hsi', name: 'Hang Seng', land: 'HK', kind: 'index', re: 'Hang Seng(?: [Ii]ndex)?(?! (?:Tech|Bank|China))', range: [12000, 70000] },
  { key: 'sse', name: 'Shanghai', land: 'CN', kind: 'index', re: 'Shanghai [Cc]omposite(?: [Ii]ndex)?|SSE Composite', range: [2200, 9000] },
  { key: 'kospi', name: 'Kospi', land: 'KR', kind: 'index', re: 'K(?:ospi|OSPI)', range: [1800, 15000] },
  { key: 'asx', name: 'ASX 200', land: 'AU', kind: 'index', re: '(?:S&P/)?ASX ?200|benchmark ASX', range: [5000, 16000] },
  { key: 'sti', name: 'Straits Times Index', land: 'SG', kind: 'index', re: 'Straits Times Index|STI(?= )', range: [2500, 10000] },
  { key: 'ftse', name: 'FTSE 100', land: 'GB', kind: 'index', re: 'FTSE ?100', range: [5500, 18000] },
  { key: 'dax', name: 'DAX', land: 'DE', kind: 'index', re: 'DAX(?! 40 stocks)(?: 40)?', range: [11000, 50000] },
  { key: 'cac', name: 'CAC 40', land: 'FR', kind: 'index', re: 'CAC(?: ?40)?', range: [5000, 16000] },
  { key: 'stoxx', name: 'STOXX 600', land: 'EU', kind: 'index', re: '(?:pan-European |Euro(?:pe)?\\s?)?S(?:TOXX|toxx) ?(?:Europe )?600(?: index)?', range: [350, 1400] },
  { key: 'tsx', name: 'TSX', land: 'CA', kind: 'index', re: '(?:S&P/)?TSX(?: [Cc]omposite)?(?: [Ii]ndex)?', range: [16000, 70000] },
  { key: 'brent', name: 'Brent oil', land: '', kind: 'goods', re: 'Brent(?: crude)?(?: oil)?(?: futures)?', range: [20, 260], unit: '$' },
  { key: 'gold', name: 'Gold', land: '', kind: 'goods', re: '(?:[Ss]pot )?[Gg]old(?: prices?)?(?! (?:Coast|medal|mine|miner|stocks|loan|ETF|rush|standard))', range: [1500, 15000], unit: '$' },
  { key: 'btc', name: 'Bitcoin', land: '', kind: 'goods', re: '[Bb]itcoin(?: prices?)?', range: [9000, 900000], unit: '$' },
];
const ALL = new RegExp(`(?<![\\p{L}\\d/])(?:${INDEXES.map((x) => `(?<${x.key}>${x.re})`).join('|')})(?![\\p{L}\\d])`, 'gu');
const UP = /\b(r[oi]se[sn]?|rising|gain(?:s|ed|ing)?|add(?:s|ed|ing)|climb(?:s|ed|ing)?|jump(?:s|ed|ing)?|advanc(?:e|es|ed|ing)|rall(?:y|ies|ied|ying)|surg(?:e|es|ed|ing)|soar(?:s|ed|ing)?|up|higher|leapt?|spik(?:es|ed)|firm(?:s|ed)|put on|increas(?:e|es|ed)|rebound(?:s|ed)?|strengthen(?:s|ed))\b/i;
const DOWN = /\b(f[ae]lls?|falling|fell|drop(?:s|ped|ping)?|los(?:t|es|ing)|shed(?:s|ding)?|slip(?:s|ped|ping)?|sli(?:d|des?|ding)|s[ai]nks?|sinking|declin(?:e|es|ed|ing)|tumbl(?:e|es|ed|ing)|plung(?:e|es|ed|ing)|dip(?:s|ped|ping)?|eas(?:e|es|ed|ing)|down|lower|retreat(?:s|ed|ing)?|slump(?:s|ed|ing)?|weaken(?:s|ed)?|gave up|decreas(?:e|es|ed)|off)\b/i;
const FLAT = /\b(flat|unchanged|little changed|steady)\b/i;
/** A number for a year or a week is not the number of the day. */
const LONG = /\b(this year|for the year|in 20\d\d|year[- ]to[- ]date|so far|annual(?:ly)?|yearly|for the (?:week|month|quarter)|(?:this|last|past|previous) (?:week|month|quarter|year|decade)|since|over the (?:past|last)|in (?:January|February|March|April|May|June|July|August|September|October|November|December)|from a year|12 months|best year|worst year|by (?:the )?(?:end|year)|target|forecast|could|expects?|predict\w*|calendar year|three-year|five-year|(?:end|ends|ended|close|closes|closed|finish|finished) (?:the year|20\d\d)|streak|returns?)\b/i;
/** "Above 25,300" and "support at 25,000" are no closing numbers. */
/** What somebody thinks will happen is not what happened. */
const GUESS = /\b(could|may|might|will|would|forecast\w*|outlook|predict\w*|expect\w*|target\w*|likely|aims?|eyes?|sees?|if)\b/i;
const ROUGH = /\b(above|below|beyond|past|near|around|towards?|reclaims?|support|resistance|target\w*|over|under|cross(?:es|ed|ing)?|breach\w*|hits?|topped|tops|as (?:high|low) as|between|from|record|high of|low of|level of|mark of|eyes?)\s*(?:the\s*)?$/i;
const CLOSE = /\b(clos(?:e|es|ed|ing)|end(?:s|ed|ing)?|finish(?:es|ed|ing)?|settl(?:e|es|ed|ing))\b/i;
const num = (t: string) => Number(t.replace(/,/g, ''));

interface Seen { key: string; value?: number; pct?: number; /** The change in points, when the sentence gives no percentage. */ points?: number; close: boolean; d: Article }
/** Every number about an index that one sentence tells. */
export function quotesIn(s: string): Omit<Seen, 'd'>[] {
  const hits = [...s.matchAll(ALL)].map((m) => ({ key: Object.entries(m.groups!).find(([, v]) => v)![0], i: m.index, end: m.index + m[0].length })), out: Omit<Seen, 'd'>[] = [];
  hits.forEach((h, n) => {
    const x = INDEXES.find((y) => y.key === h.key)!, text = s.slice(h.end, Math.min(hits[n + 1]?.i ?? s.length, h.end + 170));
    if (/^\s?(?:futures|mini|options|stocks|shares|companies|members?|constituents|heavyweight|ETF)\b/i.test(text) && x.kind === 'index') return;
    const p = /([+−–-])?\s?(\d{1,2}(?:\.\d+)?)\s?(?:%|per ?cent\b)/i.exec(text), far = p ? text.slice(p.index, p.index + p[0].length + 42) : '';
    const v = [...text.matchAll(/(\$|US\$)?\s?(\d{1,3}(?:,\d{2,3})+(?:\.\d+)?|\d{2,6}(?:\.\d+)?)(?!\d|[.,]\d)(?!\s?(?:%|per ?cent|billion|million|trillion|bn\b|a\.?m\b|p\.?m\b|GMT|basis|stocks|companies|shares|times|years?\b|days?\b|cents?\b))/gi)]
      .map((m) => ({ n: num(m[2]), m, lead: text.slice(Math.max(0, m.index - 22), m.index) })).find(({ n: k, m, lead }) => k >= x.range[0] && k <= x.range[1] && (x.unit ? !!m[1] : true) && !ROUGH.test(lead) && (!/^\s?(?:points?|pts)\b/i.test(text.slice(m.index + m[0].length)) || /\b(at|to)\s*$/i.test(lead)) && !GUESS.test(s));
    const points = /(\d[\d,]*(?:\.\d+)?)\s?(?:points?|pts)\b/i.exec(text), before = p ? text.slice(0, p.index) : text.slice(0, 90);
    const up = UP.exec(before), down = DOWN.exec(before), way = up && (!down || up.index < down.index) ? 1 : down ? -1 : 0, sign = p?.[1] ? (p[1] === '+' ? 1 : -1) : way || (FLAT.test(before) ? 0 : undefined);
    const long = LONG.test(far) || LONG.test(before) || (LONG.test(s) && !/\b(?:on (?:Mon|Tues|Wednes|Thurs|Fri)day|today|on the day)\b/i.test(s));
    let pct = p && !long && sign !== undefined ? sign * +p[2] : undefined;
    if (pct !== undefined && Math.abs(pct) > (x.kind === 'index' ? 12 : 20)) pct = undefined;
    const moved = pct === undefined && points && way && !long && num(points[1]) !== v?.n && num(points[1]) < x.range[0] * 0.2 ? way * num(points[1]) : undefined;
    if (pct === undefined && moved === undefined && !v) return;
    out.push({ key: h.key, ...(v ? { value: v.n } : {}), ...(pct === undefined ? {} : { pct }), ...(moved === undefined ? {} : { points: moved }), close: CLOSE.test(text) || CLOSE.test(s.slice(Math.max(0, h.i - 40), h.i)) });
  });
  return out;
}

const HOUR = 3.6e6;
/** The newest number of each index, and one that stands at the end of a trading day before one from the middle of it. */
export function quotesFrom(docs: Article[], at: number): Quote[] {
  const by = new Map<string, Seen[]>();
  for (const d of docs) {
    if (at - d.published > 96 * HOUR) continue;
    for (const s of [d.title, ...sentences(d.summary).slice(0, 6)]) for (const q of quotesIn(s.replace(/\s+/g, ' '))) by.set(q.key, [...(by.get(q.key) ?? []), { ...q, d }]);
  }
  return INDEXES.flatMap((x) => {
    const all = [...(by.get(x.key) ?? [])];
    if (!all.length) return [];
    // Two closing numbers from one day and the day before it give the change as well.
    const ends = all.filter((q) => q.value !== undefined && q.close).sort((a, b) => b.d.published - a.d.published), end = ends[0], before = end && ends.find((q) => { const h = (end.d.published - q.d.published) / HOUR; return h > 14 && h < 90 && q.value !== end.value; });
    if (end && before && !all.some((q) => (q.pct !== undefined || q.points !== undefined) && end.d.published - q.d.published < 12 * HOUR)) all.push({ ...end, pct: Math.round((end.value! / before.value! - 1) * 10000) / 100 });
    const moves = all.filter((q) => q.pct !== undefined || q.points !== undefined);
    if (!moves.length) return [];
    const newest = Math.max(...moves.map((q) => q.d.published)), near = all.filter((q) => Math.abs(newest - q.d.published) < 12 * HOUR), age = (q: Seen) => (newest - q.d.published) / HOUR / 5;
    // What most papers say about the same day stands. One that is far from all the others made a mistake or speaks of another day.
    const agree = (q: Seen, of: 'pct' | 'value', gap: number) => near.filter((o) => o !== q && o[of] !== undefined && Math.abs(o[of]! - q[of]!) <= gap).length * 0.9;
    const top = (list: Seen[], worth: (q: Seen) => number) => [...list].sort((a, b) => worth(b) - worth(a))[0] as Seen | undefined;
    const value = top(near.filter((q) => q.value !== undefined), (q) => (q.close ? 1.6 : 0) + (q.pct !== undefined || q.points !== undefined ? 1 : 0) - age(q) + agree(q, 'value', q.value! * 0.0005));
    const move = top(near.filter((q) => q.pct !== undefined), (q) => (q === value ? 1.5 : 0) + (q.close ? 1.2 : 0) - age(q) + agree(q, 'pct', 0.06)), step = top(near.filter((q) => q.points !== undefined), (q) => (q === value ? 1 : 0) + (q.close ? 1 : 0) - age(q));
    const pct = move?.pct ?? (step && value ? Math.round((step.points! * 10000) / (value.value! - step.points!)) / 100 : undefined), best = { ...(move ?? step ?? value)!, value: value?.value, pct };
    if (pct === undefined || Math.abs(pct) > 20) return [];
    return [{ key: x.key, name: x.name, land: x.land, kind: x.kind, ...(x.unit ? { unit: x.unit } : {}), ...(best.value !== undefined ? { value: best.value } : {}), pct: best.pct!, at: new Date(best.d.published).toISOString(), by: best.d.outlet, url: best.d.url }];
  });
}

const BANK = 'https://www.ecb.europa.eu/stats/eurofxref/eurofxref-hist-90d.xml';
const MONEY: [string, string][] = [['EUR', 'Euro'], ['GBP', 'British pound'], ['INR', 'Indian rupee'], ['JPY', 'Japanese yen'], ['CNY', 'Chinese yuan'], ['CAD', 'Canadian dollar'], ['AUD', 'Australian dollar'], ['CHF', 'Swiss franc'], ['BRL', 'Brazilian real'], ['MXN', 'Mexican peso'], ['KRW', 'South Korean won'], ['IDR', 'Indonesian rupiah'], ['ZAR', 'South African rand'], ['TRY', 'Turkish lira'], ['SGD', 'Singapore dollar']];
/** What one US dollar costs in other money, with the last three months for a line. */
export function ratesFrom(xml: string): Quote[] {
  const days = [...xml.matchAll(/<Cube time=['"](\d{4}-\d\d-\d\d)['"]>([\s\S]*?)<\/Cube>\s*(?=<Cube time|<\/Cube>)/g)].map((m) => ({ day: m[1], rate: new Map([['EUR', 1], ...[...m[2].matchAll(/currency=['"]([A-Z]{3})['"] rate=['"]([\d.]+)['"]/g)].map((r) => [r[1], +r[2]] as [string, number])]) })).sort((a, b) => (a.day < b.day ? -1 : 1));
  if (days.length < 2) return [];
  return MONEY.flatMap(([code, name]) => {
    const line = days.map((d) => (d.rate.get(code) ?? NaN) / (d.rate.get('USD') ?? NaN)).filter(Number.isFinite), last = line[line.length - 1], before = line[line.length - 2];
    if (!last || !before) return [];
    const round = (n: number) => +n.toPrecision(6);
    return [{ key: code.toLowerCase(), name, land: '', kind: 'money' as const, unit: code, value: round(last), pct: Math.round((last / before - 1) * 10000) / 100, at: `${days[days.length - 1].day}T15:00:00.000Z`, by: 'European Central Bank', url: 'https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html', line: line.slice(-62).map(round) }];
  });
}
export async function markets(docs: Article[], at: number, log: (s: string) => void): Promise<Quote[]> {
  const list = quotesFrom(docs, at);
  let money: Quote[] = [];
  try { money = ratesFrom((await bodyOf(await getPublic(BANK, { signal: AbortSignal.timeout(20000) }), 3e6)).toString('utf8')); } catch (e) { log(`Exchange rates: ${(e as Error).message}`); }
  log(`Markets: ${list.map((q) => `${q.name} ${q.value ?? '-'} ${q.pct! > 0 ? '+' : ''}${q.pct}% (${q.by})`).join(' | ')} | ${money.length} exchange rates`);
  return [...list, ...money];
}
