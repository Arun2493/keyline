import type { FactCheck, Region } from '../types';
import type { Doc } from './cluster';
import { REGIONS } from './geo';
import { guessTopic } from './topics';
import { hash, sentences, shorten, wordCount } from './text';

/**
 * The rule that no part of the world is left out. `picked` is in order of importance. When a part of the world has fewer than
 * `least` stories, its strongest missing ones come in. When that makes the list longer than `most`, the weakest stories of the
 * fullest parts make room.
 */
export function coverWorld<T>(picked: T[], others: T[], partOf: (x: T) => Region | undefined, least: number, most: number): T[] {
  const list = [...picked];
  const has = new Set(list);
  const count = new Map<Region | undefined, number>();
  const plus = (r: Region | undefined, n: number) => count.set(r, (count.get(r) ?? 0) + n);
  for (const x of list) plus(partOf(x), 1);
  for (const { key } of REGIONS) {
    if ((count.get(key) ?? 0) >= least) continue;
    for (const x of others) {
      if (has.has(x) || partOf(x) !== key) continue;
      has.add(x);
      list.push(x);
      plus(key, 1);
      if (count.get(key)! >= least) break;
    }
  }
  for (let i = list.length - 1; i >= 0 && list.length > most; i--) {
    const r = partOf(list[i]);
    if ((count.get(r) ?? 0) <= least) continue;
    list.splice(i, 1);
    plus(r, -1);
  }
  return list;
}

/**
 * The rule that no single outlet carries the edition. At most one story in five may rest on one outlet alone, and no outlet may be
 * the only voice behind more than two. Stories that several outlets report take their places. A part of the world that would
 * fall below `least` keeps its stories, because sometimes only one outlet is there.
 */
export function spreadOut<T>(picked: T[], others: T[], of: (x: T) => { outlets: number; outlet: string; part?: Region }, least: number): T[] {
  const has = new Set(picked), want = picked.length;
  const spare = others.filter((x) => !has.has(x) && of(x).outlets > 1);
  const rich = picked.filter((x) => of(x).outlets > 1).length;
  // Where few stories have more than one outlet, single ones may fill the gap.
  const most = Math.max(Math.ceil(want * 0.2), want - rich - spare.length);
  const inPart = new Map<Region | undefined, number>();
  for (const x of picked) inPart.set(of(x).part, (inPart.get(of(x).part) ?? 0) + 1);
  const alone = new Map<string, number>();
  let single = 0;
  const kept = picked.filter((x) => {
    const { outlets, outlet, part } = of(x);
    if (outlets > 1) return true;
    const needed = part !== undefined && inPart.get(part)! <= least;
    if (!needed && (single >= most || (alone.get(outlet) ?? 0) >= 2)) { inPart.set(part, inPart.get(part)! - 1); return false; }
    single++;
    alone.set(outlet, (alone.get(outlet) ?? 0) + 1);
    return true;
  });
  return [...kept, ...spare.slice(0, want - kept.length)];
}

const VERDICTS: [FactCheck['verdict'], RegExp][] = [
  ['Made with AI', /\bAI[- ](generated|made|created)|(made|created|generated) (with|by|using) (AI|artificial intelligence)|deepfake/i],
  ['Faked', /\b(fake|faked|doctored|altered|manipulated|fabricated|digitally (altered|edited|changed)|edited (video|photo|image|clip)|forged|bogus|impersonat\w+|scam)\b/i],
  ['Misleading', /\b(mislead(s|ing)|out of context|missing context|lacks context|old (video|photo|image|footage|clip)s?|unrelated|miscaption(ed)?|not from|wrongly (linked|shared)|half[- ]true|mostly false|exaggerat\w+|distort\w+)\b/i],
  ['No proof', /\b(no (evidence|proof|record|sign)|unproven|unsupported|unsubstantiated|unfounded|unverified|baseless)\b/i],
  ['False', /\b(false(ly)?|not true|untrue|hoax|incorrect|wrong|debunk\w*|did(n['’]t| not)|does(n['’]t| not)|has(n['’]t| not)|have(n['’]t| not)|was(n['’]t| not)|is(n['’]t| not)|are(n['’]t| not)|won['’]t|can(['’]t|not)|never|pants on fire)\b|^no,/i],
  ['True', /\b(is|was|it's|it’s|rating:?|verdict:?) (mostly )?(true|correct|accurate|real|legit)\b|^yes,/i],
];
/** What a fact check found, read from its own words. Undefined when it does not say so clearly. */
export function verdictOf(text: string): FactCheck['verdict'] | undefined {
  return VERDICTS.find(([, re]) => re.test(text))?.[0];
}
/** A fact check in the words of the people who did it, for when no AI writes the edition. */
export function factFrom(d: Doc): FactCheck | null {
  const verdict = verdictOf(d.title) ?? verdictOf(d.summary.slice(0, 260));
  if (!verdict || wordCount(d.title) < 4 || wordCount(d.summary) < 8) return null;
  const summary = sentences(d.summary)[0]?.startsWith(d.title) ? sentences(d.summary).slice(1).join(' ') : d.summary;
  return { id: hash(d.url), claim: d.title, verdict, truth: shorten(summary, 45), topic: guessTopic(d.title, d.summary), outlet: d.outlet, country: d.country, url: d.url, publishedAt: new Date(d.published).toISOString() };
}
/** Goes round the groups and takes one from each, until all are empty. */
const round = <T>(groups: T[][]): T[] => Array.from({ length: Math.max(0, ...groups.map((g) => g.length)) }, (_, i) => groups.flatMap((g) => (i < g.length ? [g[i]] : []))).flat();
const groupBy = <T>(list: T[], key: (x: T) => string): T[][] => {
  const by = new Map<string, T[]>();
  for (const x of list) by.set(key(x), [...(by.get(key(x)) ?? []), x]);
  return [...by.values()];
};
/** Countries take turns, and so do the outlets of one country, newest first. So no country and no paper fills the top of a list. `first` leads its country. */
export function takeTurns<T extends { outlet: string; country: string; publishedAt: string }>(list: T[], perOutlet: number | ((outlet: string) => number), most: number, perCountry = Infinity, first = ''): T[] {
  const some = (outlet: string) => (typeof perOutlet === 'number' ? perOutlet : perOutlet(outlet));
  const newest = [...list].sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
  return round(groupBy(newest, (x) => x.country).map((l) => round(groupBy(l, (x) => x.outlet).sort((a, b) => Number(b[0].outlet === first) - Number(a[0].outlet === first)).map((o) => o.slice(0, some(o[0].outlet)))).slice(0, perCountry))).slice(0, most);
}
