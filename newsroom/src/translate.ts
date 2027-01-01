/**
 * Puts the finished edition into other languages. Runs after the edition is made and before it goes online, on the same computer,
 * with the free models that Firefox uses. No text is sent anywhere and it costs nothing. Every sentence is translated once and then
 * remembered, so an hour later only the new ones are left. Whatever fails a check stays in English.
 */
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { join } from 'node:path';
import { runInThisContext } from 'node:vm';
import { isMainThread, parentPort, Worker } from 'node:worker_threads';
import { gunzipSync } from 'node:zlib';
import { COUNTRIES, countryName, inCountry } from '../../src/lib/geo';
import { HOMES, TONGUES } from '../../src/lib/lang';
import { hash, sentences } from '../../src/lib/text';
import { isSoft } from '../../src/lib/topics';
import type { Edition, Opinion, Story } from '../../src/types';

interface NpmModel { npm: string; version: string; sum: string }
/** `mozilla` is the folder with the files. Each has the checksum of the packed file, and where we know it also of what is in it. */
interface FileModel { mozilla: string; files: Record<string, { name: string; sha256: string; plain?: string; size: number }> }
/** This program needs to know only where things lie. It holds no names, no keys and no addresses. */
const HOME = process.env.TONGUES_DIR || `${process.env.HOME}/keyline-tongues`, SITE = process.env.SITE_DIR || 'site', CACHE = process.env.CACHE_DIR || 'newsroom/.cache';
/** GitHub reads "::" at the start of a line and "##[" anywhere as an order. */
const log = (t: string) => console.log(t.replace(/\s+/g, ' ').replace(/##\[/g, '# [').replace(/^\s*::/, ': :'));

// ---- The models ----

async function get(url: string): Promise<Buffer> {
  for (let go = 0; ; go++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(180000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return Buffer.from(await res.arrayBuffer());
    } catch (e) { if (go > 1) throw e; await new Promise((r) => setTimeout(r, 2000 * (go + 1))); }
  }
}
/** A package with one fixed checksum. Nobody can put something else in its place. */
async function fromNpm({ npm, version, sum }: NpmModel, dir: string) {
  const data = await get(`https://registry.npmjs.org/${npm}/-/${npm.split('/')[1]}-${version}.tgz`);
  if (`sha512-${createHash('sha512').update(data).digest('base64')}` !== sum) throw new Error(`${npm} is not the file we know`);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'package.tgz'), data);
  const r = spawnSync('tar', ['xzf', 'package.tgz', '--strip-components=1', '--no-same-owner'], { cwd: dir });
  if (r.status !== 0) throw new Error(`${npm}: ${String(r.stderr).slice(0, 200)}`);
  rmSync(join(dir, 'package.tgz'));
}
/** The same from Mozilla's own collection, for languages that are not in a package. */
async function fromMozilla({ mozilla, files }: FileModel, dir: string) {
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const list: Record<string, unknown> = {};
  for (const [role, f] of Object.entries(files)) {
    const data = await get(`${mozilla}/${f.name}.gz`), sum = (x: Buffer) => createHash('sha256').update(x).digest('hex');
    // Some servers unpack a file on the way.
    const packed = data[0] === 0x1f && data[1] === 0x8b, plain = packed ? gunzipSync(data) : data;
    if (sum(data) !== f.sha256 && !(f.plain && sum(plain) === f.plain)) throw new Error(`${f.name} is not the file we know: ${sum(data)} ${data.length}, unpacked ${sum(plain)} ${plain.length}`);
    writeFileSync(join(dir, f.name), plain);
    list[role] = { parts: [{ path: f.name }] };
  }
  writeFileSync(join(dir, 'manifest.json'), JSON.stringify({ gemmPrecision: 'int8shiftAlphaAll', files: list }));
}

// ---- One worker, one language at a time ----

