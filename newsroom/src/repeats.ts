import { tokens } from '../../src/lib/cluster';
import { otherCount, sameThing } from '../../src/lib/explain';
import { even, sentences } from '../../src/lib/text';
import type { Said, Story } from '../../src/types';
import { alike, meanings } from './meaning';

const NUMBER: Record<string, string> = { two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9', ten: '10', eleven: '11', twelve: '12', eighteen: '18', twenty: '20' };
const ABOUT = /\b(?:more than|over|about|around|nearly|almost|some|at least|up to|roughly|approximately|as many as)\b/i, TOLL = /\b(?:kill(?:s|ed|ing)?|dead|died|dies|deaths?|injur(?:ed|ing)|wounded|claimed|lives)\b/i;
const MONTH = '(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\\.?', WHEN = new RegExp(`\\b${MONTH} \\d{1,2}\\b|\\b\\d{1,2}(?:st|nd|rd|th)? ${MONTH}(?![a-z])|\\b\\d{1,2}[:.]\\d\\d ?(?:[ap]\\.?m\\b|GMT|UTC|MST|EST|CET)?|\\b\\d{1,2} ?[ap]\\.?m\\b|, \\d{1,2},|\\b\\d{1,2}-year-old|\\b(?:19|20)\\d\\d\\b`, 'g');
/** The numbers of a sentence, those in words too. A day, a time, a year and the age of somebody are no numbers of the news. */
export const figures = (s: string) => [...s.replace(/(\d),(?=\d{3})/g, '$1').replace(/(\d)\.(\d+)(?= ?(?:percent|per cent|%|million|billion|trillion|m\b|bn\b|km|magnitude))/g, '$1p$2').replace(WHEN, ' ').replace(/(\d)p(\d)/g, '$1.$2').matchAll(/\d+(?:\.\d+)?/g)].map((m) => m[0]).concat((s.toLowerCase().match(/\b(?:two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|eighteen|twenty)\b/g) ?? []).map((w) => NUMBER[w]));
const wordsOf = (s: string) => new Set([...tokens(s.replace(/(\d),(?=\d{3})/g, '$1').replace(/programme/g, 'program').replace(/(\d)(m|km|mph|kg|ft)\b/g, '$1 $2').replace(/(\d)\.(\d)/g, '$1p$2')).filter((t) => !/^\d+$/.test(t)), ...figures(s).map((f) => `#${f}`)]);
const close = (f: string, g: string) => +f >= 20 && +g >= 20 && Math.abs(+f - +g) / Math.max(+f, +g) < 0.12;
/** "More than 1,000" is the same number as "1,098". */
const nearly = (a: string, b: string) => (ABOUT.test(a) || ABOUT.test(b)) && figures(a).some((f) => figures(b).some((g) => f !== g && close(f, g)));

type Kind = 'cover' | 'why' | 'wiki' | 'before' | 'fact' | 'other';
/** How much another page of the card may share with the cover. A reason and what came before speak of the news itself, so they may share more. */
const COVER: Record<Kind, number> = { cover: 9, wiki: 9, why: 0.845, before: 0.895, fact: 0.77, other: 0.775 };
/** Whether a sentence only says what the cover says. `near` is how close their meanings are, `part` how much of its words stand there. */
export function onCover(cover: string[], text: string, kind: Kind, near: number, part: number): boolean {
  if (cover.some((c) => c === text || (text.length > 40 && c.includes(text)) || (c.length > 40 && text.includes(c) && text.length < c.length * 1.3))) return true;
  if (kind !== 'wiki' && otherCount(cover.join(' '), text)) return true;
  const has = cover.flatMap(figures), mine = figures(text), about = ABOUT.test(text) || cover.some((c) => ABOUT.test(c)), fresh = mine.some((x) => !has.includes(x) && !(about && has.some((h) => close(h, x))));
  if (near * 0.55 + part >= COVER[kind] + (fresh && kind === 'fact' ? 0.12 : 0)) return true;
  // "Fell about 50 metres" and "plunged 50m down a slope": the same number, and no new one.
  return (kind === 'fact' || kind === 'other') && near >= 0.5 && !fresh && mine.some((x) => x.length > 1);
}
/** "Brent crude rose more than 4%" and "Oil prices rose by 5%" are two papers on one price. */
const PRICE = /\b(?:oil|crude|brent|gold|silver|copper|shares?|stocks?|futures|bitcoin|dollar|euro|yen|pound)\b[^.]{0,60}\b(?:r[io]se|rises|rising|risen|jump\w*|climb\w*|surg\w*|soar\w*|gain\w*|f[ae]ll|falls|falling|fallen|dropp?\w*|slid\w*|slump\w*|tumbl\w*|plung\w*|up|down)\b[^.]{0,40}?\d+(?:\.\d+)? ?(?:%|per ?cent)/i;
/** Whether two pages of a card say one thing. Here the words of the cover count little, because everything on the card shares them. */
export function sameSaid(a: string, b: string, from: Kind, to: Kind, near: number, part: number): boolean {
  if (a === b || (b.length > 40 && a.includes(b)) || (a.length > 40 && b.includes(a))) return true;
  if (from !== 'wiki' && otherCount(a, b)) return true;
  const total = near * 0.55 + part, A = figures(a), B = figures(b), same = B.filter((x) => A.includes(x));
  if (total >= (from === 'wiki' && to !== 'before' ? 0.64 : 0.615)) return true;
  // "Six people had been killed since Thursday" and "Russia has killed 6 civilians since December 30".
  if (same.length && TOLL.test(a) && TOLL.test(b) && total >= 0.5) return true;
  if (near >= 0.5 && same.some((x) => x.length > 1) && B.every((x) => A.includes(x))) return true;
  if (near >= 0.45 && PRICE.test(a) && PRICE.test(b)) return true;
  // "Around 7,500 peacekeepers from 45 countries" and "around 7,500 personnel": such a number is read once.
  if ((to === 'fact' || to === 'other') && near >= 0.4 && same.some((x) => +x >= 1100)) return true;
  // "Up to 80mph" and "more than 80mph": one storm.
  const speed = (t: string): string[] => t.match(/\d+(?= ?(?:mph|km\/h|kph|kmh|°C|°F|-?magnitude))/g) ?? [];
  if (speed(a).some((x) => speed(b).includes(x))) return true;
  return sameThing(a, b) && total >= 0.45;
}

/**
 * The pages of a card come from short texts, from full texts and from what an earlier hour has found, so two of them can say one thing.
 * At the end everything on a card is compared once more, in its words, its numbers and its meaning. What was said before goes.
 */
export async function sayOnce(stories: Story[], log: (s: string) => void): Promise<void> {
  const rows: { kind: Kind; text: string; x?: Said | string }[][] = stories.map((s) => [
    ...[s.headline, ...sentences(s.summary)].map((text) => ({ kind: 'cover' as const, text })),
    ...(s.known?.why ? [{ kind: 'why' as const, text: s.known.why.text, x: s.known.why }] : []),
    ...(s.known?.context ?? []).map((x) => ({ kind: (x.by === 'Wikipedia' ? 'wiki' : 'before') as Kind, text: x.text, x })),
    ...(s.known?.facts ?? []).map((x) => ({ kind: 'fact' as const, text: x.text, x })),
    ...s.points.map((x) => ({ kind: 'other' as const, text: x.replace(/^[^:]{2,40}: /, ''), x })),
  ]);
  const all = rows.flat(), v = await meanings(all.map((r) => r.text), log), seen = new Map<string, number>(), out: string[] = [];
  for (const r of rows) for (const t of new Set(r.flatMap((x) => [...wordsOf(x.text)]))) seen.set(t, (seen.get(t) ?? 0) + 1);
  const worth = (t: string) => Math.log(1 + stories.length / (seen.get(t) ?? 1)), sum = (S: Set<string>, w: (t: string) => number) => [...S].reduce((n, t) => n + w(t), 0);
  const broken: string[] = [];
  let i = 0, n = 0;
  stories.forEach((s, k) => {
    const mine = rows[k], at = i, cover = mine.flatMap((x, j) => (x.kind === 'cover' ? [j] : [])), front = new Set(cover.flatMap((j) => [...wordsOf(mine[j].text)])), kept: number[] = [], gone = new Set<Said | string>();
    i += mine.length;
    const near = (a: number, b: number) => (v ? alike(v[at + a], v[at + b]) : 0.5), light = (t: string) => worth(t) * (front.has(t) ? 0.35 : 1), texts = cover.map((j) => mine[j].text);
    mine.forEach((b, j) => {
      if (b.kind === 'cover') return;
      n++;
      // "The films made (£30.5m and £37.8m at the box office.": something got lost on the way.
      if ((b.text.match(/\(/g)?.length ?? 0) !== (b.text.match(/\)/g)?.length ?? 0) || !even(b.text)) { gone.add(b.x!); broken.push(b.text.slice(0, 130)); return; }
      const W = wordsOf(b.text), twin = (a: string) => (nearly(a, b.text) ? 3 : 0), all = Math.max(1, sum(W, worth));
      const said = onCover(texts, b.text, b.kind, Math.max(...cover.map((q) => near(q, j))), ([...W].reduce((m, t) => m + (front.has(t) ? worth(t) : 0), 0) + Math.max(...texts.map(twin))) / all) ? texts[0]
        : kept.map((q) => mine[q]).find((a, x) => { const A = wordsOf(a.text); return sameSaid(a.text, b.text, a.kind, b.kind, near(kept[x], j), ([...A].reduce((m, t) => m + (W.has(t) ? light(t) : 0), 0) + twin(a.text)) / Math.max(1, Math.min(sum(A, light), sum(W, light)))); })?.text;
      if (said === undefined) kept.push(j); else { gone.add(b.x!); out.push(`${b.kind}: "${b.text.slice(0, 130)}" after "${said.slice(0, 130)}"`); }
    });
    if (!gone.size) return;
    s.points = s.points.filter((x) => !gone.has(x));
    if (!s.known) return;
    const { why, context, facts } = s.known, c = context?.filter((x) => !gone.has(x)), f = facts?.filter((x) => !gone.has(x)), known = { ...(why && !gone.has(why) ? { why } : {}), ...(c?.length ? { context: c } : {}), ...(f?.length ? { facts: f } : {}) };
    if (Object.keys(known).length) s.known = known; else delete s.known;
  });
  log(`Said twice on one card, left out: ${out.length} of ${n}${out.length ? `. ${out.slice(0, 60).join(' | ')}` : ''}`);
  if (broken.length) log(`Left out because a bracket or a quotation mark is missing: ${broken.length}. ${broken.slice(0, 20).join(' | ')}`);
}
