import { abroad, BEFORE, clashes, implies, LEANING, NO_REASON, numbers, ofMine, otherToll, points, QUOTE, REASON, saidBy, sameThing } from '../../src/lib/explain';
import { tokens } from '../../src/lib/cluster';
import { placesIn } from '../../src/lib/geo';
import { sentences, wordCount } from '../../src/lib/text';
import type { Said, Story } from '../../src/types';
import { alike, meanings } from './meaning';
import type { State } from './state';
import type { Piece } from './ws';

/**
 * What the full text of the free reports adds to a card: why it matters, what came before, and the facts.
 * The short texts of the feeds often stop before they come to it. Every sentence is a paper's own, with its name and the way to it.
 */
export interface Deeper { why: Piece[]; before: Piece[]; facts: Piece[] }
type Known = NonNullable<Story['known']>;

/** "He told reporters", "the statement said": that is about the talking and not about the matter. */
const TALK = /\b(?:told (?:reporters|journalists|a news conference|\w+ News)|(?:press|news) (?:conference|release|briefing)|in an? (?:interview|email|e-mail|statement|post)|according to (?:the )?(?:website|page))\b/i;
/** What the paper does, what the picture shows, and what else there is to read. */
export const PAGE = /\b(?:never miss|preferred sources?|(?:see|try|read|check out|visit) our|your (?:gift|donation|inbox|support)|make sure you|this (?:article|story|report|page)|our (?:readers|team|newsletter|app)|sign(?:ed)? up|subscri\w+|cookies?|advertis\w+|copyright|all rights|contributed to this|reporting by|edited by|editing by|photograph\w*|pictured|image (?:credit|source)|getty|AFP via|Associated Press (?:writer|journalist)s?|correspondents?|follow (?:us|him|her|them)|download)\b/i;
/** Street and house: the address of the paper. */
const ADDRESS = /\b(?:Ltd|Limited|Inc)\b.*\b(?:House|Road|Street|Lane|Avenue)\b|\b(?:has|have) (?:previously|earlier) (?:examined|reported|covered|looked at)\b/;
const room = (s: string, most = 34) => wordCount(s) <= most && wordCount(s) >= 8;

/** The sentences that may be used, the likeliest ones first. How near they are to the news is measured afterwards. */
export function deeperIn(s: Story, list: Piece[]): Deeper {
  const shown = `${s.headline}. ${s.summary}`, again = saidBy(shown, s.headline);
  const good = list.filter((p) => p.outlet !== 'Wikipedia' && room(p.s) && !QUOTE.test(p.s) && !TALK.test(p.s) && !PAGE.test(p.s) && !ADDRESS.test(p.s) && !LEANING.test(p.s) && !ofMine(p.s) && !again(p.s) && !clashes(p.s, shown));
  const best = (score: (p: Piece) => number, least: number, most: number) => good.map((p) => ({ p, n: score(p) })).filter((x) => x.n >= least).sort((a, b) => b.n - a.n || a.p.at - b.p.at).slice(0, most).map((x) => x.p);
  return {
    // What follows from the news, and not one more fact about it.
    why: s.known?.why ? [] : best((p) => ((implies(p.s) > 1 && !abroad(p.s, s.countries) && !NO_REASON.test(p.s)) || p.sign === 'why' ? points(p.s, REASON) + (p.sign === 'why' ? 9 : 0) : 0), 3, 12),
    before: (s.known?.context?.length ?? 0) > 1 ? [] : best((p) => points(p.s, BEFORE) + (p.sign === 'before' ? 9 : 0), 3, 10),
    facts: (s.known?.facts?.length ?? 0) > 1 ? [] : best((p) => (otherToll(p.s, shown) || abroad(p.s, s.countries) ? 0 : numbers(p.s) + (p.sign === 'facts' ? 9 : 0)), 2, 10),
  };
}
export const textsOf = (d: Deeper) => [...d.why, ...d.before, ...d.facts].map((p) => p.s);

