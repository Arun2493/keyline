import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { tokens } from '../../src/lib/cluster';
import { reports } from '../../src/lib/compose';
import { COUNTRIES, countryName } from '../../src/lib/geo';
import { sentences, shorten, tidyText, wordCount } from '../../src/lib/text';
import type { Edition } from '../../src/types';
import { calm } from './case';
import { strangeNumbers, tidy } from './check';

/**
 * Tells the news in our own words with a small free model that runs right here, like the voices. It gets nothing but the text that the
 * edition has chosen for a story, and it says the same in short and easy sentences. Then it is asked about every sentence of its own: does
 * the news say this too? Every text has to pass the checks below. One that does not leaves the story as it was, in the words of a paper.
 */
export interface Report { outlet: string; country: string; title: string; text: string; /** When it came out. */ on: number }
export interface Job { id: string; at: number; /** What the papers say, and how the story stands in the edition now. */ reports: Report[]; headline: string; summary: string; countries: string[] }
export interface Written { headline: string; summary: string }

const SYSTEM = `You write for a news app. People in every country read it, and many of them are still learning English. So you use short sentences and everyday words.

You get one short news text. Tell the same news in your own words.

headline: what happened, in 5 to 11 words, in the present tense. No full stop, no question and no colon. Write it like a normal sentence: only the first word and names begin with a capital letter.
summary: 2 to 4 short sentences, together about as long as the text. The first one says who did what, and where.

Rules
1. Say what the text says and nothing else. Add no reason, no result, no feeling and nothing that you know or guess.
2. Names, numbers, dates and places stay exactly as they are. "At least 65" stays "at least 65". "Born after 1 January 2009" stays "born after 1 January 2009".
3. Keep the words that limit what is said, such as "planned", "could", "nearly", "not yet", "accused of", "alleged" or "imminent".
4. Keep who did it, whom it happened to, and who says so, for example "Cuba says" or "according to the police".
5. Use other words and another order than the text. Never take more than five words in a row from it, except names.
6. Do not write "the text", "the report" or "the article".`;
const SCHEMA = { type: 'object', properties: { headline: { type: 'string', maxLength: 110 }, summary: { type: 'string', maxLength: 520 } }, required: ['headline', 'summary'], additionalProperties: false };
/** One invented example shows more than ten rules. */
const EXAMPLE = [
  { role: 'user', content: 'Floods sweep through Almora, killing 12 as dam bursts\nFlood waters tore through the port city of Almora late on Tuesday, killing at least 12 people and forcing nearly 3,000 from their homes, officials said. Mayor Ines Duarte blamed a dam that had been due for repairs since 2019, an accusation that its owner rejects.' },
  { role: 'assistant', content: JSON.stringify({ headline: 'At least 12 people die in a flood in Almora', summary: 'A flood has hit Almora, a city with a port. Officials say that at least 12 people died on Tuesday night and that almost 3,000 had to leave their homes. Mayor Ines Duarte says an old dam is to blame, because nobody has repaired it since 2019. The owner of the dam says this is not true.' }) },
];

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const ask = (j: Job) => `${j.headline}\n${j.summary}`;