const GEMM: Record<string, string> = { int8_prepare_a: 'int8PrepareAFallback', int8_prepare_b: 'int8PrepareBFallback', int8_prepare_b_from_transposed: 'int8PrepareBFromTransposedFallback', int8_prepare_b_from_quantized_transposed: 'int8PrepareBFromQuantizedTransposedFallback', int8_prepare_bias: 'int8PrepareBiasFallback', int8_multiply_and_add_bias: 'int8MultiplyAndAddBiasFallback', int8_select_columns_of_b: 'int8SelectColumnsOfBFallback' };
/* eslint-disable @typescript-eslint/no-explicit-any */
function engine(): Promise<any> {
  const dir = join(HOME, 'engine', 'worker'), g = globalThis as any;
  return new Promise((resolve, reject) => {
    const m: any = { wasmBinary: readFileSync(join(dir, 'bergamot-translator-worker.wasm')), print: () => {}, printErr: () => {},
      instantiateWasm(info: any, accept: (x: unknown) => void) {
        WebAssembly.instantiate(m.wasmBinary, { ...info, wasm_gemm: Object.fromEntries(Object.entries(GEMM).map(([k, n]) => [k, (...a: unknown[]) => m.asm[n](...a)])) }).then((x: any) => accept(x.instance)).catch(reject);
        return {};
      },
      onRuntimeInitialized: () => resolve(m) };
    g.Module = m; g.self = g; g.location = { href: 'file:///engine.js' }; g.importScripts = () => {};
    runInThisContext(readFileSync(join(dir, 'bergamot-translator-worker.js'), 'utf8'), { filename: 'engine.js' });
  });
}
function load(m: any, dir: string) {
  const x = JSON.parse(readFileSync(join(dir, 'manifest.json'), 'utf8')), read = (k: string) => Buffer.concat(x.files[k].parts.map((p: { path: string }) => readFileSync(join(dir, p.path))));
  const memory = (data: Buffer, align: number) => { const a = new m.AlignedMemory(data.byteLength, align); a.getByteArrayView().set(data); return a; };
  const words = new m.AlignedMemoryList();
  for (const k of x.files.vocab ? ['vocab'] : ['srcvocab', 'trgvocab']) words.push_back(memory(read(k), 64));
  const how = ['ssplit-mode: sentence', 'beam-size: 1', 'normalize: 1.0', 'word-penalty: 0', 'max-length-break: 128', 'mini-batch-words: 1024', 'workspace: 128', 'max-length-factor: 2.0', 'skip-cost: true', 'cpu-threads: 0', 'quiet: true', 'quiet-translation: true', `gemm-precision: ${x.gemmPrecision}`, 'alignment: soft', ''].join('\n');
  return new m.TranslationModel(how, memory(read('model'), 256), memory(read('lex'), 64), words, null);
}
async function work() {
  const m = await engine(), service = new m.BlockingService({ cacheSize: 0 });
  let code = '', model: any;
  parentPort!.on('message', (job: { code: string; texts: string[] }) => {
    try {
      if (job.code !== code) { model?.delete(); model = load(m, join(HOME, job.code)); code = job.code; }
      const input = new m.VectorString(), options = new m.VectorResponseOptions();
      for (const t of job.texts) { input.push_back(t); options.push_back({ alignment: false, html: false, qualityScores: false }); }
      const r = service.translate(model, input, options), out = job.texts.map((_, i) => r.get(i).getTranslatedText() as string);
      input.delete(); options.delete(); r.delete();
      parentPort!.postMessage({ out });
    } catch (e) { parentPort!.postMessage({ error: String((e as Error)?.message ?? e).slice(0, 200) }); }
  });
  parentPort!.postMessage({ ready: true });
}

// ---- What is translated ----

