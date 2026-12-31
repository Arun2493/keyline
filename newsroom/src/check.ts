/**
 * Nothing Claude writes goes into the app unchecked. These rules look for the usual ways a summary goes wrong:
 * a number no report mentions, a sentence copied from an outlet, a highlight that is not in the text, or text too long for the card.
 */
import { pickKeyline } from '../../src/lib/compose';
import { COUNTRIES } from '../../src/lib/geo';
import { tokens } from '../../src/lib/cluster';
import { wordCount } from '../../src/lib/text';
import { guessShow } from '../../src/lib/topics';
import { DRAWINGS } from '../../src/lib/scenes';
import type { Aid, Scene, Show, Topic, Word } from '../../src/types';

export interface RawStory {
  skip: boolean; topic: Topic; show: Show | null; countries: string[]; place: string; headline: string; summary: string; keyline: string; points: string[]; why: string;
  next: string | null; number: { value: string; label: string } | null;
  aid: Aid | null; words: Word[]; photos: string[]; scene: Scene;
  lookup: string[]; dates: { date: string; text: string }[];
}
export interface RawOpinion {
  skip: boolean; kind: 'Editorial' | 'Opinion' | 'Analysis' | 'Magazine'; topic: Topic; headline: string; summary: string; takeaway?: string; keyline: string; points: string[]; words: Word[]; scene?: Scene;
  other: { n: number; text: string } | null;
}

/** Small repairs that need no second try. */
export const tidy = (s: string | null | undefined): string =>
  (s ?? '')
    .replace(/\s+/g, ' ')
    .replace(/\s*—\s*|\s+[–-]{1,2}\s+/g, ', ')
    .replace(/!+/g, '.')
    .replace(/(^|[\s(“])"([^"]{1,200})"/g, '$1“$2”')
    .replace(/(\w)'(\w)/g, '$1’$2')
    .replace(/,\s*,/g, ',')
    .trim();
const noStop = (s: string) => s.replace(/[.\s]+$/, '');

const SMALL = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' ');
const TENS: Record<string, number> = { thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90, hundred: 100, dozen: 12, half: 50, quarter: 25, third: 33 };
const UNIT: Record<string, number> = {
  thousand: 1e3, k: 1e3, million: 1e6, m: 1e6, mn: 1e6, billion: 1e9, bn: 1e9, b: 1e9, trillion: 1e12, tn: 1e12, lakh: 1e5, crore: 1e7,
  mil: 1e3, millones: 1e6, millón: 1e6, millions: 1e6, milhões: 1e6, milioni: 1e6, millionen: 1e6, milliarden: 1e9, milliards: 1e9, '万': 1e4, '萬': 1e4, '亿': 1e8, '億': 1e8, '만': 1e4, '억': 1e8,
};
const asciiDigits = (s: string) => s.replace(/[\u0660-\u0669\u06f0-\u06f9\u0966-\u096f\u09e6-\u09ef\u0e50-\u0e59\u17e0-\u17e9\u1040-\u1049\uff10-\uff19]/g, (d) => String((d.charCodeAt(0) - (d >= '\uff10' ? 0xff10 : d < '\u0670' ? 0x660 : d < '\u0700' ? 0x6f0 : d < '\u0980' ? 0x966 : d < '\u0a00' ? 0x9e6 : d < '\u1000' ? 0xe50 : d < '\u1700' ? 0x1040 : 0x17e0))));

