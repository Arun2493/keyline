import type { Said } from '../types';
import { Doc, tokens } from './cluster';
import { CAPTION, noPlace, sentences, wordCount } from './text';

/** Words that give a reason away: what may come of it, what changes, how rare it is. */
const REASON: [RegExp, number][] = [
  [/\b(could|may|might|would) (also |now |soon |further )?(prevent|lead|mean|force|make|push|cost|leave|trigger|spark|affect|hit|disrupt|reshape|change|end|open|allow|help|draw|deepen|worsen|raise|rise|fall|grow|spread|return|collapse|close|decide|delay|threaten|undermine|weaken|strengthen|become|bring|cause|limit|lose|face)\b/i, 3],
  [/\b(threaten(s|ing)|rais(e|es|ed|ing) (\w+ )?(concerns?|fears?|questions?|doubts?|hopes?|tensions?|pressure|the stakes)|fears? (of|that|over)|concerns? (that|over|about)|at (stake|risk)|in danger|\w+ means (that|the|an?|no|more|less|fewer|it|he|she|they|people|millions|thousands|some|many|most)|(paves?|paving) the way)\b/i, 3],
  [/\b(first (time|such|\w+) (since|in)|(biggest|largest|worst|deadliest|highest|lowest|longest|strongest|heaviest|most \w+) (\w+ ){0,4}(since|ever|on record|in (years|decades|history|the world|the country))|unprecedented|historic|turning point|landmark|major (step|blow|setback|test|shift))\b/i, 3],
  [/\b(requires?|will (not |now |soon )?(have to|no longer|be able to|force|cost|affect|decide|determine)|leav(e|es|ing) (\w+ ){0,4}(without|homeless|stranded)|accounts? for|accounting for|depends? on|relies on)\b/i, 2],
  [/\b(could|may|might|risks?|warn(s|ed|ing)?|pressure|crisis|shortages?|escalat\w+|setback|blow|impact|consequences?|expected to|likely to|worsen\w*|critical|crucial|key|criticism)\b/i, 1],
];
/** Words that tell what came before. */
const BEFORE: [RegExp, number][] = [
  [/\bsince (early |late |mid-?|the )?(\w+ )?(19|20)\d\d\b|\b(began|started|founded|formed|launched|signed|elected|introduced|established) (\w+ ){0,3}(in|on|after|last)\b|\b(\d+|two|three|four|five|six|seven|eight|nine|ten|\w+ty)[- ](year|month|week|decade)s?[- ](old|long|war|conflict|ago|campaign|siege)\b/i, 3],
  [/\b(the (day|week|month|year) before|(last|earlier this|the previous) (year|month|week|summer|winter|spring|autumn|season)|(years?|months?|weeks?) ago|decades?|for (years|months|decades)|has (long|been) |had (been|already|previously)|previously|formerly|(comes?|came|follow(s|ed)?) (as|after|amid|days|weeks|months|\w+ (days|weeks|months) after)|amid|in power)\b/i, 2],
  [/\b(after|already|again|still|second|third|latest|following)\b/i, 1],
];
const points = (s: string, list: [RegExp, number][]) => list.reduce((n, [re, p]) => n + (re.test(s) ? p : 0), 0);
/** Numbers are facts: how many, how much, when. */
const numbers = (s: string) => Math.min(3, s.match(/\d[\d,.]*/g)?.length ?? 0) + (/\b(killed|injured|wounded|arrested|dead|died|percent|per cent|million|billion|km|kilomet\w+|miles|hectares|votes?|according to|confirmed)\b|%|\$|€|£/i.test(s) ? 1 : 0);

const shared = (a: string, b: string) => {
  const A = new Set(tokens(a)), B = new Set(tokens(b));
  let n = 0;
  for (const t of A) if (B.has(t)) n++;
  return n / Math.max(1, Math.min(A.size, B.size));
};
/** A whole sentence that makes sense on its own. A question is not a fact. */
const whole = (s: string) => {
  const n = wordCount(s);
  return n >= 8 && n <= 36 && /[.!]["”’]?$/.test(s) && !/(\.\.\.|…)["”’]?$/.test(s) && !CAPTION.test(s) && (!/^(and|but|or|so|he|she|it|they|this|that|these|those|his|her|their|here|there|also)\b/i.test(s) || /^it('s| is| was) (the|an?)\b/i.test(s)) && !/https?:|\bwww\.|@|\b(click|subscribe|sign up|newsletter|read more|follow us|file photo|photo:|image:|getty|watch:|video:)\b/i.test(s) && (s.match(/["“”]/g)?.length ?? 0) % 2 === 0;
};

export interface Told { why?: Said; before?: Said; facts: Said[]; points: string[] }
/**
 * Sorts what the outlets write about a story into the reason, what came before, the facts, and what others add.
 * Nothing here is written by the app: every sentence is an outlet's own, with its name and the way to it.
 */
export function explain(docs: Doc[], lead: Doc, shown: string): Told {
  const all: { s: string; d: Doc }[] = [];
  const known = new Set<string>();
  for (const d of [...docs].sort((a, b) => a.depth - b.depth)) for (const x of sentences(d.summary)) {
    const s = noPlace(x).trim(), key = s.toLowerCase();
    if (!whole(s) || known.has(key) || shared(s, shown) > 0.6) continue;
    known.add(key);
    all.push({ s, d });
  }
  const used: string[] = [];
  const fresh = (s: string) => used.every((u) => shared(s, u) <= 0.5);
  const take = (score: (s: string) => number, least: number, ok: (d: Doc) => boolean = () => true): { s: string; d: Doc } | undefined => {
    let best: { s: string; d: Doc } | undefined, top = least - 0.001;
    for (const x of all) {
      if (!ok(x.d) || !fresh(x.s)) continue;
      const v = score(x.s);
      // Of two good ones, the outlet that puts the story higher wins.
      if (v > top + (best ? 0.2 : 0)) { top = v; best = x; }
    }
    if (best) used.push(best.s);
    return best;
  };
  const said = (x: { s: string; d: Doc } | undefined): Said | undefined => (x ? { text: x.s, by: x.d.outlet, url: x.d.url } : undefined);
  const why = said(take((s) => points(s, REASON), 2));
  const before = said(take((s) => points(s, BEFORE), 3));
  const facts: Said[] = [];
  for (let i = 0; i < 3; i++) { const f = said(take(numbers, 1)); if (f) facts.push(f); }
  // Then the voices that have not been heard yet, one sentence each.
  const heard = new Set([lead.outlet, why?.by, before?.by, ...facts.map((f) => f.by)]), more: string[] = [];
  for (let i = 0; i < 3; i++) { const x = take(() => 1, 1, (d) => !heard.has(d.outlet)); if (!x) break; heard.add(x.d.outlet); more.push(`${x.d.outlet}: ${x.s}`); }
  return { why, before, facts, points: more };
}