/** Every sentence that a reader can see, the most important ones first. */
export function linesOf(e: Edition, more: Story[] = []): string[] {
  const out = new Set<string>(), add = (...texts: (string | undefined | null)[]) => { for (const t of texts) if (t && /[A-Za-z]{2}/.test(t) && t.length < 900) for (const s of [t, ...sentences(t)]) if (s === t ? sentences(t).length < 2 : true) out.add(s.trim()); };
  const lead = (s: { headline: string; summary: string }) => add(s.headline, s.summary);
  const rest = (s: Story) => { const k = s.known, ws = s.ws ?? {}; add(ws.what?.text, ws.who?.text, ws.where?.text, ws.why?.text, ws.how?.text, ...(s.whys ?? []).flatMap((w) => [w.ask, w.text]), s.why, s.hook, s.background, s.next, s.shift?.before, s.shift?.now, s.number?.label, k?.why?.text, ...(k?.context ?? []).map((x) => x.text), ...(k?.facts ?? []).map((x) => x.text), ...(s.who ?? []).flatMap((w) => [w.name, w.text]), ...s.points.map((p) => p.split(': ').slice(1).join(': ') || p), ...s.words.flatMap((w) => [w.term, w.meaning]), s.aid?.title, ...(s.aid?.items ?? []).flatMap((x) => ('text' in x ? [x.text] : [x.label]))); };
  const behind = (o: Opinion) => add(o.means?.text, ...o.points, ...o.words.flatMap((w) => [w.term, w.meaning]), o.other?.text, ...(o.known?.context ?? []).map((x) => x.text), ...(o.reads ?? []).flatMap((r) => [r.title, r.text]));
  for (const b of e.big ?? []) add(b.headline, b.text);
  for (const r of e.game?.rounds ?? []) add(r.text, r.headline);
  for (const d of e.daily ?? []) add(d.word?.meaning, d.fact?.text, ...d.then.map((t) => t.text));
  e.stories.forEach(lead);
  if (e.day) add(e.day.lead, ...e.day.lines.map((l) => l.text), ...e.day.numbers.map((n) => n.label));
  e.stories.forEach(rest);
  for (const o of e.opinions) { add(o.takeaway); lead(o); }
  for (const f of e.facts ?? []) add(f.claim, f.truth);
  if (e.week) add(e.week.lead, ...e.week.threads.flatMap((t) => [t.title, ...t.steps.map((x) => x.text)]), ...e.week.more.map((m) => m.text), ...e.week.numbers.map((n) => n.label));
  for (const c of e.coming ?? []) add(c.text, c.when);
  (e.lands ?? []).forEach(lead);
  e.opinions.forEach(behind);
  (e.lands ?? []).forEach(rest);
  more.forEach(lead);
  return [...out];
}

