import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { tokens } from '../../src/lib/cluster';
import { reports } from '../../src/lib/compose';
import { COUNTRIES, countryName } from '../../src/lib/geo';
import { sentences, shorten, tidyText, wordCount } from '../../src/lib/text';
import type { Edition } from '../../src/types';
import { copied, strangeNumbers, tidy } from './check';

/**
 * Tells the news in our own words with a small free model that runs right here, like the voices. It gets nothing but what the papers
 * report. Every text has to pass the checks below. One that does not leaves the story as it was, in the words of a paper.
 */
export interface Report { outlet: string; country: string; title: string; text: string; /** When it came out. */ on: number }
export interface Job { id: string; at: number; /** What the papers say, and how the story stands in the edition now. */ reports: Report[]; headline: string; summary: string; countries: string[] }
export interface Written { headline: string; summary: string }

const SYSTEM = `You write for a news app. People in every country read it, and many of them are still learning English. So you use short sentences and everyday words.

You get reports about one event from several papers. Tell this news in your own words.

headline: what happened, in 5 to 11 words, in the present tense, without a full stop. Only the first word and names begin with a capital letter. No question and no colon.
summary: 2 to 4 short sentences, 30 to 60 words together. First say who did what, and where. Then the most important numbers, the reason, and what comes next, if the reports give them.

Rules
1. Every sentence must stand in the reports. What they do not say, you leave out. Add nothing that you know or guess.
2. Names, numbers and places stay exactly as they are. "At least 65" stays "at least 65".
3. Name a day only when a report says that this very thing happened on that day. The day behind the name of a paper is only the day of its report.
4. Use other words than the reports. Never take more than five words in a row from them, except names.
5. When only one side says something, say who says it, for example "Cuba says" or "according to the police".
6. No opinion, no feelings and no general remarks. Do not speak of the reports or the papers.`;
const SCHEMA = { type: 'object', properties: { headline: { type: 'string', maxLength: 110 }, summary: { type: 'string', maxLength: 520 } }, required: ['headline', 'summary'], additionalProperties: false };

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const dayOf = (t: number) => { const d = new Date(t); return `${DAYS[d.getUTCDay()]}, ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };
export const ask = (j: Job) => `Today is ${dayOf(j.at)}.\n\n${j.reports.map((r, i) => `[${i + 1}] ${r.outlet}${r.country ? ` (${countryName(r.country)})` : ''}, ${DAYS[new Date(r.on).getUTCDay()]}: ${r.title}${r.text ? `\n${r.text}` : ''}`).join('\n\n')}\n\nNow write the headline and the summary in your own words.`;

export interface Speed { read: number; readSpeed: number; wrote: number; writeSpeed: number }
/** One question to the model on this computer. */
export async function write(server: string, j: Job, more: { role: string; content: string }[] = []): Promise<Written & { speed?: Speed }> {
  const res = await fetch(`${server}/v1/chat/completions`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(240000),
    body: JSON.stringify({
      messages: [{ role: 'system', content: SYSTEM }, { role: 'user', content: ask(j) }, ...more], temperature: more.length ? 0.6 : 0.2, top_p: 0.9, max_tokens: 330, cache_prompt: true,
      chat_template_kwargs: { enable_thinking: false }, response_format: { type: 'json_schema', json_schema: { name: 'story', strict: true, schema: SCHEMA } },
    }),
  });
  if (!res.ok) throw new Error(`The model answers ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const a = (await res.json()) as { choices: { message: { content: string } }[]; timings?: Record<string, number> }, t = a.timings;
  const w = JSON.parse(a.choices[0].message.content) as Written;
  return { headline: tidy(w.headline).replace(/[.\s]+$/, ''), summary: tidy(w.summary), ...(t ? { speed: { read: t.prompt_n, readSpeed: t.prompt_per_second, wrote: t.predicted_n, writeSpeed: t.predicted_per_second } } : {}) };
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

/** What is wrong with a text. Nothing, when it may go out. */
export function judge(w: Written, j: Job): string[] {
  const texts = j.reports.flatMap((r) => [r.title, r.text]).filter(Boolean), all = `${texts.join('\n')}\n${[...new Set([...j.countries, ...j.reports.map((r) => r.country)])].filter(Boolean).map(countryName).join(' ')}`, out: string[] = [], n = wordCount(w.summary), h = wordCount(w.headline);
  if (h < 4 || h > 14 || w.headline.length > 100) out.push(`The headline has ${h} words. It needs 5 to 11.`);
  if (/[?:]/.test(w.headline)) out.push('The headline has a question mark or a colon.');
  if (n < 24) out.push(`The summary has ${n} words. It needs 40 to 70.`);
  if (n > 92) out.push(`The summary has ${n} words. Cut it to 70.`);
  const numbers = strangeNumbers(`${w.headline}. ${w.summary}`, all, [j.at]);
  if (numbers.length) out.push(`These numbers stand in no report: ${numbers.join(', ')}.`);
  const names = strangeNames(`${w.headline}. ${w.summary}`, all);
  if (names.length) out.push(`These names stand in no report: ${names.join(', ')}.`);
  const taken = copied(w.summary, texts, 8) ?? copied(w.headline, texts, 7);
  if (taken) out.push(`This is copied from a report: "${taken}". Say it in other words.`);
  if (/\b(?:the (?:reports?|articles?|papers?|outlets?|sources?) (?:says?|states?|mentions?|describes?)|according to (?:the )?(?:reports?|articles?|papers?|outlets?|sources)|this (?:news|article|report|event) )/i.test(w.summary)) out.push('The summary speaks of the reports.');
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
  const list = [...main.slice(0, Math.ceil(many * 0.5)), ...step(main.slice(Math.ceil(many * 0.5)), Math.ceil(many * 0.25)), ...step(all.slice(90), Math.floor(many * 0.25))];
  let fine = 0, second = 0; const speeds: Speed[] = [], began = Date.now(), made: object[] = [];
  for (const j of list) {
    console.log(`\n### ${j.reports.length} reports, ${wordCount(ask(j))} words`);
    for (const r of j.reports) console.log(`  [${r.outlet}, ${DAYS[new Date(r.on).getUTCDay()]}] ${r.title} | ${r.text}`);
    try {
      let w = await write(server, j), bad = judge(w, j);
      if (w.speed) speeds.push(w.speed);
      console.log(`  OURS  | ${w.headline} | ${w.summary}${bad.length ? `\n  WRONG | ${bad.join(' ')}` : ''}`);
      if (bad.length) {
        w = await write(server, j, [{ role: 'assistant', content: JSON.stringify({ headline: w.headline, summary: w.summary }) }, { role: 'user', content: `${bad.join(' ')} Write both again and keep all rules.` }]);
        if (w.speed) speeds.push(w.speed);
        bad = judge(w, j); second++;
        console.log(`  AGAIN | ${w.headline} | ${w.summary}${bad.length ? `\n  WRONG | ${bad.join(' ')}` : ''}`);
      }
      if (!bad.length) { fine++; made.push({ reports: j.reports, headline: w.headline, sentences: sentences(w.summary) }); }
    } catch (x) { console.log(`  FAILED| ${(x as Error).message}`); }
  }
  const mid = (f: (s: Speed) => number) => (speeds.reduce((n, s) => n + f(s), 0) / Math.max(1, speeds.length)).toFixed(1);
  console.log(`\n== ${fine} of ${list.length} texts may go out, ${second} needed a second try. ${((Date.now() - began) / 1000 / Math.max(1, list.length)).toFixed(1)} seconds a story. Reads ${mid((s) => s.read)} tokens at ${mid((s) => s.readSpeed)} a second, writes ${mid((s) => s.wrote)} at ${mid((s) => s.writeSpeed)}`);
  if (out) writeFileSync(out, JSON.stringify(made));
}

if (process.argv[2] === '--try' && existsSync(process.argv[4] ?? '')) tryIt(process.argv[3], process.argv[4], Number(process.argv[5] ?? 12), process.argv[6]).catch((e) => { console.error(`::error::${(e as Error).message}`); process.exit(1); });