/** Every value a written number could stand for: "1.200" is 1.2 in London and 1200 in Madrid. */
function valuesIn(raw: string): { shown: string; values: number[] }[] {
  const out: { shown: string; values: number[] }[] = [];
  const s = asciiDigits(raw);
  for (const m of s.matchAll(/(\d[\d.,\u00a0\u202f']*\d|\d)\s?([\p{L}]+)?/gu)) {
    const n = m[1];
    const set = new Set<number>([+n.replace(/[^\d]/g, ''), +n.replace(/[,'\u00a0\u202f]/g, ''), +n.replace(/[.\u00a0\u202f']/g, '').replace(',', '.')].filter((x) => Number.isFinite(x)));
    const word = m[2] ?? '';
    const u = UNIT[word.toLowerCase()] ?? UNIT[word[0] ?? ''];
    out.push({ shown: m[1] + (u && UNIT[word.toLowerCase()] ? ` ${word}` : ''), values: u ? [...set, ...[...set].map((x) => x * u)] : [...set] });
  }
  return out;
}
const near = (a: number, b: number) => a === b || (Math.abs(a) >= 100 && Math.abs(a - b) <= Math.abs(b) * 0.006);

/** Numbers in `text` that appear in none of the reports. Days near the reports' dates and nearby years are fine. */
export function strangeNumbers(text: string, reports: string, dates: number[]): string[] {
  const known: number[] = valuesIn(reports).flatMap((x) => x.values);
  const w = reports.toLowerCase();
  SMALL.forEach((name, i) => { if (new RegExp(`\\b${name}\\b`).test(w)) known.push(i); });
  for (const [name, v] of Object.entries(TENS)) if (new RegExp(`\\b${name}`).test(w)) known.push(v);
  for (const t of dates) for (let d = -4; d <= 4; d++) {
    const x = new Date(t + d * 864e5);
    known.push(x.getUTCDate(), x.getUTCFullYear());
  }
  const bad: string[] = [];
  for (const { shown, values } of valuesIn(text)) {
    if (values.every((v) => v < 4)) continue;
    // With a unit, the full value has to match. "3 million" is not supported by a report that says 3.
    const big = values.filter((v) => v >= 1000);
    const test = / /.test(shown) && big.length ? big : values;
    if (!test.some((v) => known.some((k) => near(v, k)))) bad.push(shown);
  }
  return [...new Set(bad)];
}

const plainWords = (s: string) => s.toLowerCase().normalize('NFKC').replace(/['’]/g, '').match(/[\p{L}\p{N}]+/gu) ?? [];
/** The first run of `n` or more words taken straight from a report. */
export function copied(text: string, reports: string[], n = 9): string | undefined {
  const seen = new Set<string>();
  for (const r of reports) { const w = plainWords(r); for (let i = 0; i + n <= w.length; i++) seen.add(w.slice(i, i + n).join(' ')); }
  const w = plainWords(text);
  for (let i = 0; i + n <= w.length; i++) {
    const run = w.slice(i, i + n).join(' ');
    if (seen.has(run)) return run;
  }
  return undefined;
}

/** Makes sure the highlight is a real piece of the text. */
export function realKeyline(text: string, wanted: string): string {
  const k = noStop(tidy(wanted)).replace(/^[“"'‘]+|[”"'’]+$/g, '');
  const fits = (x: string) => wordCount(x) >= 3 && wordCount(x) <= 20;
  if (k && fits(k) && text.includes(k)) return k;
  const at = text.toLowerCase().indexOf(k.toLowerCase());
  if (k && fits(k) && at >= 0) return text.slice(at, at + k.length);
  return pickKeyline(text, new Map(tokens(text).map((t) => [t, 1] as const)));
}

const cleanWords = (words: Word[], text: string, max: number): Word[] => {
  const t = text.toLowerCase();
  const seen = new Set<string>();
  return (words ?? [])
    .map((w) => ({ term: noStop(tidy(w.term)), meaning: tidy(w.meaning) }))
    .filter((w) => w.term.length > 1 && wordCount(w.meaning) >= 3 && wordCount(w.meaning) <= 26 && !seen.has(w.term.toLowerCase()) && seen.add(w.term.toLowerCase()))
    .filter((w) => t.includes(w.term.toLowerCase()) || w.term.toLowerCase().split(/\s+/).every((p) => t.includes(p.slice(0, Math.max(4, p.length - 3)))))
    .map((w) => ({ term: w.term[0].toUpperCase() + w.term.slice(1), meaning: /[.!?]$/.test(w.meaning) ? w.meaning : `${w.meaning}.` }))
    .slice(0, max);
};

function cleanAid(aid: Aid | null, ok: (s: string) => boolean): Aid | undefined {
  if (!aid || !Array.isArray(aid.items)) return undefined;
  const title = noStop(tidy(aid.title));
  if (!title || title.length > 60) return undefined;
  if (aid.kind === 'steps') {
    const items = aid.items.map((i) => ({ when: noStop(tidy(i.when)), text: tidy(i.text) })).filter((i) => i.when && i.when.length <= 18 && i.text && wordCount(i.text) <= 20);
    return items.length >= 3 && items.length <= 6 && items.every((i) => ok(`${i.when} ${i.text}`)) ? { kind: 'steps', title, items: items.slice(0, 5) } : undefined;
  }
  if (aid.kind === 'sides') {
    const items = aid.items.map((i) => ({ who: noStop(tidy(i.who)), text: tidy(i.text) })).filter((i) => i.who && i.who.length <= 34 && wordCount(i.text) >= 3 && wordCount(i.text) <= 24);
    return items.length >= 2 && items.length <= 4 && items.every((i) => ok(i.text)) ? { kind: 'sides', title, items } : undefined;
  }
  if (aid.kind === 'bars') {
    const items = aid.items.map((i) => ({ label: noStop(tidy(i.label)), value: +i.value, shown: tidy(i.shown) })).filter((i) => i.label && i.label.length <= 34 && Number.isFinite(i.value) && i.value >= 0 && i.shown && i.shown.length <= 16);
    const top = Math.max(...items.map((i) => i.value));
    const note = tidy(aid.note);
    return items.length >= 2 && items.length <= 5 && top > 0 && items.every((i) => ok(i.shown)) ? { kind: 'bars', title, items, ...(note && wordCount(note) <= 18 ? { note } : {}) } : undefined;
  }
  return undefined;
}

const DAY = 864e5;
/** A real calendar day, from today up to about seven months ahead. */
export function stillToCome(date: string, dates: number[]): boolean {
  const t = /^\d{4}-\d\d-\d\d$/.test(date) ? Date.parse(`${date}T00:00:00Z`) : NaN;
  const today = Math.max(...dates);
  return Number.isFinite(t) && new Date(t).toISOString().slice(0, 10) === date && t > today - DAY && t < today + 220 * DAY;
}
/** The day of the month has to be in a report, or so near that a report can say "on Friday". */
export function dayIsKnown(date: string, reports: string, dates: number[]): boolean {
  const t = Date.parse(`${date}T00:00:00Z`);
  if (dates.some((d) => Math.abs(t - d) < 8 * DAY)) return true;
  return new RegExp(`(^|\\D)0?${new Date(t).getUTCDate()}(\\D|$)`).test(reports);
}

export interface Checked<T> { ok?: T; problems: string[] }
export type GoodStory = Omit<RawStory, 'skip' | 'show' | 'next' | 'number' | 'aid' | 'scene'> & { show?: Show; next?: string; number?: { value: string; label: string }; aid?: Aid; scene?: Scene };

/** `last` is true on the final try: then weak extras are dropped, and a weak core means no story. */
export function checkStory(raw: RawStory, reports: string[], dates: number[], last: boolean): Checked<GoodStory> {
  const all = reports.join('\n');
  const odd = (s: string) => strangeNumbers(s, all, dates);
  const must: string[] = [], soft: string[] = [];
  const headline = noStop(tidy(raw.headline)), summary = tidy(raw.summary);
  const n = wordCount(summary);
  if (wordCount(headline) < 3 || wordCount(headline) > 14 || headline.length > 100) must.push('The headline must have 4 to 10 words.');
  if (n < 28) must.push(`The summary has ${n} words. It needs 45 to 75.`);
  if (n > 92) must.push(`The summary has ${n} words. Cut it to 75 or fewer.`);
  const wrong = odd(`${headline}. ${summary}`);
  if (wrong.length) must.push(`These numbers in the headline or summary are in none of the reports: ${wrong.join(', ')}. Use only numbers from the reports.`);
  const taken = copied(summary, reports);
  if (taken) must.push(`This part is copied from a report: "${taken}". Say it in your own words.`);

  const points: string[] = [];
  for (const p of (raw.points ?? []).map(tidy).filter(Boolean)) {
    const bad = odd(p), copy = copied(p, reports);
    if (bad.length) soft.push(`This point has a number that is in none of the reports (${bad.join(', ')}): "${p}"`);
    else if (copy) soft.push(`This point is copied from a report: "${p}"`);
    else if (wordCount(p) > 34) soft.push(`This point is too long: "${p}"`);
    else if (wordCount(p) >= 4) points.push(/[.?]$/.test(p) ? p : `${p}.`);
  }
  let why = tidy(raw.why);
  if (wordCount(why) > 55) soft.push('The "why" is too long. Use at most 40 words.');
  if (odd(why).length) { soft.push(`The "why" has numbers that are in none of the reports: ${odd(why).join(', ')}.`); why = last ? '' : why; }
  let next: string | undefined = tidy(raw.next) || undefined;
  if (next && (odd(next).length || wordCount(next) > 36)) { soft.push(`The "next" line has a number that is in none of the reports, or is too long.`); next = undefined; }
  let number = raw.number ? { value: tidy(raw.number.value), label: noStop(tidy(raw.number.label)) } : undefined;
  if (number && (!/\d/.test(number.value) || number.value.length > 16 || wordCount(number.label) > 14 || odd(number.value).length)) { soft.push(`The number "${number.value}" is in none of the reports, or is too long.`); number = undefined; }

  if (must.length || (soft.length && !last)) return { problems: [...must, ...soft] };
  const text = `${headline} ${summary} ${points.join(' ')} ${why} ${next ?? ''}`;
  const countries = [...new Set((raw.countries ?? []).map((c) => c.trim().toUpperCase()).map((c) => (c === 'UK' ? 'GB' : c)))].filter((c) => COUNTRIES[c]).slice(0, 4);
  return {
    problems: soft,
    ok: {
      topic: raw.topic, ...(raw.topic === 'entertainment' ? { show: raw.show ?? guessShow(headline, summary) } : {}), countries, place: noStop(tidy(raw.place)).slice(0, 48), headline, summary, keyline: realKeyline(summary, raw.keyline),
      points: points.slice(0, 4), why, next, number, aid: cleanAid(raw.aid, (s) => !odd(s).length), words: cleanWords(raw.words, text, 3),
      photos: [...new Set((raw.photos ?? []).map((t) => t.replace(/[^\p{L}\p{N}\s'’.-]/gu, ' ').replace(/\s+/g, ' ').trim()).filter((t) => t.length > 2 && t.length < 70))].slice(0, 4),
      scene: DRAWINGS[raw.scene] ? raw.scene : undefined,
      lookup: [...new Set((raw.lookup ?? []).map((t) => t.trim()).filter((t) => t.length > 1 && t.length < 120 && !/[|#<>[\]{}]/.test(t)))].slice(0, 3),
      dates: (raw.dates ?? []).map((d) => ({ date: d.date, text: tidy(d.text) })).filter((d) => stillToCome(d.date, dates) && wordCount(d.text) >= 3 && wordCount(d.text) <= 20 && !odd(d.text).length && dayIsKnown(d.date, all, dates)).slice(0, 2),
    },
  };
}

/** The line on a photo. It may only say what the photo's own page says, and an old photo has to give its year. */
export function checkCaption(raw: string, page: string, taken: number | undefined, at: number): string | undefined {
  let t = noStop(tidy(raw));
  const n = wordCount(t), now = new Date(at).getUTCFullYear();
  if (n < 2 || n > 15 || t.length > 100 || strangeNumbers(t, `${page} ${taken ?? ''}`, []).length) t = '';
  if (!taken || taken > now) return t || undefined;
  // This year's photos need no year. An old one without it would look like news.
  if (taken < now && !t.includes(String(taken))) t = t ? `${t}, ${taken}` : `Archive photo, ${taken}`;
  return t || undefined;
}

export function checkOpinion(raw: RawOpinion, piece: string, dates: number[], last: boolean): Checked<Omit<RawOpinion, 'skip'>> {
  const must: string[] = [];
  const headline = noStop(tidy(raw.headline)), summary = tidy(raw.summary);
  const n = wordCount(summary);
  if (wordCount(headline) < 2 || wordCount(headline) > 17) must.push('The headline must have 3 to 12 words.');
  if (n < 20 || n > 88) must.push(`The summary has ${n} words. It needs 35 to 70.`);
  const wrong = strangeNumbers(`${headline}. ${summary}`, piece, dates);
  if (wrong.length) must.push(`These numbers are not in the piece: ${wrong.join(', ')}.`);
  const taken = copied(summary, [piece]);
  if (taken) must.push(`This part is copied: "${taken}". Say it in your own words.`);
  if (must.length) return { problems: must };
  const points = (raw.points ?? []).map(tidy).filter((p) => wordCount(p) >= 4 && wordCount(p) <= 30 && !strangeNumbers(p, piece, dates).length && !copied(p, [piece]));
  const main = tidy(raw.takeaway ?? ''), sound = wordCount(main) >= 5 && wordCount(main) <= 32 && !strangeNumbers(main, piece, dates).length && !copied(main, [piece]) && !summary.includes(main.replace(/[.!]$/, ''));
  return {
    problems: [],
    ok: {
      kind: raw.kind, topic: raw.topic, headline, summary, ...(sound ? { takeaway: main } : {}), keyline: realKeyline(summary, raw.keyline),
      points: points.slice(0, 3), words: cleanWords(raw.words, `${headline} ${summary} ${points.join(' ')}`, 2),
      ...(raw.scene && DRAWINGS[raw.scene] ? { scene: raw.scene } : {}),
      other: raw.other && wordCount(tidy(raw.other.text)) <= 34 ? { n: raw.other.n, text: tidy(raw.other.text) } : null,
    },
  };
}
