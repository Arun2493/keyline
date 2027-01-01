import { readFileSync } from 'node:fs';
import { COUNTRIES, countryName } from '../../src/lib/geo';
import { sentences, wordCount } from '../../src/lib/text';
import type { Edition, Story } from '../../src/types';
import { copied, strangeNumbers, tidy } from './check';

/**
 * Tells the news in our own words with a small free model that runs right here, like the voices. It gets nothing but what the papers
 * report. Every text has to pass the checks below. One that does not leaves the story as it was, in the words of a paper.
 */
export interface Report { outlet: string; country: string; title: string; text: string }
export interface Job { id: string; at: number; reports: Report[] }
export interface Written { headline: string; summary: string }

const SYSTEM = `You are the writer of a news app for readers in every country. Many of them are still learning English, so you use short sentences and everyday words.

You get reports about one event from several papers. Tell this news in your own words.

headline: what happened, in 5 to 11 words, in the present tense. A plain statement without a full stop. Only the first word and names begin with a capital letter. No question and no colon.
summary: 3 or 4 short sentences, 40 to 70 words together. The first sentence says who did what, and where. The others give the facts that a reader needs most: how many, when, why, and what comes next.

Rules
1. Use only what the reports say. Add nothing that you know or guess.
2. Names, numbers, days and places stay exactly as they are. "At least 65" stays "at least 65".
3. Choose other words and another order than the reports. Never take more than five words in a row from them, except names.
4. When only one side says something, say who says it, for example "Cuba says" or "according to the police".
5. No opinion, no feelings and no comment. Do not speak of the reports, the papers or the readers.`;
const SCHEMA = { type: 'object', properties: { headline: { type: 'string', maxLength: 110 }, summary: { type: 'string', maxLength: 620 } }, required: ['headline', 'summary'], additionalProperties: false };

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const dayOf = (t: number) => { const d = new Date(t); return `${DAYS[d.getUTCDay()]}, ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };
export const ask = (j: Job) => `Today is ${dayOf(j.at)}.\n\n${j.reports.map((r, i) => `[${i + 1}] ${r.outlet}${r.country ? ` (${countryName(r.country)})` : ''}: ${r.title}${r.text ? `\n${r.text}` : ''}`).join('\n\n')}\n\nNow write the headline and the summary in your own words.`;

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
/** Names that no report has. "Iranian" is fine where a report says Iran. */
export function strangeNames(text: string, reports: string): string[] {
  const all = fold(reports), words = new Set(all.match(/[\p{L}\p{N}]+/gu) ?? []), lands = Object.keys(COUNTRIES).map((c) => fold(countryName(c)));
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
  const texts = j.reports.flatMap((r) => [r.title, r.text]).filter(Boolean), all = texts.join('\n'), out: string[] = [], n = wordCount(w.summary), h = wordCount(w.headline);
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

/** What the edition itself tells about a story. In an hourly run the full extracts of the papers come from the newsroom. */
function fromEdition(s: Story, at: number): Job {
  const k = s.known, rest = [...s.points, ...(k?.facts ?? []).map((x) => `${x.by}: ${x.text}`), ...(k?.why ? [`${k.why.by}: ${k.why.text}`] : [])];
  const text = (name: string) => rest.filter((x) => x.startsWith(`${name}: `)).map((x) => x.slice(name.length + 2)).join(' ');
  return { id: s.id, at, reports: s.sources.slice(0, 7).map((x, i) => ({ outlet: x.outlet, country: x.country, title: x.title, text: i ? text(x.outlet) : [s.summary, text(x.outlet)].filter(Boolean).join(' ') })) };
}

/** Only for us: writes some stories of the edition that is online, and shows them with what is wrong. */
async function tryIt(server: string, from: string, many: number) {
  const e = JSON.parse(from.startsWith('http') ? await (await fetch(from)).text() : readFileSync(from, 'utf8')) as Edition, at = Date.parse(e.generatedAt);
  const step = (l: Story[], n: number) => l.filter((_, i) => i % Math.max(1, Math.floor(l.length / n)) === 0).slice(0, n), list = [...e.stories.slice(0, Math.ceil(many * 0.5)), ...step(e.stories.slice(20), Math.ceil(many * 0.25)), ...step(e.lands ?? [], Math.floor(many * 0.15)), ...step(e.good ?? [], Math.floor(many * 0.1))];
  let fine = 0, second = 0; const speeds: Speed[] = [], began = Date.now();
  for (const s of list) {
    const j = fromEdition(s, at);
    console.log(`\n### ${s.topic}, ${j.reports.length} reports, ${wordCount(ask(j))} words\n  PAPER | ${s.headline}\n        | ${s.summary}`);
    try {
      let w = await write(server, j), bad = judge(w, j);
      if (w.speed) speeds.push(w.speed);
      console.log(`  OURS  | ${w.headline}\n        | ${w.summary}${bad.length ? `\n  WRONG | ${bad.join(' ')}` : ''}`);
      if (bad.length) {
        w = await write(server, j, [{ role: 'assistant', content: JSON.stringify({ headline: w.headline, summary: w.summary }) }, { role: 'user', content: `${bad.join(' ')} Write both again and keep all rules.` }]);
        if (w.speed) speeds.push(w.speed);
        bad = judge(w, j); second++;
        console.log(`  AGAIN | ${w.headline}\n        | ${w.summary}${bad.length ? `\n  WRONG | ${bad.join(' ')}` : ''}`);
      }
      if (!bad.length) fine++;
    } catch (x) { console.log(`  FAILED| ${(x as Error).message}`); }
  }
  const mid = (f: (s: Speed) => number) => (speeds.reduce((n, s) => n + f(s), 0) / Math.max(1, speeds.length)).toFixed(1);
  console.log(`\n== ${fine} of ${list.length} texts may go out, ${second} needed a second try. ${((Date.now() - began) / 1000 / Math.max(1, list.length)).toFixed(1)} seconds a story. Reads ${mid((s) => s.read)} tokens at ${mid((s) => s.readSpeed)} a second, writes ${mid((s) => s.wrote)} at ${mid((s) => s.writeSpeed)}`);
}

if (process.argv[2] === '--try') tryIt(process.argv[3], process.argv[4], Number(process.argv[5] ?? 12)).catch((e) => { console.error(`::error::${(e as Error).message}`); process.exit(1); });
