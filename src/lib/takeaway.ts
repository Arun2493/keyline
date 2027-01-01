import { tokens } from './cluster';
import { sentences, wordCount } from './text';

/** The key takeaway of an editorial or a magazine piece: the sentence that says best what its author wants us to remember. */

/** How authors say what they want: a demand, a lesson, an answer, a conclusion. */
const CLAIMS: [RegExp, number][] = [
  [/\b(must|should|ought to|needs? to|ha(s|ve) to|it(’|')?s time|it is time|(can(no|’|')t|cannot) afford|can no longer|had better|the least [\w ]{2,20}can do|(it is|it’s|has become|have become|are|is) (urgent|essential|vital|crucial|imperative|necessary|overdue))\b/i, 1],
  [/\b(the|one|its|their|our|this) (real |main |key |true |big |bigg?est |greatest |central |wider |hard |simple |first |only |core |most \w+ )?(lesson|answer|solution|challenge|question|choice|danger|risk|problem|truth|reality|point|test|task|goal|priority|mistake|reason|message|cost|price|opportunity|threat|paradox|irony|trouble|conclusion|way forward|stakes?) (is|are|was|were|lies?|remains?|will|may|now)\b/i, 1],
  [/\bwould (be (a |an |the )?(good|great|wise|better|best|wrong|foolish|mistake|enough|disaster|step)|help|allow|make|mean|give|leave)\b/i, 0.85],
  [/\b(in short|ultimately|in the end|above all|in other words|what matters|that is why|the (only|best|surest) way|no longer|rather than|not (just|only|because)|depends? on|deserves?|demands?|requires?|responsibility)\b/i, 0.7],
  [/\b(could|may|might|will|would|risks?|threatens?|means|shows?|proves?|suggests?|helps?|because|despite|although|even if|unless|more than|less than|too (much|many|few|little))\b/i, 0.4],
];
/** Lines that stand on every page and say nothing about the piece. */
const FRAME = /^an? (?:[\w-]+ )?interview with\b|\binterviewer:|\b(subscri(be|bers?|ption)|sign(ed)? up|log ?in|newsletter|cookies?|copyright|all rights reserved|read more|click here|follow us|whatsapp|advert(isement)?|e-?mail (us|address)|views? expressed|(this|the) (article|essay|piece|column|excerpt|commentary|op-ed|report) (was|is|has|first|originally|appear)|originally (published|appeared)|republish|is (a|an|the) ([\w-]+ ){0,6}(fellow|professor|columnist|writer|journalist|editor|author|lecturer|correspondent|director|analyst|reporter|researcher)\b|the (author|writer) (is|was|of|has)|getty images|photo(graph)? by|illustration by|support our|donat(e|ion))\b|https?:|www\.|@\w/i;
const SPOKEN = /\b(said|says|told|asked|asks|added|adds|explained|recalled|according to|he|she) \b|[“"][^“”"]{30,400}[”"]/i;
const OPENER = /^(but|and|yet|so|still|also|indeed|instead|however|thus|therefore|hence|moreover|furthermore|meanwhile|in short|in other words|ultimately|in the end|above all|of course|after all|clearly|lastly|finally|in conclusion|to conclude|in sum|in summary|all in all|firstly|secondly|thirdly|for (example|instance)|in fact|then),? +(?=\S)/i;
/** Begins with a word that points back to something we do not show. "It is time to act" points nowhere. */
const POINTS_BACK = /^(this|that|these|those|they|he|she|his|her|their|its|such|both|neither|one of (them|these)|here|then|there(?! (is|are|will|must|should|can|may)\b)|it(?! (is|was|would|will|may|takes|remains|has become)\b))\b/i;

/** "She has been following horses for years" helps nobody who has not read who she is. */
const WHO = /\b(he|she|they|him|her|them|his)\b/i, NAMED = /\S\s\p{Lu}[\p{L}’'-]{2,}/u;
/** Promises something that comes in the next lines: "There are three reasons." */
const PROMISE = /\b(two|three|four|five|six|several|a few|the following) ([\w-]+ ){0,2}(challenges|reasons|ways|things|questions|lessons|points|factors|steps|problems|options|scenarios|possibilities|issues)\b|\b(here (is|are)|let us|let’s|let's|consider|take|as follows)\b/i;
/** A quotation begins like a sentence, so "But the lesson is…" becomes "The lesson is…". */
export const cleanStart = (s: string) => { const t = s.trim().replace(OPENER, ''); return t.charAt(0).toUpperCase() + t.slice(1); };

/** Can this sentence stand alone, for somebody who has only seen the headline? */
export function standsAlone(s: string, least = 7, most = 34): boolean {
  const n = wordCount(s);
  return n >= least && n <= most && /^["“‘']?[\p{Lu}\d]/u.test(s) && /[.!]["”’']?$/.test(s) && !/\.\.\.|…|[[\]{}|<>]/.test(s) && !FRAME.test(s) && (s.match(/[“”"]/g)?.length ?? 0) % 2 === 0;
}

/** How much a sentence sounds like the point of a piece, from 0 to about 1. What it is about is weighed elsewhere. */
export function claimOf(s: string): number {
  const n = wordCount(s), claim = CLAIMS.find(([re]) => re.test(s))?.[1] ?? 0;
  return claim + (n >= 10 && n <= 26 ? 0.15 : n > 30 ? -0.15 : 0) - (SPOKEN.test(s) ? 0.55 : 0) - (POINTS_BACK.test(s) ? 0.6 : 0) - (/\b(I|my|me|I’m|I've|I’ve)\b/.test(s) ? 0.3 : 0) - (/\?/.test(s) ? 0.5 : 0) - ((s.match(/\d/g)?.length ?? 0) > 6 ? 0.25 : 0)
    - (WHO.test(s) && !NAMED.test(s) ? 0.35 : 0) - (PROMISE.test(s) ? 0.45 : 0) - (/\bhowever\b|\bthis (line|view|account|approach|way|case|law|move|idea)\b/i.test(s) ? 0.2 : 0) - (/^On (January|February|March|April|May|June|July|August|September|October|November|December|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\b/.test(s) ? 0.3 : 0);
}

/**
 * The sentences of a text as somebody would quote them. One that points back, such as "These are one problem", takes the sentence
 * before it along, and so does a very short one: "Trust can be won by those who do not deserve it. Trustworthiness cannot."
 */
export function quotable(list: string[], most = 40): { text: string; at: number; whole: number }[] {
  return list.flatMap((s, i) => {
    // Nobody quotes a sentence of this length.
    if (s.length > 700) return [];
    const bare = cleanStart(s), before = list[i - 1], leans = POINTS_BACK.test(bare) || wordCount(bare) < 5;
    if (!leans) return [{ text: s, at: i, whole: claimOf(bare) }];
    const both = before ? `${before} ${s}` : '';
    if (!before || wordCount(both) > most || POINTS_BACK.test(cleanStart(before))) return [{ text: s, at: i, whole: claimOf(bare) }];
    // The second sentence carries the point, the first one only says what it is about.
    return [{ text: both, at: i, whole: Math.max(claimOf(bare) + (POINTS_BACK.test(bare) ? 0.6 : 0), claimOf(cleanStart(before))) + 0.12 }];
  });
}

/** The main point as the lines under the headline tell it. They come from the editors, so one of them nearly always holds it. */
export function pointIn(summary: string, headline: string): string {
  const head = new Set(tokens(headline)), list = sentences(summary);
  let best = '', most = -Infinity;
  for (const { text, at, whole } of quotable(list)) {
    const t = tokens(text), shared = t.filter((x) => head.has(x)).length;
    const points = whole + Math.min(0.45, shared * 0.15) - at * 0.06 - (t.length && shared / t.length > 0.75 ? 0.5 : 0) - (FRAME.test(text) ? 1 : 0) - (wordCount(text) < 6 ? 0.4 : 0);
    if (points > most) { best = text; most = points; }
  }
  return best;
}
/** How much of a sentence stands in another one already, from 0 to 1. */
export const partIn = (x: string, other: string): number => { const t = [...new Set(tokens(x))], m = new Set(tokens(other)); return t.length > 3 ? t.filter((w) => m.has(w)).length / t.length : 0; };
/** The rest of the summary, so that nothing stands on the card twice. */
export function without(summary: string, point: string): string {
  const bare = (x: string) => x.toLowerCase().replace(/[^\p{L}\d]/gu, ''), mine = new Set([bare(cleanStart(point)), ...sentences(point).map((x) => bare(cleanStart(x)))]);
  // "Lastly, no one believes that … the U.S.A." stands above, and below it the same sentence, which its site has cut off.
  return sentences(summary).filter((x) => !mine.has(bare(cleanStart(x))) && partIn(x, point) < 0.66).join(' ');
}