/** Takes the sentences that speak of this very news and say something that no other page of the card says. */
export function pickDeeper(s: Story, d: Deeper, v: Float32Array[], event: Float32Array, others: string[] = []): Pick<Known, 'why' | 'context' | 'facts'> {
  const used = [...others, ...s.points.map((x) => x.replace(/^[^:]{2,40}: /, '')), ...[...(s.known?.context ?? []), ...(s.known?.facts ?? []), ...(s.known?.why ? [s.known.why] : [])].flatMap((x) => sentences(x.text))], vec = new Map<Piece, Float32Array>();
  [...d.why, ...d.before, ...d.facts].forEach((p, i) => { if (v[i]) vec.set(p, v[i]); });
  const said = (p: Piece): Said => ({ text: p.s, by: p.outlet, url: p.url });
  const core = themes(`${s.headline} ${s.summary}`);
  const take = (list: Piece[], least: number, more: (p: Piece) => number): Piece | undefined => {
    let best: Piece | undefined, top = -Infinity;
    for (const p of list) {
      const x = vec.get(p), near = x ? alike(x, event) : 0;
      if (near < (p.sign ? least - 0.16 : least) || near > 0.9 || (!p.sign && near < 0.42 && !tokens(p.s).some((t) => core.has(t))) || used.some((u) => u === p.s || sameThing(u, p.s))) continue;
      const n = near + more(p) - wordCount(p.s) * 0.003 - Math.max(0, p.at - 14) * 0.004;
      if (n > top) { top = n; best = p; }
    }
    if (best) used.push(best.s);
    return best;
  };
  const why = take(d.why, 0.37, (p) => Math.min(8, points(p.s, REASON)) * 0.04 + (p.sign === 'why' ? 0.3 : 0));
  const before = take(d.before, 0.36, (p) => Math.min(5, points(p.s, BEFORE)) * 0.04 + (p.sign === 'before' ? 0.2 : 0));
  const facts: Piece[] = [];
  for (let i = s.known?.facts?.length ?? 0; i < 3; i++) { const f = take(d.facts, 0.36, (p) => numbers(p.s) * 0.04); if (!f) break; facts.push(f); }
  return { ...(why ? { why: said(why) } : {}), ...(before ? { context: [said(before)] } : {}), ...(facts.length ? { facts: facts.map(said) } : {}) };
}
/** Puts what was found next to what the short texts said. */
export function withDeeper(known: Story['known'], more: Pick<Known, 'why' | 'context' | 'facts'>): Story['known'] {
  // A newer short text may say by now what the full text said an hour ago.
  const have = [...(known?.context ?? []), ...(known?.facts ?? []), ...(known?.why ? [known.why] : [])].flatMap((x) => sentences(x.text)), fresh = (x: Said) => !have.some((h) => h === x.text || sameThing(h, x.text));
  const why = !known?.why && more.why && fresh(more.why) ? more.why : undefined, context = (known?.context?.length ?? 0) < 2 ? (more.context ?? []).filter(fresh) : [], facts = (known?.facts?.length ?? 0) < 2 ? (more.facts ?? []).filter(fresh) : [];
  const k: Known = { ...known, ...(why ? { why } : {}), ...(context.length ? { context: [...(known?.context ?? []), ...context] } : {}), ...(facts.length ? { facts: [...(known?.facts ?? []), ...facts].slice(0, 3) } : {}) };
  return Object.keys(k).length ? k : known;
}

const DAY = 24 * 3.6e6;
/**
 * A report can tell of many things at once, and then one of its facts belongs to another story. What has next to nothing to do with the
 * news, neither in its meaning nor in its words, goes. Each sentence is measured once.
 */
export const fitKey = (s: Pick<Story, 'id'>, x: { text: string }) => `${s.id}|4|${x.text.slice(0, 90)}`;
const ANY = new Set('report say said people year new day week month offici govern countri nation world accord number first last case total tally death die dead kill polic time also state public two three one local includ expect million billion percent cent group member part area take make get need work plan'.split(' '));
/** Two sentences about Denmark look alike even when one is about the flu and the other about fireworks. Without the names of countries they do not. */
const placeless = (t: string) => t.replace(/\p{Lu}[\p{L}'’-]+/gu, (w) => (/^(?:Trump|Putin|Zelensk|Netanyahu|Modi|Macron|Starmer|Carney)/.test(w) || !placesIn(w).length ? w : ' ')).replace(/\s+/g, ' ');
/** What a story is about, without its country and without the words of every report. A paper with one page for all the news of Denmark has the flu on it, and also the fireworks. */
const themes = (t: string) => new Set(tokens(placeless(t)).filter((x) => !ANY.has(x)));
export async function dropStrangers(stories: Story[], state: State, at: number, log: (s: string) => void): Promise<void> {
  const fits = (state.fits ??= {}), key = fitKey, said = (s: Story) => [s.known?.why, ...(s.known?.context ?? []), ...(s.known?.facts ?? [])].filter((x): x is Said => !!x && x.by !== 'Wikipedia');
  const all = stories.flatMap((s) => said(s).map((x) => ({ s, x, k: key(s, x) }))), need = all.filter((y) => !fits[y.k]);
  const v = need.length ? await meanings(need.flatMap(({ s, x }) => { const own = `${s.headline}. ${s.summary.slice(0, 220)}`; return [own, x.text, placeless(own), placeless(x.text)]; }), log) : undefined;
  if (v) need.forEach(({ s, x, k }, i) => { const cover = new Set(tokens(`${s.headline} ${s.summary}`)), near = alike(v[i * 4], v[i * 4 + 1]), bare = alike(v[i * 4 + 2], v[i * 4 + 3]), mine = [...new Set(tokens(x.text))], words = mine.filter((t) => cover.has(t)).length, core = themes(`${s.headline} ${s.summary}`); // What means the same as the cover is no fact beside it.
    fits[k] = { at, ok: near >= (x === s.known?.why ? 0.3 : 0.15) && (near >= 0.17 || words > 1) && ((near >= 0.36 && (x !== s.known?.why || near > 0.45 || bare > 0.25)) || mine.some((t) => core.has(t))) && near < 0.72, near }; });
  for (const s of stories) {
    if (!s.known) continue;
    const ok = (x: Said) => { const f = fits[key(s, x)]; if (f) f.at = at; return f?.ok !== false; };
    const why = s.known.why && ok(s.known.why) ? s.known.why : undefined, context = (s.known.context ?? []).filter(ok), facts = (s.known.facts ?? []).filter(ok);
    if (why || context.length || facts.length) s.known = { ...(why ? { why } : {}), ...(context.length ? { context } : {}), ...(facts.length ? { facts } : {}) }; else delete s.known;
  }
  for (const [k, x] of Object.entries(fits)) if (at - x.at > 3 * DAY) delete fits[k];
  log(`Facts that belong to another story, or say the news once more: ${all.filter((y) => fits[y.k]?.ok === false).length} of ${all.length}, ${need.length} new`);
}