/** Headlines leave words out, and the models are used to whole sentences. "Russia, Ukraine swap prisoners" becomes "Russia and Ukraine swap prisoners." */
export const whole = (t: string) => {
  const s = t.replace(/\bU\.S\.(A\.)?/g, 'US').replace(/\bU\.N\./g, 'UN').replace(/\bU\.K\./g, 'UK').replace(/\bE\.U\./g, 'EU').replace(/\b(Dr|Mr|Mrs|Ms|St|Gen|Sen|Gov|Rep|Lt|Col|Prof)\. (?=[A-Z])/g, '$1 ')
    .replace(/^([A-Z][\w.’'-]+(?: [A-Z][\w.’'-]+)*), ([A-Z][\w.’'-]+(?: [A-Z][\w.’'-]+)*) (?=[a-z])/, '$1 and $2 ');
  return /[.?!…]["”’')\]]*$/.test(s) ? s : `${s}.`;
};
const DIGITS = '٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹०१२३४५६७८९০১২৩৪৫৬৭৮৯௦௧௨௩௪௫௬௭௮௯౦౧౨౩౪౫౬౭౮౯൦൧൨൩൪൫൬൭൮൯';
const latin = (t: string) => t.replace(/[^\x00-\x7f]/g, (c) => { const i = DIGITS.indexOf(c); return i < 0 ? c : String(i % 10); });
/** "10,000", "10 000" and "1,00,000" are one number each. "December 31, 2026" holds two. */
const numbers = (t: string) => (latin(t).match(/\d+(?:[.,'’\u00a0\u202f ]\d{2,3}(?!\d))*(?:[.,:]\d+)?/g) ?? []).map((n) => n.replace(/\D/g, ''));
/** "The 17th president", "the 1980s", "under-16s", "a 10-year plan", "10 pm" and "G20": many languages write these in words. "(40 miles)" may go. */
const inWords = (t: string) => t.replace(/\((?:about |around |nearly |roughly )?[\d.,]+ ?(?:miles?|km|kilomet(?:er|re)s?|feet|ft|inches|acres|hectares|pounds|lbs?|kg|°?[CF])\)|\bG(?:7|8|20|77)\b|\b\d{1,2}(?::00)? ?[ap]\.?m\b/gi, ' ').replace(/\b\d{1,2}(?:st|nd|rd|th)\b|\b(?:1[89]|20)\d0[’']?s\b|\b\d{2}[’']?s\b|\b\d{1,2}-(?=(?:year|month|week|day|hour|minute|member|man|woman|nation|point)\b)/g, ' ');
const THOUSAND = /\b(?:mil|mille|tausend|seribu|тысяч\p{L}*)\b|ألف|हजार|हज़ार|হাজার|వెయ్యి|వేల|ஆயிர|ആയിര/iu;
/** "14,000" may become "14 thousand", in any language. */
const shorter = (x: string) => (/^\d+0{6}$/.test(x) ? [x.slice(0, -6), x.slice(0, -3)] : /^\d+000$/.test(x) ? [x.slice(0, -3)] : []);
const SCRIPT: Record<string, RegExp> = { zh: /[\u4e00-\u9fff]/g, ja: /[\u3040-\u30ff\u4e00-\u9fff]/g, hi: /[\u0900-\u097f]/g, ar: /[\u0600-\u06ff]/g, bn: /[\u0980-\u09ff]/g, ru: /[\u0400-\u04ff]/g, te: /[\u0c00-\u0c7f]/g, ta: /[\u0b80-\u0bff]/g, ml: /[\u0d00-\u0d7f]/g };
/** A translation that lost a number, half of the sentence or the language is worse than the English original. */
export function sound(from: string, to: string, code: string): boolean {
  const t = to.trim(), letters = (t.match(/\p{L}/gu) ?? []).length, n = from.split(/\s+/).length;
  // "Luiz Inácio Lula da Silva" is the same in Spanish.
  if (!t || (t === from && n > 3 && !from.split(/\s+/).every((w) => /^\p{Lu}/u.test(w) || /^(?:da|de|do|dos|das|del|la|von|van|bin|al|el|of|the|and)$/.test(w))) || /(\S+)( \1){3}/.test(t)) return false;
  const own = SCRIPT[code] ? (t.match(SCRIPT[code]) ?? []).length : letters;
  if (letters && own < letters * (n < 4 ? 0.2 : 0.45)) return false;
  const size = code === 'zh' || code === 'ja' ? (t.length - (letters - own) * 0.8) / 1.7 : t.split(/\s+/).length;
  if (n > 5 && (size < n * 0.36 || size > n * 2.8)) return false;
  // Chinese and Japanese count large numbers in ten thousands, so "14,000" may become "1.4万".
  const have = numbers(t).join(' '), some = new Set(numbers(t));
  return numbers(inWords(from)).every((x) => have.includes(x) || shorter(x).some((y) => some.has(y)) || (x === '1000' && THOUSAND.test(t)) || ((code === 'zh' || code === 'ja') && x.length > 3 && x !== '' && !/^(19|20)\d\d$/.test(x)) || (x.length === 1 && n > 3));
}
/** Chinese has its own comma, colon and marks. The model often leaves the English ones. */
const WIDE: Record<string, string> = { ',': '，', ':': '：', ';': '；', '?': '？', '!': '！' };
export const dress = (t: string, code: string) => (code === 'zh' ? t.replace(/(?<=[\u4e00-\u9fff”’》）])\s*([,:;?!])\s*|\s*([,:;?!])\s*(?=[\u4e00-\u9fff“‘《（])/g, (m, a, b) => WIDE[a ?? b] ?? m) : t);
/** The full stop that we added goes away again. */
const undot = (from: string, to: string) => (/[.?!…]["”’')\]]*$/.test(from) ? to : to.replace(/\s*[.。।]$/, ''));

// ---- The words of the app itself ----

/** Names of countries, months and days come from the tables that every computer has. */
export function namesFor(code: string): Record<string, string> {
  const out: Record<string, string> = {}, land = new Intl.DisplayNames([code], { type: 'region' });
  for (const iso of Object.keys(COUNTRIES)) {
    let name: string | undefined;
    try { name = land.of(iso); } catch { continue; }
    if (!name || name === iso) continue;
    out[countryName(iso)] = name;
    out[inCountry(iso)] = name;
  }
  const at = (m: number, d: number) => new Date(Date.UTC(2026, m, d, 12)), day = (o: Intl.DateTimeFormatOptions, t: Date) => new Intl.DateTimeFormat(code === 'ar' ? 'ar-EG-u-nu-latn' : `${code}-u-nu-latn`, { timeZone: 'UTC', ...o }).format(t);
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  MONTHS.forEach((m, i) => {
    out[m] = day({ month: 'long' }, at(i, 9));
    out[m.slice(0, 3)] ??= day({ month: 'short' }, at(i, 9));
    // The 9th shows where the number goes: "9 de enero", "1月9日".
    const long = day({ day: 'numeric', month: 'long' }, at(i, 9));
    out[`{#} ${m}`] = long.replace(/(^|\D)9(?!\d)/, '$1{1}');
  });
  // 4 January 2026 is a Sunday.
  DAYS.forEach((d, i) => {
    const t = at(0, 4 + i);
    out[d] = day({ weekday: 'long' }, t);
    out[d.slice(0, 3)] ??= day({ weekday: 'short' }, t);
    out[`${d.slice(0, 3)} {#}`] = `${day({ weekday: 'short' }, t)} {1}`;
    out[`${d.slice(0, 3)}, {}`] = `${day({ weekday: 'short' }, t)}${code === 'zh' || code === 'ja' ? ' ' : ', '}{1}`;
    out[`${d}, {}`] = `${out[d]}${code === 'zh' || code === 'ja' ? ' ' : ', '}{1}`;
  });
  return out;
}

// ---- All of it ----

type Kept = Record<string, [string, number, number?]>;
/** Goes up when the check of a translation changes. Then every sentence that failed gets another try. */
const RULE = 2;

/** The first stories of the front page in a file of their own, thirty times smaller than the edition. */
export const startOf = ({ version, generatedAt, mode, counts, tongues, stories }: Edition): Edition => ({ version, generatedAt, mode, counts, tongues, part: true, stories: stories.filter((s) => !isSoft(s.topic)).slice(0, 12), opinions: [] });

export async function translate(minutes: number) {
  const started = Date.now(), until = started + minutes * 60000, out = SITE, keep = join(CACHE, 'lang');
  const e = JSON.parse(readFileSync(join(out, 'edition.json'), 'utf8')) as Edition, hour = Math.floor(Date.now() / 3.6e6);
  const { engine: base, tongues } = JSON.parse(readFileSync('newsroom/lang/models.json', 'utf8')) as { engine: NpmModel; tongues: Record<string, NpmModel | FileModel> };
  const keys = JSON.parse(readFileSync('newsroom/lang/keys.json', 'utf8')) as string[], only = process.env.TONGUES?.split(',');
  mkdirSync(keep, { recursive: true });
  mkdirSync(join(out, 'lang'), { recursive: true });
  if (!existsSync(join(HOME, 'engine', 'worker'))) await fromNpm(base, join(HOME, 'engine'));
  const landOf = (iso: string): Story[] => { try { return JSON.parse(readFileSync(join(out, 'land', `${iso}.json`), 'utf8')).stories; } catch { return []; } };
  const queue = TONGUES.map((t) => t.code).filter((c) => tongues[c] && (!only || only.includes(c))), done: string[] = [], notes: string[] = [];

  const one = async (code: string, ask: (job: { code: string; texts: string[] }) => Promise<string[]>) => {
    const dir = join(HOME, code), t0 = Date.now();
    if (!existsSync(join(dir, 'manifest.json'))) { const m = tongues[code]; await ('npm' in m ? fromNpm(m, dir) : fromMozilla(m, dir)); }
    const file = join(keep, `${code}.json`), kept: Kept = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
    const own = JSON.parse(readFileSync(`newsroom/lang/${code}.json`, 'utf8')) as Record<string, string>, ui = { ...namesFor(code), ...own };
    // What the app itself says and nobody has translated by hand. A text with a name or a number in it needs a hand.
    const lines = linesOf(e, (HOMES[code] ?? []).slice(0, 5).flatMap(landOf)), app = keys.filter((k) => !ui[k] && !/\{#?\}/.test(k)).flatMap((k) => sentences(k));
    // The words of the app come first. A page with half of its buttons in English looks broken.
    const all = [...new Set([...app, ...lines])], need = all.filter((t) => { const k = kept[hash(t)]; return !k || (!k[0] && k[2] !== RULE); });
    let made = 0, bad = 0;
    const left: string[] = [];
    for (let i = 0; i < need.length && Date.now() < until; i += 48) {
      const part = need.slice(i, i + 48), got = await ask({ code, texts: part.map(whole) });
      part.forEach((t, n) => { const x = dress(undot(t, got[n]?.replace(/\s+/g, ' ').trim() ?? ''), code), ok = sound(t, x, code); kept[hash(t)] = ok ? [x, hour] : ['', hour, RULE]; if (ok) made++; else { bad++; if (left.length < 400) left.push(`${t} => ${x || '(nothing)'}`); } });
    }
    const table: Record<string, string> = {};
    for (const t of all) { const k = kept[hash(t)]; if (k) { k[1] = hour; if (k[0]) table[hash(t)] = k[0]; } }
    for (const [k, [, at]] of Object.entries(kept)) if (hour - at > 24 * 10) delete kept[k];
    writeFileSync(file, JSON.stringify(kept));
    const first = e.stories[0], has = lines.filter((t) => table[hash(t)]).length;
    notes.push(`${code}: ${has} of ${lines.length} sentences, ${made} new and ${bad} left in English, in ${Math.round((Date.now() - t0) / 1000)} seconds. ${first ? table[hash(first.headline)] ?? '(first headline in English)' : ''}`);
    if (process.env.SHOW_LEFT) left.forEach((x) => notes.push(`${code} left: ${x}`));
    // Half a translation is worse than none.
    if (has < lines.length * 0.5) return;
    writeFileSync(join(out, 'lang', `${code}.json`), JSON.stringify({ code, at: e.generatedAt, ui, lines: table }));
    // For the very first visit: the words of the app and of the first stories.
    writeFileSync(join(out, 'lang', `${code}-start.json`), JSON.stringify({ code, at: e.generatedAt, part: true, ui, lines: Object.fromEntries([...app, ...linesOf(startOf(e))].flatMap((t) => { const h = hash(t); return table[h] ? [[h, table[h]]] : []; })) }));
    done.push(code);
  };

  await Promise.all(Array.from({ length: Math.min(cpus().length, queue.length) }, async () => {
    const w = new Worker(new URL(import.meta.url));
    const next = () => new Promise<{ out?: string[]; error?: string; ready?: boolean }>((ok, no) => { w.once('message', ok); w.once('error', no); });
    try {
      await next();
      for (let code = queue.shift(); code; code = queue.shift()) {
        try { await one(code, async (job) => { const answer = next(); w.postMessage(job); const x = await answer; w.removeAllListeners('error'); if (!x.out) throw new Error(x.error ?? 'no answer'); return x.out; }); }
        catch (err) { notes.push(`${code}: ${(err as Error).message}`); }
      }
    } catch (err) { notes.push(`A translator stopped: ${(err as Error).message}`); }
    await w.terminate();
  }));
  // Only what is really there is offered to readers.
  const all = { ...e, tongues: TONGUES.map((t) => t.code).filter((c) => done.includes(c)) };
  writeFileSync(join(out, 'edition.json'), JSON.stringify(all));
  writeFileSync(join(out, 'start.json'), JSON.stringify(startOf(all)));
  notes.sort().forEach(log);
  log(`${done.length} languages in ${Math.round((Date.now() - started) / 1000)} seconds, ${readdirSync(join(out, 'lang')).length} files`);
}

if (!isMainThread) void work();
else if (/translate\.mjs$/.test(process.argv[1] ?? '')) translate(Number(process.argv[2] ?? 12)).then(() => process.exit(0), (e) => { log(`Languages: ${(e as Error).message}`); process.exit(1); });