export interface Speed { read: number; readSpeed: number; wrote: number; writeSpeed: number }
interface Turn { role: string; content: string }
interface Answer { choices: { message: { content: string }; logprobs?: { content?: { top_logprobs?: { token: string; logprob: number }[] }[] } }[]; timings?: Record<string, number> }
async function talk(server: string, messages: Turn[], more: object): Promise<Answer> {
  const res = await fetch(`${server}/v1/chat/completions`, { method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(240000), body: JSON.stringify({ messages, cache_prompt: true, chat_template_kwargs: { enable_thinking: false }, ...more }) });
  if (!res.ok) throw new Error(`The model answers ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return (await res.json()) as Answer;
}
/** One question to the model on this computer. */
export async function write(server: string, j: Job, more: Turn[] = []): Promise<Written & { speed?: Speed }> {
  const a = await talk(server, [{ role: 'system', content: SYSTEM }, ...EXAMPLE, { role: 'user', content: ask(j) }, ...more], { temperature: more.length ? 0.6 : 0.2, top_p: 0.9, max_tokens: 330, response_format: { type: 'json_schema', json_schema: { name: 'story', strict: true, schema: SCHEMA } } }), t = a.timings;
  const w = JSON.parse(a.choices[0].message.content) as Written, summary = tidy(w.summary);
  return { headline: calm(tidy(w.headline).replace(/[.\s]+$/, ''), `${j.summary} ${summary}`), summary, ...(t ? { speed: { read: t.prompt_n, readSpeed: t.prompt_per_second, wrote: t.predicted_n, writeSpeed: t.predicted_per_second } } : {}) };
}
const own = (w: Written): Turn => ({ role: 'assistant', content: JSON.stringify({ headline: w.headline, summary: w.summary }) });
/** How sure the model is, from 0 to 1, that the news says what each sentence of ours says. The headline comes first. */
export async function sure(server: string, j: Job, w: Written, fresh = false, show?: (t: string) => void): Promise<number[]> {
  const out: number[] = [];
  for (const s of [w.headline, ...sentences(w.summary)]) {
    const a = await talk(server, fresh ? [
      { role: 'system', content: 'You check news texts for mistakes. You answer with one word: yes or no.' },
      { role: 'user', content: `This is the news:\n${j.headline}. ${j.summary}\n\nSomebody tells it like this:\n${w.headline}. ${w.summary}\n\nLook at one sentence of that: “${s}”\nDoes the news say this too, with the same people, numbers, places and days, and with nothing added?` },
    ] : [
      { role: 'system', content: SYSTEM }, ...EXAMPLE, { role: 'user', content: ask(j) }, own(w),
      { role: 'user', content: `Now look for mistakes in it. Take this sentence: “${s}”\nDoes the text say this too, with the same people, numbers, places and days, and with nothing added? Answer with one word: yes or no.` },
    ], { temperature: 0, max_tokens: 1, logprobs: true, top_logprobs: 20 });
    const top = a.choices[0].logprobs?.content?.[0]?.top_logprobs ?? [], of = (re: RegExp) => top.filter((x) => re.test(x.token.trim())).reduce((n, x) => n + Math.exp(x.logprob), 0), yes = of(/^yes$/i), no = of(/^no$/i);
    show?.(top.slice(0, 5).map((x) => `${JSON.stringify(x.token)} ${Math.exp(x.logprob).toFixed(3)}`).join(' '));
    out.push(yes + no > 0 ? yes / (yes + no) : NaN);
  }
  return out;
}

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
/** The first run of words that comes straight from the paper. Names and numbers have to stay as they are, so they do not count. */
export function taken(text: string, from: string, most: number): string | undefined {
  const seen: string[] = plain(from).match(/[\p{L}\p{N}]+/gu) ?? [], mine = [...text.replace(/['’]/g, '').matchAll(/[\p{L}\p{N}]+/gu)].map((m) => ({ w: m[0].toLowerCase(), counts: !/^[\p{Lu}\d]/u.test(m[0]) }));
  for (let i = 0; i < mine.length; i++) for (let k = seen.indexOf(mine[i].w); k >= 0; k = seen.indexOf(mine[i].w, k + 1)) {
    let n = 0, c = 0;
    while (i + n < mine.length && mine[i + n].w === seen[k + n]) c += Number(mine[i + n++].counts);
    if (c >= most && n >= most + 2) return mine.slice(i, i + n).map((x) => x.w).join(' ');
  }
  return undefined;
}
/** What is wrong with a text. Nothing, when it may go out. */
export function judge(w: Written, j: Job): string[] {
  const from = `${j.headline}. ${j.summary}`, all = `${from}\n${j.countries.filter(Boolean).map(countryName).join(' ')}`, text = `${w.headline}. ${w.summary}`, out: string[] = [], n = wordCount(w.summary), h = wordCount(w.headline), long = wordCount(j.summary);
  if (h < 4 || h > 14 || w.headline.length > 100) out.push(`The headline has ${h} words. It needs 5 to 11.`);
  if (/[?:]/.test(w.headline)) out.push('The headline has a question mark or a colon.');
  if (n < Math.max(9, Math.min(24, long * 0.5))) out.push(`The summary is too short. It has ${n} words, and the text has ${long}.`);
  if (n > Math.max(34, long * 1.5)) out.push(`The summary is too long. It has ${n} words, and the text has ${long}.`);
  const numbers = strangeNumbers(text, all, [j.at]);
  if (numbers.length) out.push(`These numbers do not stand in the text: ${numbers.join(', ')}.`);
  const names = strangeNames(text, all);
  if (names.length) out.push(`These names do not stand in the text: ${names.join(', ')}.`);
  const days = [...new Set(text.match(new RegExp(`\\b(?:${[...DAYS, ...MONTHS.filter((m) => m !== 'May' && m !== 'March')].join('|')})\\b`, 'g')) ?? [])].filter((d) => !new RegExp(`\\b${d.slice(0, 3)}`, 'i').test(from));
  if (days.length) out.push(`The text does not speak of ${days.join(' or ')}.`);
  // "Born after January 1 2009" is not "born after 2009".
  for (const m of text.matchAll(/\b(?:after|before|since|until|by|from)\s((?:19|20)\d\d)\b/gi)) if (!new RegExp(`\\b(?:after|before|since|until|by|from|in|of|early|late|mid)[ -]${m[1]}\\b`, 'i').test(from) && new RegExp(`\\b(?:${MONTHS.map((x) => x.slice(0, 3)).join('|')})[a-z]*\\.?,? (?:\\d{1,2}(?:st|nd|rd|th)?,? )?${m[1]}\\b`, 'i').test(from)) out.push(`Give the whole date with ${m[1]}.`);
  const own = taken(w.summary, from, 7) ?? (plain(w.headline) === plain(j.headline) ? w.headline : taken(w.headline, from, 7));
  if (own) out.push(`This is copied from the text: "${own}". Say it in other words.`);
  if (/\bthe (?:text|reports?|articles?|papers?|outlets?|sources?|news)\b/i.test(w.summary) && !/\b(?:text|reports?|articles?|papers?|outlets?|sources?|news)\b/i.test(from)) out.push('Do not speak of the text or the report.');
  if (/^(?:he|she|it|they|this|these|those|his|her|their)\b/i.test(w.summary)) out.push('The first sentence has to say who or what it is about.');
  return out;
}

/** What the writer gets for every story, the most important first: the paper that tells it best, and up to four others that tell the same. */
export function jobsFor(e: Edition, at: number): Job[] {
  return [...e.stories, ...(e.good ?? []), ...(e.lands ?? [])].flatMap((s): Job[] => {
    const docs = reports.get(s.id) ?? [], lead = docs.find((d) => d.url === s.sources[0]?.url) ?? docs[0];
    if (!lead) return [];
    const own = new Set(tokens(`${lead.title} ${lead.summary}`)), seen = new Set([lead.outlet]), text = (x: string) => shorten(tidyText(x), 80);
    const near = (d: typeof lead) => [...new Set(tokens(`${d.title} ${d.summary}`))].filter((w) => own.has(w)).length;
    const more = docs.filter((d) => d !== lead).map((d) => ({ d, n: near(d) + Math.min(60, wordCount(d.summary)) / 12 })).filter((x) => x.n >= 4).sort((a, b) => b.n - a.n).map((x) => x.d).filter((d) => !seen.has(d.outlet) && seen.add(d.outlet)).slice(0, 4);
    return [{ id: s.id, at, headline: s.headline, summary: s.summary, countries: s.countries, reports: [lead, ...more].map((d) => ({ outlet: d.outlet, country: d.country, title: tidyText(d.title), text: text(d.summary), on: d.published })) }];
  });
}

/** Only for us: writes some stories of the last edition and shows them with what is wrong. */
async function tryIt(server: string, from: string, many: number, out?: string) {
  const all = (JSON.parse(readFileSync(from, 'utf8')) as Job[]), main = all.slice(0, 90), step = (l: Job[], n: number) => l.filter((_, i) => i % Math.max(1, Math.floor(l.length / n)) === 0).slice(0, n);
  const list = [...main.slice(0, Math.ceil(many * 0.35)), ...step(main.slice(Math.ceil(many * 0.35)), Math.ceil(many * 0.25)), ...step(all.slice(90), Math.floor(many * 0.4))];
  let fine = 0, second = 0; const speeds: Speed[] = [], made: object[] = [], spent = { write: 0, same: 0, fresh: 0 };
  const one = async (j: Job) => {
    const from0 = Date.now(), say: string[] = [`\n### ${j.reports.length} reports`, `  PAPER | ${j.headline} | ${j.summary}`];
    try {
      let w = await write(server, j), bad = judge(w, j);
      if (w.speed) speeds.push(w.speed);
      say.push(`  OURS  | ${w.headline} | ${w.summary}${bad.length ? `\n  WRONG | ${bad.join(' ')}` : ''}`);
      if (bad.length) {
        w = await write(server, j, [own(w), { role: 'user', content: `${bad.join(' ')} Write both again and keep all rules.` }]);
        if (w.speed) speeds.push(w.speed);
        bad = judge(w, j); second++;
        say.push(`  AGAIN | ${w.headline} | ${w.summary}${bad.length ? `\n  WRONG | ${bad.join(' ')}` : ''}`);
      }
      const first = !made.length, wrote = Date.now(), s = await sure(server, j, w, false, first ? (x) => say.push(`          ${x}`) : undefined), same = Date.now(), f = await sure(server, j, w, true, first ? (x) => say.push(`          ${x}`) : undefined);
      spent.write += wrote - from0; spent.same += same - wrote; spent.fresh += Date.now() - same;
      say.push(`  SURE  | ${s.map((x) => x.toFixed(2)).join(' ')}\n  FRESH | ${f.map((x) => x.toFixed(2)).join(' ')}`);
      if (!bad.length) fine++;
      made.push({ reports: [{ title: j.headline, text: j.summary }], headline: w.headline, sentences: sentences(w.summary), sure: s, fresh: f });
    } catch (x) { say.push(`  FAILED| ${(x as Error).message}`); }
    console.log(say.join('\n'));
  };
  const mid = (f: (s: Speed) => number) => (speeds.reduce((n, s) => n + f(s), 0) / Math.max(1, speeds.length)).toFixed(1);
  for (const [workers, part] of [[1, list.slice(0, Math.ceil(list.length / 2))], [3, list.slice(Math.ceil(list.length / 2))]] as const) {
    const began = Date.now(), queue = [...part]; speeds.length = 0; spent.write = spent.same = spent.fresh = 0;
    await Promise.all(Array.from({ length: workers }, async () => { for (let j = queue.shift(); j; j = queue.shift()) await one(j); }));
    console.log(`\n== ${workers} at once: ${((Date.now() - began) / 1000 / Math.max(1, part.length)).toFixed(1)} seconds a story (writing ${(spent.write / 1000 / part.length).toFixed(1)}, checking ${(spent.same / 1000 / part.length).toFixed(1)} or ${(spent.fresh / 1000 / part.length).toFixed(1)}). Reads ${mid((s) => s.read)} tokens at ${mid((s) => s.readSpeed)} a second, writes ${mid((s) => s.wrote)} at ${mid((s) => s.writeSpeed)}`);
  }
  console.log(`\n== ${fine} of ${list.length} texts may go out, ${second} needed a second try.`);
  if (out) writeFileSync(out, JSON.stringify(made));
}

if (process.argv[2] === '--try' && existsSync(process.argv[4] ?? '')) tryIt(process.argv[3], process.argv[4], Number(process.argv[5] ?? 12), process.argv[6]).catch((e) => { console.error(`::error::${(e as Error).message}`); process.exit(1); });
