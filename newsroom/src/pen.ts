import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tokens } from '../../src/lib/cluster';
import { reports } from '../../src/lib/compose';
import { COUNTRIES, countryName, placesIn } from '../../src/lib/geo';
import { hardWords } from '../../src/lib/glossary';
import { hash, sentences, shorten, tidyText, wordCount } from '../../src/lib/text';
import type { Question, Story } from '../../src/types';
import { Checker, openChecker } from './agrees';
import { calm } from './case';
import { Claude, inParallel, StopWriting } from './claude';
import { strangeNumbers, tidy } from './check';
import { settings } from './settings';

/**
 * Tells the news in our own words with a small free model that runs right here, like the voices. It gets nothing but the text that the
 * edition has chosen for a story, and it says the same in short and easy sentences. Then every text has to pass: a list of rules looks
 * for wrong numbers, names, days and offices, for words that got lost, such as "at least", and for copied sentences. A second small model
 * is asked about each sentence whether the news says this too. What does not pass leaves the story as it was, in the words of a paper.
 */
export interface Report { outlet: string; country: string; title: string; text: string; /** When it came out. */ on: number }
export interface Job { id: string; at: number; /** What the papers say, and how the story stands in the edition now. */ reports: Report[]; headline: string; summary: string; countries: string[] }
export interface Written { headline: string; summary: string }

const SYSTEM = `You write for a news app. People in every country read it, and many of them are still learning English. So you use short sentences and everyday words.

You get one short news text. Tell the same news in your own words.

headline: what happened, in 5 to 11 words, in the present tense. No full stop, no question and no colon. Write it like a normal sentence: only the first word and names begin with a capital letter.
summary: 2 to 4 short sentences, together about as long as the text. The first one says who did what, and where, and tells more than the headline.

Rules
1. Say what the text says and nothing else. Add no reason, no result, no feeling and nothing that you know or guess.
2. Names, numbers, dates and places stay exactly as they are. "At least 300" stays "at least 300", and "on or before 3 May" stays "on or before 3 May".
3. Keep the words that limit what is said, such as "nearly", "planned", "could", "not yet", "accused of", "alleged" or "imminent".
4. Keep who did it, whom it happened to, and who says so, for example "Cuba says" or "according to the police". A company and its owner are not the same.
5. Use other words and another order than the text. Never take more than five words in a row from it, except names.
6. Every sentence tells something new. A day stays with the thing that the text puts on it: when people searched on Friday after an avalanche, the avalanche was not on Friday. Never write "This happened on Friday".
7. Do not write "the text", "the report" or "the article".`;
const SCHEMA = { type: 'object', properties: { headline: { type: 'string', maxLength: 110 }, summary: { type: 'string', maxLength: 520 } }, required: ['headline', 'summary'], additionalProperties: false };
/** One invented example shows more than ten rules. */
const EXAMPLE = [
  { role: 'user', content: 'Floods sweep through Almora, killing 12 as dam bursts\nFlood waters tore through the port city of Almora late on Tuesday, killing at least 12 people and forcing nearly 3,000 from their homes, officials said. Mayor Ines Duarte blamed a dam that had been due for repairs since 2019, an accusation that its owner rejects.' },
  { role: 'assistant', content: JSON.stringify({ headline: 'At least 12 people die in a flood in Almora', summary: 'Late on Tuesday a flood hit Almora, a city with a port. Officials say that at least 12 people died and that nearly 3,000 had to leave their homes. Mayor Ines Duarte says a dam is to blame, because its repairs were due in 2019. The owner of the dam says this is not true.' }) },
];

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** "NBC News’ Andres Gutierrez has the latest details" stands below a film and tells nothing. */
const PROMO = /\b(?:News|correspondent|reporter|CNN|BBC|NBC|CBS|ABC|MSNBC|PBS|NPR|Sky|France 24|DW|Al Jazeera|Euronews)\b.{0,60}\b(?:has|have|with|reports?|brings?|explains?|takes? a (?:closer )?look|looks at|joins?)\b/;
export const ask = (j: Job) => `${j.headline}\n${told(j.summary)}`;

export interface Speed { read: number; readSpeed: number; wrote: number; writeSpeed: number }
interface Turn { role: string; content: string }
interface Answer { choices: { message: { content: string } }[]; timings?: Record<string, number> }
async function talk(server: string, messages: Turn[], more: object): Promise<Answer> {
  const res = await fetch(`${server}/v1/chat/completions`, { method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(240000), body: JSON.stringify({ messages, cache_prompt: true, chat_template_kwargs: { enable_thinking: false }, ...more }) });
  if (!res.ok) throw new Error(`The model answers ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return (await res.json()) as Answer;
}
/** "Godknow’s Igali" for a man called Godknows: the writer takes the end of some names for an ending. */
export const mend = (text: string, from: string) => text.replace(/\b(\p{Lu}[\p{L}-]{2,})['’]s\b/gu, (all, x: string) => (new RegExp(`\\b${x}s\\b`).test(from) && !new RegExp(`\\b${x}\\b`).test(from) ? `${x}s` : all));
/** A text that its site cut off: "its ruling on a legal challenge to…". The writer would guess how it goes on, so the sentence without an end goes. */
export const uncut = (t: string) => (/(?:…|\.\.\.)["”’)]*$/.test(t) ? sentences(t).slice(0, -1).join(' ') : t);
/** What the writer gets to read. */
/** "This post first appeared on ..." and "Get the best of it here" are no news either. */
const FOOT = /\b(?:first )?appeared (?:first )?on\b|^(?:this (?:post|article)|read|click|watch|sign up|subscribe|get (?:the|more|your))\b/i;
export const told = (t: string) => sentences(uncut(t)).filter((s, i) => !(i && ((wordCount(s) < 17 && PROMO.test(s)) || FOOT.test(s)))).join(' ');
/** One question to the model on this computer. */
/** "U.S and Israel" wants its last dot, 'Year in Help' the same quotes as everywhere, and a question its question mark. */
const dots = (t: string) => t.replace(/\b(U\.[SKN])(?![.\p{L}])/gu, '$1.').replace(/(^|[\s(])['‘](\p{Lu}[^'‘’“”]{2,60})['’](?=[\s.,;)]|$)/gu, '$1“$2”');
const asked = (t: string) => sentences(t).map((s) => (/^(?:can|could|do|does|did|is|are|was|were|will|would|should|have|has|what|why|how|who|where) (?:you|we|i|it|they|he|she|the|this|these|there)\b/i.test(s) && !/,/.test(s) ? s.replace(/\.$/, '?') : s)).join(' ');
/** The same for both writers: tidy signs, capitals for names only, a full stop at the end. */
function neat(w: Written, j: Job): Written {
  const from = `${j.headline} ${j.summary}`, summary = asked(mend(dots(tidy(w.summary)), from).replace(/([^.!?…"”’)])$/, '$1.'));
  return { headline: mend(calm(dots(tidy(w.headline)).replace(/[.\s]+$/, ''), `${j.summary} ${summary}`), from), summary };
}
export async function write(server: string, j: Job, more: Turn[] = []): Promise<Written & { speed?: Speed }> {
  const a = await talk(server, [{ role: 'system', content: SYSTEM }, ...EXAMPLE, { role: 'user', content: ask(j) }, ...more], { temperature: more.length ? 0.6 : 0.2, top_p: 0.9, max_tokens: 330, response_format: { type: 'json_schema', json_schema: { name: 'story', strict: true, schema: SCHEMA } } }), t = a.timings;
  return { ...neat(JSON.parse(a.choices[0].message.content) as Written, j), ...(t ? { speed: { read: t.prompt_n, readSpeed: t.prompt_per_second, wrote: t.predicted_n, writeSpeed: t.predicted_per_second } } : {}) };
}
/** The same question to Claude. It costs a little for every story. Its schema knows no lengths, and the rules look at those anyway. */
const PLAIN = { type: 'object', properties: { headline: { type: 'string' }, summary: { type: 'string' } }, required: ['headline', 'summary'], additionalProperties: false };
async function writeWith(claude: Claude, j: Job, more: Turn[]): Promise<Written> {
  const turns = [...EXAMPLE, { role: 'user', content: ask(j) }, ...more] as { role: 'user' | 'assistant'; content: string }[];
  return neat((await claude.ask<Written>({ system: `${SYSTEM}\n8. The story about the flood in Almora is an invented example. Take nothing from it.`, schema: PLAIN, effort: 'low', maxTokens: 2000 }, turns)).data, j);
}
const own = (w: Written): Turn => ({ role: 'assistant', content: JSON.stringify({ headline: w.headline, summary: w.summary }) });

const fold = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
/** Words with a capital letter that may stand anywhere. */
const USUAL = new Set([...DAYS, ...MONTHS, 'I', 'God', 'Internet', 'English', ...'The A An It He She They We In On At By For From After Before But And Or As With This That These Those There Their His Her Its Some Many Most More Several Both All Every Each No Not Only Now Then When While If Since Under Over During About Around Between Against Until Also However Meanwhile Officials Police People Experts Scientists Researchers Leaders Workers'.split(' ')].map(fold));
/** The same name in another form. */
const ALSO: [RegExp, string][] = [[/\b(?:US|U\.S\.|USA|America\w*|United States)\b/, 'US United States America American Americans'], [/\b(?:UK|U\.K\.|Britain|British|United Kingdom|England)\b/, 'UK United Kingdom Britain British'], [/\b(?:EU|European Union)\b/, 'EU European Union'], [/\b(?:UN|U\.N\.|United Nations)\b/, 'UN United Nations'], [/\b(?:UAE|Emirat\w*)\b/, 'UAE United Arab Emirates'], [/\b(?:DRC|DR Congo)\b/, 'Democratic Republic of Congo']];
/** Names that no report has. "Iranian" is fine where a report says Iran. */
export function strangeNames(text: string, given: string): string[] {
  const all = fold(`${given} ${ALSO.filter(([re]) => re.test(given)).map(([, x]) => x).join(' ')}`), words = new Set(all.match(/[\p{L}\p{N}]+/gu) ?? []), lands = Object.keys(COUNTRIES).map((c) => fold(countryName(c)));
  const known = (w: string) => {
    const x = fold(w);
    if (words.has(x) || USUAL.has(x) || x.length < 2) return true;
    // "EPA" for the Environmental Protection Agency.
    if (/^\p{Lu}{2,6}$/u.test(w) && new RegExp(`(?:^|[^\\p{L}])${[...w].map((c) => `${c}[\\p{L}-]+`).join('(?:\\s+(?:of|for|and|the|on|in))*\\s+')}`, 'u').test(given)) return true;
    const stem = x.slice(0, Math.max(4, x.length - 3));
    return x.length > 4 && [...words].some((y) => y.startsWith(stem) || (y.length > 3 && x.startsWith(y.slice(0, Math.max(4, y.length - 1)))));
  };
  const bad = new Set<string>();
  for (const s of sentences(text)) for (const m of s.matchAll(/\p{Lu}[\p{L}\p{N}’'-]*/gu)) {
    const parts = m[0].split(/[’'-]/).filter((x) => x.length > 1);
    // The first word of a sentence has a capital letter in any case.
    if (m.index === 0 && !lands.includes(fold(m[0]))) continue;
    if (parts.some((p) => !known(p))) bad.add(m[0]);
  }
  return [...bad];
}

const plain = (w: string) => w.toLowerCase().normalize('NFKC').replace(/['’]/g, '');
/** The first run of words that comes straight from the paper. Names, numbers and what somebody said have to stay as they are, so they do not count. */
export function taken(text: string, from: string, most: number): string | undefined {
  const seen: string[] = plain(from).match(/[\p{L}\p{N}]+/gu) ?? [], words = text.replace(/(?<=\p{L})['’](?=\p{L})/gu, ''), quoted = [...words.matchAll(/[“"][^”"]*[”"]/g)].map((m) => [m.index, m.index + m[0].length]), mine = [...words.matchAll(/[\p{L}\p{N}]+/gu)].map((m) => ({ w: m[0].toLowerCase(), counts: !/^[\p{Lu}\d]/u.test(m[0]) && !quoted.some(([a, b]) => m.index > a && m.index < b) }));
  for (let i = 0; i < mine.length; i++) for (let k = seen.indexOf(mine[i].w); k >= 0; k = seen.indexOf(mine[i].w, k + 1)) {
    let n = 0, c = 0;
    while (i + n < mine.length && mine[i + n].w === seen[k + n]) c += Number(mine[i + n++].counts);
    if (c >= most && n >= most + 2) return mine.slice(i, i + n).map((x) => x.w).join(' ');
  }
  return undefined;
}
const SMALL = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' ');
const MORE = 'at least|more than|over|above|upwards? of|no fewer than|a minimum of|in excess of|exceeding', LESS = 'about|around|some|roughly|approximately|an estimated|nearly|almost|close to|up to|as many as|as much as|under|below|less than|fewer than';
const COUNTED = new RegExp(`(?:\\b(${MORE}|${LESS})\\s+)?(?:[A-Z]{0,3}[$€£₹])?(?<![\\d.,\\p{L}])(\\d[\\d,]*(?:\\.\\d+)?|${SMALL.slice(2).join('|')})(?![\\d\\p{L}])`, 'giu');
/** What stands in front of each number: "at least 65", "nearly 3,000" or nothing. */
function limits(t: string): Map<number, Map<string, string>> {
  const out = new Map<number, Map<string, string>>();
  for (const m of t.matchAll(COUNTED)) {
    const n = SMALL.indexOf(m[2].toLowerCase()) > 0 ? SMALL.indexOf(m[2].toLowerCase()) : Number(m[2].replace(/,/g, '')), q = m[1]?.toLowerCase() ?? '';
    const by = out.get(n) ?? new Map<string, string>();
    by.set(!q ? '' : new RegExp(`^(?:${MORE})$`, 'i').test(q) ? 'more' : 'less', q);
    out.set(n, by);
  }
  return out;
}
/** When the paper is careful, we are careful too. First what the paper says, then what ours needs for it. */
const CAREFUL: [RegExp, RegExp][] = [
  [/\b(?:alleg\w*|accus\w*|suspect(?:s|ed|edly)?|charged with)\b/i, /\b(?:alleg\w*|accus\w*|suspect\w*|possibl[ey]|charge[sd]?|claim\w*|believ\w*|blam\w*|says?|said|according to)\b/i],
  [/\b(?:feared|presumed|believed|thought) (?:to|dead|missing|killed|trapped|drowned|lost)\b/i, /\b(?:fear\w*|presum\w*|believ\w*|thought|think\w*|probably|likely|may|might|could)\b/i],
  [/\bimminent(?:ly)?\b/i, /\b(?:imminent(?:ly)?|immediate(?:ly)?|soon|right now|at the moment|for now|at this time|yet)\b/i],
  [/\bblamed on\b/i, /\b(?:blam\w*|accus\w*|alleg\w*|suspect\w*|believ\w*)\b/i],
  [/\bunconfirmed\b/i, /\b(?:unconfirmed|not (?:yet )?(?:been )?confirmed|may|might|could)\b/i],
  [/\bon or (?:after|before)\b/i, /\bon or (?:after|before)\b|\b(?:since|from) (?:\d|\p{Lu})|\bor (?:later|earlier)\b/iu],
];
const OFFICE = 'CEO|chief executive|boss|chief|president|head|leader|owner|founder|coach|captain|minister|mayor|governor|ambassador|chair(?:man|woman|person)?|director|manager', TOP = 'CEO|chief executive|boss|chief|president|head|leader|chair(?:man|woman|person)?|director';
/** "Gucci CEO" where the paper speaks of the chief of the company that owns Gucci. */
function strangeOffices(text: string, from: string): string[] {
  return [...text.matchAll(new RegExp(`\\b(\\p{Lu}[\\p{L}-]{2,})(?:['’]s?)? (?:new |former |acting |deputy )?(${OFFICE})\\b`, 'gu'))].filter(([, name, office]) => {
    if (placesIn(name).length || USUAL.has(fold(name))) return false;
    const x = name.slice(0, 5), same = new RegExp(`^(?:${TOP})$`).test(office) ? TOP : office;
    return !new RegExp(`\\b${x}\\w*(?:['’]s?)?,? (?:[\\w-]+ ){0,3}(?:${same})\\b`, 'i').test(from) && !new RegExp(`\\b(?:${same})(?:,| of| for| at| in)?(?: officer)?(?:,| of| for| at| in)? (?:[\\w’'-]+ ){0,3}${x}\\w*(?!\\w|['’]s)`, 'i').test(from);
  }).map((m) => m[0]);
}
const DAY = DAYS.join('|'), TELLS = /\b(?:said|says|announced|told|reported|published|confirmed|stated|warned)\b/i;
/** The parts of a sentence, each up to the next "after" or "which". "Until Saturday" and "on Monday, ..." belong to the part beside them. */
function partsOf(s: string): string[] {
  const out: string[] = []; let from = 0;
  for (const m of s.matchAll(new RegExp(`[,;:–—]\\s|\\b(?:after|before|when|as|while|because|since|until|that|which|who|whose|where|amid|following)\\s(?!(?:last |late |early |next )?(?:${DAY})\\b)`, 'gi'))) { if (m.index > from) out.push(s.slice(from, m.index)); from = m.index; }
  out.push(s.slice(from));
  for (let i = 0; i < out.length - 1; i++) if (new RegExp(`^\\W*(?:late |early )?(?:on |last |this )?(?:${DAY})\\W*$`, 'i').test(out[i])) { out[i + 1] = out[i] + out[i + 1]; out.splice(i--, 1); }
  return out;
}
/** "Searched on Friday after an avalanche buried villages" does not say that the avalanche was on Friday. */
function strayDays(text: string, from: string): string[] {
  const stems = (x: string) => new Set((plain(x).match(/\p{L}{4,}/gu) ?? []).filter((w) => !new RegExp(`^(?:${DAY})$`, 'i').test(w)).map((w) => w.slice(0, 5))), share = (a: Set<string>, b: Set<string>) => [...a].filter((w) => b.has(w)).length, theirs = sentences(from).flatMap(partsOf), out: string[] = [];
  for (const s of sentences(text)) for (const part of partsOf(s)) for (const m of part.matchAll(new RegExp(`\\b(${DAY})\\b`, 'g'))) {
    const mine = stems(part), has = new RegExp(`\\b${m[1].slice(0, 3)}[a-z]*\\b`), on = theirs.filter((x) => has.test(x)), off = theirs.filter((x) => !has.test(x));
    if (!on.length) continue;
    // Our day stands beside what the paper tells without a day. Or only the telling was on that day.
    const moved = !on.some((x) => share(mine, stems(x))) && off.some((x) => share(mine, stems(x)) > 1), empty = /^\W*(?:this|it|that) (?:happened|took place|was)\b/i.test(part) && on.every((x) => TELLS.test(x));
    if (moved || empty) out.push(`The text does not say that this was on ${m[1]}: “${s}”`);
  }
  return [...new Set(out)];
}
const TOPS = /\b(highest|lowest|biggest|largest|worst|best|most|deadliest|strongest|longest|hottest|coldest|fastest)\b[^.]{0,60}?\b(?:this (?:decade|century|year|season)|in (?:an? |\w+ )?(?:decades?|years?|centur(?:y|ies))|on record|ever|since)\b/i;
/** What is wrong with a text. Nothing, when it may go out. `last`: a short headline may also be the one of the paper. */
const stems = (x: string) => [...new Set((x.toLowerCase().match(/[\p{L}\p{N}]{4,}/gu) ?? []).map((y) => y.slice(0, 5)))];
const share = (a: string, b: string) => { const x = stems(a), y = new Set(stems(b)); return x.length ? x.filter((w) => y.has(w)).length / x.length : 1; };
/** A reason without the sentences that only say once more what the story says. Nothing, when no reason is left. */
export function fresh(why: string, s: Pick<Story, 'headline' | 'summary'>): string {
  const all = sentences(why), left = all.filter((x) => share(x, `${s.headline} ${s.summary}`) <= 0.6);
  return !left.length || (left.length < all.length && (PRONOUN.test(left[0]) || wordCount(left.join(' ')) < 8)) ? '' : left.join(' ');
}
const WHY = `You write two lines for a news app. "why" stands below the title "Why it matters", and "next" below "What to watch". People in every country read it, and many of them are still learning English. So you use everyday words.

You get a story and what is known around it. In "why", say what the news changes, for whom, or what is at stake: lives, money, rights, prices, peace, a record, a next step.
Rules:
1. Use only what the notes say. Add no cause, effect, number, name or opinion of your own.
2. "why" has one or two short sentences, 10 to 32 words in all.
3. The reader has just read the story. Do not tell it again.
4. Say it in your own words. Never write "this matters because", "the notes" or "we".
5. Keep who says something: a claim stays a claim, and "may" stays "may".
6. When the notes give no real reason, "why" is an empty text. That is right for many stories.
7. "next" is one sentence of 7 to 22 words about one thing that is still to come: a vote, a court day, a meeting, a deadline, a start, a return. The notes or the story have to say that it will come, and when or under which condition. Name the date as they do, never only a day of the week. Leave it empty when nothing like that is there, which is so for most stories. A fear or a hope is not enough.`;
const REASON = { type: 'object', properties: { why: { type: 'string' }, next: { type: 'string' } }, required: ['why', 'next'], additionalProperties: false };
/** Something that is still to come, and when. A day of the week says too little, because the report can be some days old. */
function toCome(t: string, at: number): boolean {
  if (!/\b(?:will|to be|is set|are set|set to|due|plans? to|expected|scheduled|until|deadline|must|starts?|begins?|returns?|ends?)\b/i.test(t) || /\b(?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day\b/.test(t) || /\b(?:could|may|might|hopes?|fears?)\b/i.test(t)) return false;
  const dates = [...t.matchAll(new RegExp(`\\b(${MONTHS.map((m) => m.slice(0, 3)).join('|')})[a-z]*\\.? (\\d{1,2})\\b(?:, (\\d{4}))?|\\b(\\d{1,2}) (${MONTHS.map((m) => m.slice(0, 3)).join('|')})[a-z]*\\b(?: (\\d{4}))?`, 'g'))];
  return dates.every((m) => { const mo = MONTHS.findIndex((x) => x.startsWith(m[1] ?? m[5])), d = +(m[2] ?? m[4]), y = +(m[3] ?? m[6] ?? 0), now = new Date(at); let on = Date.UTC(y || now.getUTCFullYear(), mo, d, 23); if (!y && on < at - 200 * 864e5) on = Date.UTC(now.getUTCFullYear() + 1, mo, d, 23); return on >= at; });
}
/** How many of the first stories get a reason of our own. Each costs a little. */
const REASONS = 45;
/** "Why it matters" in our own words, for the first stories, made from what the reports and the background say. Only Claude does this. */
export async function reasons(stories: Story[], at: number, log: (s: string) => void, claude: Claude): Promise<void> {
  const file = join(settings.cache, 'reasons.json'), list = stories.filter((s) => !s.why).slice(0, REASONS), before = claude.usd, n = { set: 0, made: 0, none: 0, wrong: 0, next: 0 }, show: string[] = [];
  if (!list.length || claude.reasonStopped) return;
  let kept: Record<string, { at: number; why: string; next?: string }> = {};
  try { kept = JSON.parse(readFileSync(file, 'utf8')) as typeof kept; } catch { /* The first time. */ }
  const checker = await openChecker(log);
  if (!checker) return;
  const put = (s: Story, why: string) => { s.known = { ...s.known, why: { text: why, by: 'Keyline', url: s.sources[0]?.url ?? '' } }; n.set++; };
  await inParallel(list, 5, async (s) => {
    const k = s.known ?? {}, notes = [...(k.why ? [k.why.text] : []), ...s.points.map((p) => p.replace(/^[^:]{2,40}: /, '')), ...(k.context ?? []).map((x) => x.text), ...(k.facts ?? []).map((x) => x.text)].map((x) => told(x)).filter((x) => wordCount(x) > 5), key = hash(`3 ${s.headline}\n${notes.join('\n')}`), old = kept[key];
    if (wordCount(notes.join(' ')) < 25) return;
    const soon = (t?: string) => { if (t && !s.next && toCome(t, at)) { s.next = t; n.next++; } };
    if (old) { old.at = at; const why = old.why ? fresh(old.why, s) : ''; if (why) put(s, why); soon(old.next); return; }
    let next = '';
    const turns: { role: 'user' | 'assistant'; content: string }[] = [{ role: 'user', content: `The story:\n${s.headline}. ${s.summary}\n\nThe notes:\n${notes.map((x) => `- ${x}`).join('\n')}` }];
    try { for (let i = 0; i < 2; i++) {
      const { data } = await claude.ask<{ why: string; next: string }>({ system: WHY, schema: REASON, effort: 'low', maxTokens: 1500 }, turns);
      const raw = asked(mend(dots(tidy(data.why)), notes.join(' '))).trim();
      let why = raw ? fresh(raw, s) : '', all = `${notes.join(' ')} ${s.headline}. ${s.summary}`, place = s.countries.filter(Boolean).map(countryName).join(' '), count = wordCount(why), parts = sentences(why);
      const bad = !raw ? 'nothing to say' : !why ? 'tells the story again' : count < 7 || count > 40 ? `${count} words` : strangeNumbers(why, `${all} ${place}`, [at]).length || strangeNames(why, `${all} ${place}`).length ? 'a strange number or name' : share(why, `${s.headline} ${s.summary}`) > 0.7 ? 'tells the story again' : (k.context ?? []).some((x) => share(why, x.text) > 0.85) ? 'says what the context says' : /\b(?:we|our|notes?|this matters)\b/i.test(why) ? 'speaks of itself' : taken(why, notes.join(' '), 9) ? 'copied' : '';
      // The first answer that holds is taken.
      const to = next ? '' : asked(mend(dots(tidy(data.next)), notes.join(' '))).trim(), long = wordCount(to);
      if (to && long > 5 && long < 28 && sentences(to).length === 1 && toCome(to, at) && !strangeNumbers(to, `${all} ${place}`, [at]).length && !strangeNames(to, `${all} ${place}`).length && share(to, why) < 0.7 && Math.max(...await Promise.all([all, ...notes].map(async (t) => (await checker.ask(t, [to]))[0]))) >= SURE) next = to;
      let low = 1, wrong: string[] = [];
      // The checker reads a short text best, so every sentence is held against each note and against the story.
      if (!bad) {
        const sure = await Promise.all(parts.map(async (x) => Math.max(...await Promise.all([all, ...notes, `${s.headline}. ${s.summary}`].map(async (t) => (await checker.ask(t, [x]))[0])))));
        const good = parts.filter((_, j) => sure[j] >= SURE);
        wrong = parts.filter((_, j) => sure[j] < SURE);
        // One wrong sentence can go, when the one that stays is a reason of its own.
        if (wrong.length && good.length && !PRONOUN.test(good[0]) && wordCount(good.join(' ')) >= 10) { why = good.join(' '); wrong = []; }
        low = Math.min(...sure.filter((x) => !(why.length && good.length && !wrong.length) || x >= SURE));
      }
      const ok = !bad && !wrong.length;
      if (!ok && raw && !i) { turns.push({ role: 'assistant', content: JSON.stringify({ why: raw, next: to }) }, { role: 'user', content: `${bad ? `This does not work: ${bad}.` : `The notes do not say exactly this: ${wrong.map((x) => `“${x}”`).join(' ')}`} Write it again, closer to what the notes really say. Draw no conclusions of your own. Answer with an empty text when nothing is left.` }); continue; }
      kept[key] = { at, why: ok ? why : '', ...(next ? { next } : {}) };
      soon(next);
      if (ok) { put(s, why); n.made++; } else if (!raw) n.none++; else n.wrong++;
      show.push(`${ok ? 'GOES ' : 'STAYS'} | ${s.headline} | ${raw || '-'} | ${bad || low.toFixed(2)}${i ? ' (second try)' : ''}${next ? `\nNEXT  | ${next}` : ''}`);
      break;
    } } catch (e) { if (!(e instanceof StopWriting)) log(`Why it matters: ${(e as Error).message}`); }
  });
  checker.stop();
  for (const [k, v] of Object.entries(kept)) if (at - v.at > 5 * 864e5) delete kept[k];
  writeFileSync(file, JSON.stringify(kept));
  log(`Why it matters: ${n.set} of ${list.length} stories in our own words, ${n.made} of them new. ${n.none} have no reason in their reports, ${n.wrong} were not good enough. ${n.next} say what comes next. $${(claude.usd - before).toFixed(4)}`);
  console.log(`::group::Why it matters\n${show.join('\n')}\n::endgroup::`);
}

const ASKS = `You make a short quiz for a news app. People in every country play it, and many of them are still learning English. So you use everyday words.

You get today's stories, each with a number. Make 7 questions, each about another story, easy to medium.
Rules:
1. Ask about the main thing of a story: who, where, what, how many. Somebody who read it knows the answer. Never ask about deaths, victims or crimes, and nothing that hurts people who lived through it.
2. "right" is the right answer, 1 to 5 words, taken from the story. "wrong" are two other answers of the same kind and length that sound possible and are clearly wrong. No jokes.
3. The question does not give the answer away, and it can be understood without the story: say which country or person it is about. 7 to 20 words, and it ends with a question mark. Do not write "today" or "the story".
4. "fact" is one full sentence of 8 to 20 words that holds the right answer. It says only what the story says.`;
const QUIZ = { type: 'object', properties: { questions: { type: 'array', items: { type: 'object', properties: { story: { type: 'integer' }, q: { type: 'string' }, right: { type: 'string' }, wrong: { type: 'array', items: { type: 'string' } }, fact: { type: 'string' } }, required: ['story', 'q', 'right', 'wrong', 'fact'], additionalProperties: false } } }, required: ['questions'], additionalProperties: false };
/** Five questions about the news. New ones come twice a day, so a game that somebody has started stays for a while. */
export async function quizOf(stories: Story[], at: number, log: (s: string) => void, claude?: Claude): Promise<Question[] | undefined> {
  const file = join(settings.cache, 'quiz.json'), part = `2 ${new Date(at).toISOString().slice(0, 10)} ${new Date(at).getUTCHours() < 12 ? 'a' : 'b'}`;
  let old: { part: string; at: number; list: Question[] } | undefined;
  try { old = JSON.parse(readFileSync(file, 'utf8')) as typeof old; } catch { /* The first time. */ }
  const had = old && at - old.at < 30 * 36e5 && old.list.length ? old.list : undefined;
  if (old?.part === part || !claude || claude.reasonStopped) return had;
  const list = stories.filter((s) => s.ours && s.outlets > 2 && !GRAVE.test(`${s.headline} ${s.summary}`)).slice(0, 16);
  if (list.length < 7) return had;
  const checker = await openChecker(log);
  if (!checker) return had;
  const out: Question[] = [], show: string[] = [];
  try {
    const { data } = await claude.ask<{ questions: { story: number; q: string; right: string; wrong: string[]; fact: string }[] }>({ system: ASKS, schema: QUIZ, effort: 'low', maxTokens: 4000 }, [{ role: 'user', content: list.map((s, i) => `${i + 1}. ${s.headline}. ${s.summary}`).join('\n') }]);
    for (const x of data.questions) {
      const s = list[x.story - 1], [q, right, fact, ...wrong] = [x.q, x.right, x.fact, ...x.wrong.slice(0, 2)].map((t) => dots(tidy(t))), text = s && `${s.headline}. ${s.summary}`, all = s && `${text} ${s.countries.map(countryName).join(' ')}`, same = (a: string) => fold(a).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
      const bad = !s ? 'no story' : out.some((o) => o.storyId === s.id) ? 'twice' : wrong.length < 2 || new Set([right, ...wrong].map(same)).size < 3 ? 'the answers' : !/\?$/.test(q) || wordCount(q) > 24 || [right, ...wrong].some((t) => t.length > 42) ? 'too long' : same(q).includes(same(right)) ? 'gives it away' : !stems(right).every((w) => stems(fact).includes(w)) || !(right.match(/\d[\d.,]*/g) ?? []).every((d) => fact.includes(d)) ? 'the fact has no answer'
        // A wrong answer that stands in the story can be right as well.
        : wrong.some((w) => same(all).includes(same(w))) ? 'a wrong answer stands in the story' : strangeNumbers(`${q} ${fact}`, all, [at]).length || strangeNames(`${q} ${fact}`, all).length ? 'a strange number or name' : GRAVE.test(`${q} ${right} ${wrong.join(' ')}`) ? 'sad' : '';
      const sure = bad ? 0 : (await checker.ask(text, [fact]))[0], ok = !bad && sure >= SURE;
      show.push(`${ok ? 'GOES ' : 'STAYS'} | ${q} | ${right} | ${wrong.join(' / ')} | ${fact} | ${bad || sure.toFixed(2)}`);
      if (!ok || out.length > 4) continue;
      // The right answer stands in another place each time.
      const place = parseInt(hash(`${part}${q}`).replace(/\D/g, '').slice(0, 6) || '1', 10) % 3, options = [...wrong]; options.splice(place, 0, right);
      out.push({ q, options, answer: place, why: /[.!?]$/.test(fact) ? fact : `${fact}.`, storyId: s.id });
    }
  } catch (e) { if (!(e instanceof StopWriting)) log(`Quiz: ${(e as Error).message}`); } finally { checker.stop(); }
  log(`Quiz: ${out.length} questions`);
  console.log(`::group::Quiz\n${show.join('\n')}\n::endgroup::`);
  if (out.length < 4) return had;
  writeFileSync(file, JSON.stringify({ part, at, list: out }));
  return out;
}
const GRAVE = /\b(?:kill\w*|dead|deadly|die[sd]?|death\w*|murder\w*|shot|shooting|wound\w*|injur\w*|victims?|abus\w*|rape\w*|massacre\w*|avalanche|attack\w*|strikes?|bomb\w*|missiles?|hostages?|assault\w*|suicid\w*|funeral\w*|mourn\w*)\b/i;

/** A sentence made of words that the ones before it have already used. */
function again(t: string): string | undefined {
  const big = (x: string) => [...new Set((x.toLowerCase().match(/[\p{L}\p{N}]{4,}/gu) ?? []).map((y) => y.slice(0, 5)))], seen: string[] = [];
  for (const s of sentences(t)) { const mine = big(s); if (seen.length && mine.length > 2 && !(s.match(/\d[\d.,]*\d|\d/g) ?? []).some((x) => !t.slice(0, t.indexOf(s)).includes(x)) && mine.filter((x) => seen.includes(x)).length / mine.length >= 0.75) return s; seen.push(...mine); }
  return undefined;
}
export function judge(w: Written, j: Job, last = false): string[] {
  const news = told(j.summary), from = `${j.headline}. ${news}`, all = `${from}\n${j.countries.filter(Boolean).map(countryName).join(' ')}`, text = `${w.headline}. ${w.summary}`, out: string[] = [], n = wordCount(w.summary), h = wordCount(w.headline), long = wordCount(news);
  if (h < 4 || h > 14 || w.headline.length > 100) out.push(`The headline has ${h} words. It needs 5 to 11.`);
  if (/[?:]/.test(w.headline)) out.push('The headline has a question mark or a colon.');
  if (n < Math.max(9, Math.min(24, long * 0.5))) out.push(`The summary is too short. It has ${n} words, and the text has ${long}.`);
  if (n > Math.max(34, (long + wordCount(j.headline)) * 1.3)) out.push(`The summary is too long. It has ${n} words, and the text has ${long}.`);
  const numbers = strangeNumbers(text, all, [j.at]);
  if (numbers.length) out.push(`These numbers do not stand in the text: ${numbers.join(', ')}.`);
  const names = strangeNames(text, all);
  if (names.length) out.push(`These names do not stand in the text: ${names.join(', ')}.`);
  const offices = strangeOffices(text, from);
  if (offices.length) out.push(`The text does not speak of a ${offices.join(' or a ')}.`);
  const days = [...new Set(text.match(new RegExp(`\\b(?:${[...DAYS, ...MONTHS.filter((m) => m !== 'May' && m !== 'March')].join('|')})\\b`, 'g')) ?? [])].filter((d) => !new RegExp(`\\b${d.slice(0, 3)}`, 'i').test(from));
  if (days.length) out.push(`The text does not speak of ${days.join(' or ')}.`);
  out.push(...strayDays(w.summary, news));
  // "Slightly down on 2025" does not say how it was in 2025.
  for (const m of text.matchAll(/\bin ((?:19|20)\d\d)\b/g)) if (new RegExp(`\\b(?:on|from|than|with|to|over) ${m[1]}\\b`).test(from) && !new RegExp(`\\b(?!(?:on|from|than|with|to|over)\\b)[\\p{L}]+,? (?:\\d{1,2},? )?${m[1]}\\b`, 'u').test(from)) out.push(`The text compares with ${m[1]}. It does not say that this was in ${m[1]}.`);
  // "At the highest level this decade" is a number, and "at the highest level" is praise.
  const top = TOPS.exec(from);
  if (top && new RegExp(`\\b${top[1]}\\b`, 'i').test(text) && !/\b(?:decades?|centur(?:y|ies)|years?|season|record|ever|since)\b/i.test(text)) out.push(`The text says "${top[0]}". Keep all of it.`);
  // "Born after January 1 2009" is not "born after 2009".
  for (const m of text.matchAll(/\b(?:after|before|since|until|by|from)\s((?:19|20)\d\d)\b/gi)) if (!new RegExp(`\\b(?:after|before|since|until|by|from|in|of|early|late|mid)[ -]${m[1]}\\b`, 'i').test(from) && new RegExp(`\\b(?:${MONTHS.map((x) => x.slice(0, 3)).join('|')})[a-z]*\\.?,? (?:\\d{1,2}(?:st|nd|rd|th)?,? )?${m[1]}\\b`, 'i').test(from)) out.push(`Give the whole date with ${m[1]}.`);
  const mine = limits(w.summary);
  for (const [x, by] of limits(news)) if (!by.has('') && mine.has(x) && ![...by.keys()].some((k) => mine.get(x)!.has(k))) out.push(`The text says "${[...by.values()][0]} ${x}".`);
  for (const [theirs, ours] of CAREFUL) { const m = theirs.exec(news); if (m && !ours.test(w.summary)) out.push(`Keep the word "${m[0]}" from the text. Without it the news is another one.`); }
  const own = taken(w.summary, from, 8);
  if (own) out.push(`This is copied from the text: "${own}". Say it in other words.`);
  // "Trump names Lee Zeldin as new UN ambassador": a short headline can often be said in one way only.
  if (!last && h > 9 && plain(w.headline) === plain(j.headline)) out.push('The headline is the one of the text. Say it in other words.');
  const big = (x: string) => plain(x).match(/[\p{L}\p{N}]{4,}/gu) ?? [], head = big(w.headline), first = big(sentences(w.summary)[0] ?? '');
  if (!last && first.length && first.every((x) => head.some((y) => y.slice(0, 5) === x.slice(0, 5)))) out.push('The first sentence only says the headline again. Tell more in it.');
  if (/\bthe (?:text|reports?|articles?|papers?|outlets?|sources?|news)\b/i.test(w.summary) && !/\b(?:text|reports?|articles?|papers?|outlets?|sources?|news)\b/i.test(from)) out.push('Do not speak of the text or the report.');
  if (/\bU\.[SKN](?![.\p{L}])/u.test(text)) out.push('Write U.S. with both dots.');
  // The paper asked its readers. We did not.
  if (/(?:^|[\s“])(?:[Ww]e|[Oo]ur|[Oo]urs|us)\b(?![^“]*”)/.test(w.summary)) out.push('Do not write "we", "our" or "us". Say who it is.');
  if (/\b(?:wrote|writes|reported|shared) this (?:news|story)\b|\b(?:list|guide|details?) .{0,40}\b(?:is|are) available\b|\bhere (?:is|are) (?:what|some|the)\b/i.test(w.summary)) out.push('Leave out the sentence that only speaks of the article or its list.');
  const twice = last ? undefined : again(w.summary);
  if (twice) out.push(`This sentence says nothing new: "${twice}". Leave it out.`);
  if (/^(?:he|she|it|they|this|these|those|his|her|their)\b/i.test(w.summary)) out.push('The first sentence has to say who or what it is about.');
  return out;
}

/** A sentence goes out when the checker is at least this sure that the news says it too. */
const SURE = 0.72, PRONOUN = /^(?:he|she|it|they|this|these|those|that|his|her|their|its|both|such|there)\b/i;
/** Writes one story, looks at it, and writes it once more when something is wrong. */
export async function tell(writer: string | Claude, j: Job, check: Checker['ask'], note?: (w: Written, bad: string[], sure: number[]) => void): Promise<{ w?: Written; low?: number; why?: string }> {
  let more: Turn[] = [], why = '';
  if (wordCount(told(j.summary)) < 9) return { why: 'The text was cut off.' };
  for (let i = 0; i < 2; i++) {
    const w = typeof writer === 'string' ? await write(writer, j, more) : await writeWith(writer, j, more), bad = judge(w, j, i > 0);
    let p: number[] = [];
    if (!bad.length) {
      const parts = sentences(w.summary);
      p = await check(`${j.headline}. ${told(j.summary)}`, [`${w.headline}.`, ...parts]);
      const ok = p.map((x) => x >= SURE);
      if (ok.every(Boolean)) { note?.(w, bad, p); return { w, low: Math.min(...p) }; }
      // One wrong sentence can go, when enough is left and the next one does not lean on it.
      const left = parts.filter((_, k) => ok[k + 1]), leans = parts.some((s, k) => k > 0 && ok[k + 1] && !ok[k] && PRONOUN.test(s)), short = { headline: w.headline, summary: left.join(' ') };
      if (ok[0] && ok[1] && !leans && left.length > 1 && !judge(short, j, i > 0).length) { note?.(w, bad, p); return { w: short, low: Math.min(...p.filter((_, k) => ok[k])) }; }
      bad.push(...[w.headline, ...parts].filter((_, k) => !ok[k]).map((s) => `The text does not say exactly this: “${s}”`));
    }
    note?.(w, bad, p);
    why = bad.join(' ');
    more = [own(w), { role: 'user', content: `${why} Write both again and keep all rules.` }];
  }
  return { why };
}

/** With another number here, what the writer could not do before is tried again. */
const RULE = 2;
interface Kept { at: number; rule?: number; by?: 'claude'; /** Without it the writer could not do it. */ w?: Written; /** How sure the checker was about its weakest sentence. */ low?: number }
/** The sentence that adds the most to the headline gets the highlighter. What the headline says already needs none, and names and days tell little. */
export function keyOf(w: Written): string {
  const words = (x: string) => x.match(/[\p{L}\p{N}][\p{L}\p{N}.,’'-]*/gu) ?? [], stem = (x: string) => plain(x).slice(0, 5), head = new Set(words(w.headline).map(stem)), parts = sentences(w.summary), dull = new RegExp(`^(?:said|says|stated|told|this|that|these|with|from|have|been|will|were|they|their|also|about|after|when|happened|${[...DAYS, ...MONTHS].join('|')})$`, 'i');
  const worth = parts.map((s, i) => {
    const seen = new Set<string>();
    const sum = words(s).reduce((n, x, k) => (head.has(stem(x)) || seen.has(stem(x)) || dull.test(x) || (x.length < 4 && !/\d/.test(x)) ? n : (seen.add(stem(x)), n + (/^\d/.test(x) ? 1.6 : k && /^\p{Lu}/u.test(x) ? 0.4 : 1))), 0);
    return ((sum + 0.4) / Math.sqrt(wordCount(s) + 4)) * (1.06 - i * 0.06) * (/^(?:this|it|the (?:event|agreement|change|rule|new role)) (?:happen|took|takes|is about|start|began|begins|was for)/i.test(s) ? 0.5 : PRONOUN.test(s) ? 0.85 : 1);
  });
  return (parts[worth.indexOf(Math.max(...worth))] ?? '').replace(/[.!?…]+$/, '');
}
/** Puts our words into a story. What was taken from its old words is taken from the new ones. */
function put(s: Story, w: Written) {
  const was = s.headline.replace(/[.!]$/, ''), what = s.ws?.what;
  if (what && what.text.replace(/[.!]$/, '') === was) s.ws = { ...s.ws, what: { ...what, text: `${w.headline}.` } };
  s.headline = w.headline; s.summary = w.summary; s.ours = true;
  s.keyline = keyOf(w);
  s.words = hardWords([s.headline, s.summary, s.known?.why?.text, ...(s.known?.context ?? []).map((x) => x.text), ...(s.known?.facts ?? []).map((x) => x.text), ...s.points].filter(Boolean).join(' '));
}
/**
 * Tells the stories in our own words, the first ones first, as long as there is time. What was told before is kept, as long as the paper's
 * text is the same. A story that is left over keeps the words of its paper.
 */
export async function ownWords(stories: Story[], at: number, log: (s: string) => void, claude?: Claude, first?: Set<string>): Promise<void> {
  const { writer: server, penMinutes: minutes } = settings, file = join(settings.cache, 'pen.json'), list = stories.filter((s) => !s.ours);
  if ((!server && !claude) || !list.length) return;
  const began = Date.now();
  let ready: Promise<boolean> | undefined;
  // The free writer only has to be there when it is needed.
  const free = () => (ready ??= (async () => { if (server) for (let i = 0; i < 45; i++) { const up = await fetch(`${server}/health`, { signal: AbortSignal.timeout(5000) }).then((r) => r.ok, () => false); if (up) return true; await new Promise((go) => setTimeout(go, 2000)); } log('Own words: the free writer does not answer'); return false; })());
  if (!claude && !(await free())) return;
  const checker = await openChecker(log);
  if (!checker) return log('Own words: nobody can check them, so the stories keep the words of their papers');
  let kept: Record<string, Kept> = {};
  try { kept = JSON.parse(readFileSync(file, 'utf8')) as Record<string, Kept>; } catch { /* The first time. */ }
  const show: string[] = [], n = { old: 0, made: 0, claude: 0, helped: 0, not: 0, late: 0, broken: 0 };
  let last: Promise<unknown> = Promise.resolve();
  const turn = <T>(work: () => Promise<T>): Promise<T> => { const mine = last.then(work, work); last = mine.catch(() => {}); return mine; };
  const one = async (s: Story) => {
    const key = hash(`1 ${s.headline}\n${s.summary}`), k = kept[key], j: Job = { id: s.id, at, reports: [], headline: s.headline, summary: s.summary, countries: s.countries };
    // The rules get better, so what passed yesterday has to pass them again.
    const paid = () => (claude && !claude.reasonStopped && (!first || first.has(s.id)) ? claude : undefined), better = paid() && k?.by !== 'claude';
    if (k && !k.w && k.rule === RULE && !better) { k.at = at; n.not++; return; }
    const old = async () => { if (k?.w && !judge(k.w, j, true).length && (k.low ??= Math.min(...await checker.ask(`${j.headline}. ${told(j.summary)}`, [`${k.w.headline}.`, ...sentences(k.w.summary)]).catch(() => [0]))) >= SURE) { k.at = at; put(s, k.w); n.old++; return true; } return false; };
    if (!better && (await old())) return;
    if (Date.now() - began > minutes * 60000 || n.broken > 4) { if (!better || !(await old())) n.late++; return; }
    try {
      let by = paid(), r: Awaited<ReturnType<typeof tell>> | undefined;
      // No credit, or enough spent for today: then the free writer goes on.
      if (by) try { r = await tell(by, j, checker.ask); } catch (e) { if (!(e instanceof StopWriting)) throw e; by = undefined; }
      // What Claude could not tell well enough, the free writer tries as well.
      if (r && !r.w && server && k?.w === undefined && !/cut off/.test(r.why ?? '') && Date.now() - began < minutes * 45000 && (await free())) { const more = await turn(() => tell(server, j, checker.ask)); if (more.w) { r = more; n.helped++; } }
      if (!r) { if (await old()) return; if (!(await free())) { n.late++; return; } r = await turn(() => tell(server, j, checker.ask)); }
      const { w, low, why } = r;
      if (!w && by && (await old())) { k!.by = 'claude'; return; }
      kept[key] = { at, rule: RULE, ...(by ? { by: 'claude' as const } : {}), ...(w ? { w, low } : {}) };
      if (w && by) n.claude++;
      show.push(`PAPER | ${s.headline} | ${s.summary}\n${w ? `OURS  | ${w.headline} | ${w.summary} | ${low?.toFixed(2)}` : `NOT   | ${why}`}`);
      if (w) { put(s, w); n.made++; } else n.not++;
    } catch (e) { n.broken++; if (!(await old())) n.late++; if (n.broken < 4) log(`Own words: ${(e as Error).message}`); }
  };
  // Claude writes several at once. The free writer takes one after the other, because two at once take twice as long each.
  await inParallel(list, claude ? 5 : 1, one);
  checker.stop();
  for (const [k, v] of Object.entries(kept)) if (at - v.at > 5 * 864e5) delete kept[k];
  writeFileSync(file, JSON.stringify(kept));
  log(`Own words: ${n.old + n.made} of ${list.length} stories, ${n.made} of them new${claude ? ` and ${n.claude - n.helped} by Claude` : ''}, in ${Math.round((Date.now() - began) / 1000)} seconds. ${n.not} could not be told well enough, and for ${n.late} there was no time`);
  console.log(`::group::Told in our own words\n${show.join('\n\n')}\n::endgroup::`);
}

/** What the writer gets for every story, the most important first: the paper that tells it best, and up to four others that tell the same. */
export function jobsFor(list: Story[], at: number): Job[] {
  return list.flatMap((s): Job[] => {
    const docs = reports.get(s.id) ?? [], lead = docs.find((d) => d.url === s.sources[0]?.url) ?? docs[0];
    if (!lead) return [];
    const own = new Set(tokens(`${lead.title} ${lead.summary}`)), seen = new Set([lead.outlet]), text = (x: string) => shorten(tidyText(x), 80);
    const near = (d: typeof lead) => [...new Set(tokens(`${d.title} ${d.summary}`))].filter((w) => own.has(w)).length;
    const more = docs.filter((d) => d !== lead).map((d) => ({ d, n: near(d) + Math.min(60, wordCount(d.summary)) / 12 })).filter((x) => x.n >= 4).sort((a, b) => b.n - a.n).map((x) => x.d).filter((d) => !seen.has(d.outlet) && seen.add(d.outlet)).slice(0, 4);
    return [{ id: s.id, at, headline: s.headline, summary: s.summary, countries: s.countries, reports: [lead, ...more].map((d) => ({ outlet: d.outlet, country: d.country, title: tidyText(d.title), text: text(d.summary), on: d.published })) }];
  });
}

/** Only for us: writes some stories of the last edition and shows them with what is wrong. */
async function tryIt(server: string, from: string, many: number) {
  const all = (JSON.parse(readFileSync(from, 'utf8')) as Job[]), main = all.slice(0, 90), step = (l: Job[], n: number) => l.filter((_, i) => i % Math.max(1, Math.floor(l.length / n)) === 0).slice(0, n);
  const list = [...main.slice(0, Math.ceil(many * 0.35)), ...step(main.slice(Math.ceil(many * 0.35)), Math.ceil(many * 0.25)), ...step(all.slice(90), Math.floor(many * 0.4))], checker = await openChecker(console.log);
  if (!checker) throw new Error('No checker');
  let fine = 0, tries = 0, asked = 0; const began = Date.now(), ask: Checker['ask'] = async (a, b) => { const t = Date.now(), r = await checker.ask(a, b); asked += Date.now() - t; return r; };
  for (const j of list) {
    const say = [`\n### ${j.headline} | ${j.summary}`];
    const r = await tell(server, j, ask, (w, bad, p) => { tries++; say.push(`  OURS  | ${w.headline} | ${w.summary}`, ...(p.length ? [`  SURE  | ${p.map((x) => x.toFixed(2)).join(' ')}`] : []), ...(bad.length ? [`  WRONG | ${bad.join(' ')}`] : [])); }).catch((e: Error) => ({ w: undefined, why: e.message }));
    if (r.w) { fine++; say.push(`  GOES  | ${r.w.headline} | ${r.w.summary}`); } else say.push(`  STAYS | ${r.why}`);
    console.log(say.join('\n'));
  }
  checker.stop();
  console.log(`\n== ${fine} of ${list.length} texts may go out, after ${tries} tries. ${((Date.now() - began) / 1000 / Math.max(1, list.length)).toFixed(1)} seconds a story, ${(asked / 1000 / Math.max(1, list.length)).toFixed(1)} of them for the checker.`);
}

if (process.argv[2] === '--try' && existsSync(process.argv[4] ?? '')) tryIt(process.argv[3], process.argv[4], Number(process.argv[5] ?? 12)).catch((e) => { console.error(`::error::${(e as Error).message}`); process.exit(1); });
