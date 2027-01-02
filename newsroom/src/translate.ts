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
import { COUNTRIES, countryName, inCountry, placesIn } from '../../src/lib/geo';
import { HOMES, TONGUES } from '../../src/lib/lang';
import { sidesOf } from '../../src/lib/sides';
import { hash, sentences } from '../../src/lib/text';
import { isSoft } from '../../src/lib/topics';
import type { Edition, Opinion, Story } from '../../src/types';
import { comparer, Told, toldBy, where } from './alike';
import { calm, isWord } from './case';
import { mend } from './mend';
import { MONEY } from './money';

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

let hands: Set<string> | undefined;
/** A single hard word is what a machine gets wrong most. So one that no hand has translated yet stays out of the other languages. */
const byHandOnly = (l: Story['words']): string[] => { try { hands ??= new Set(Object.keys((JSON.parse(readFileSync('newsroom/lang/words.json', 'utf8')) as Record<string, Record<string, string>>).es)); } catch { hands = new Set(); } return l.filter((w) => hands!.has(w.term)).flatMap((w) => [w.term, w.meaning]); };
/** Every sentence that a reader can see, the most important ones first. */
export function linesOf(e: Edition, more: Story[] = []): string[] {
  const out = new Set<string>(), add = (...texts: (string | undefined | null)[]) => { for (const t of texts) if (t && /[A-Za-z]{2}/.test(t) && t.length < 900) for (const s of [t, ...sentences(t)]) if (s === t ? sentences(t).length < 2 : true) out.add(s.trim()); };
  const lead = (s: { headline: string; summary: string }) => add(s.headline, s.summary);
  const rest = (s: Story) => { const k = s.known, ws = s.ws ?? {}; add(ws.what?.text, ws.who?.text, ws.where?.text, ws.why?.text, ws.how?.text, ...(s.whys ?? []).flatMap((w) => [w.ask, w.text]), s.why, s.hook, s.background, s.next, ...(s.trail ?? []).map((x) => x.text), s.shift?.before, s.shift?.now, s.number?.label, k?.why?.text, ...(k?.context ?? []).map((x) => x.text), ...(k?.facts ?? []).map((x) => x.text), ...(s.who ?? []).flatMap((w) => [w.name, w.text]), ...s.points.map((p) => p.split(': ').slice(1).join(': ') || p), ...byHandOnly(s.words), s.aid?.title, ...(s.aid?.items ?? []).flatMap((x) => ('text' in x ? [x.text] : [x.label]))); };
  const behind = (o: Opinion) => add(o.means?.text, ...o.points, ...byHandOnly(o.words), o.other?.text, ...(o.known?.context ?? []).map((x) => x.text), ...(o.reads ?? []).flatMap((r) => [r.title, r.text]));
  for (const b of e.big ?? []) add(b.headline, b.text);
  for (const r of e.game?.rounds ?? []) add(r.text, r.headline);
  for (const q of e.quiz ?? []) add(q.q, ...q.options, q.why);
  for (const d of e.daily ?? []) add(d.fact?.text, ...d.then.map((t) => t.text));
  e.stories.forEach(lead);
  if (e.day) add(e.day.lead, ...e.day.lines.map((l) => l.text), ...e.day.numbers.map((n) => n.label));
  e.stories.forEach(rest);
  for (const o of e.opinions) { add(o.takeaway); lead(o); }
  for (const f of e.facts ?? []) add(f.claim, f.truth);
  if (e.week) add(e.week.lead, ...e.week.threads.flatMap((t) => [t.title, ...t.steps.map((x) => x.text)]), ...e.week.more.map((m) => m.text), ...e.week.numbers.map((n) => n.label));
  for (const c of e.coming ?? []) add(c.text, c.when);
  (e.good ?? []).forEach(lead);
  (e.lands ?? []).forEach(lead);
  e.opinions.forEach(behind);
  // How papers in other countries put the same news.
  for (const s of e.stories) add(...sidesOf(s).map((x) => x.ref.title));
  (e.good ?? []).forEach(rest);
  (e.lands ?? []).forEach(rest);
  more.forEach(lead);
  // What the papers wrote above their own reports, for the sheet with the sources.
  for (const s of e.stories.slice(0, 60)) add(...s.sources.slice(0, 4).map((x) => x.title), ...(s.more ?? []).map((x) => x.title));
  return [...out];
}

/** Who does things in headlines: "Ministers to meet in Geneva". */
const WHO = /^(?:ministers?|governments?|police|courts?|presidents?|premier|officials|parliament|airlines?|company|companies|regulators?|council|authorities|lawmakers|senators?|troops|forces|army|navy|leaders?|states?|city|schools?|banks?|party|parties|firms?|clubs?|coach|teachers|doctors|nurses|workers|unions?|farmers|students|scientists|astronauts|families|voters|judges?|prosecutors?|king|queen|prince|pope|actor|singer|star|striker|captain|owner|owners|boss|chief|head|mayor|governor|envoys?|ambassador|team|teams|foreign|prime|central|supreme|high|health|finance|defen[cs]e|interior|and|of|the)$/i;
const DOES = 'visit|meet|hold|launch|cut|ban|pay|send|host|join|buy|sell|open|close|build|end|begin|start|stop|leave|return|resume|sign|raise|lower|increase|reduce|become|get|give|take|make|face|play|lead|run|step|resign|retire|vote|debate|discuss|address|attend|deliver|deploy|withdraw|impose|lift|extend|expand|review|consider|seek|use|allow|require|introduce|present|release|publish|unveil|announce|appeal|sue|undergo|miss|debut|tour|perform|receive|award|invest|hire|lay|slash|scrap|replace|restore|reopen|suspend|investigate|probe|question|testify|appear|go|come|fly|move|merge|acquire|offer|provide|supply|train|arm|back|support|help|dispose|tighten|roll|phase|boost|double|triple|cost|hit|reach|rise|fall|drop|grow|shrink|overhaul|recognise|recognize|create|establish|set|hand|free|transfer|bring|add|share|spend|remove|restrict|relocate|evacuate|celebrate|mark|honou?r|compete|fight|defend|challenge|block|approve|reject|issue|grant|charge|try|continue|keep|stay|remain|produce|export|import|switch|upgrade|renew|revive';
/** The short words of headlines. The translators learned from other texts, and take a coach for a trainer and a truce for a truck. */
const EASY: [RegExp, string | ((...m: string[]) => string)][] = [
  [/\bPOWs\b/g, 'prisoners of war'], [/\bPOW\b/g, 'prisoner of war'], [/\btruce(s?)\b/g, 'ceasefire$1'], [/\bTruce(s?)\b/g, 'Ceasefire$1'], [/\bquake(s?)\b/g, 'earthquake$1'], [/\bQuake(s?)\b/g, 'Earthquake$1'], [/\bcop(s?)\b/g, 'police officer$1'],
  [/\bvow(s|ed)?(?= (?:to|that)\b)/g, 'promise$1'], [/\bpromiseed\b/g, 'promised'], [/\bmulls\b/g, 'considers'], [/\bmulling\b/g, 'considering'], [/\bmulled\b(?! wine)/g, 'considered'], [/\bweighs\b(?! (?:on|in|\d))/g, 'considers'],
  // A storm slams a coast, and a minister slams a rival.
  [/(?<!Grand )\bslam(s|med)\b(?! (?:into|shut|on|the door))/g, (_, e: string, at: string, all: string) => (/\b(?:storms?|hurricane|typhoon|cyclone|blizzards?|tornado(?:es)?|earthquakes?|floods?|waves?|heatwave|car|truck|bus|plane|train|lorry|jet)\b/i.test(all.slice(0, Number(at))) ? (e === 's' ? 'hits' : 'hit') : e === 's' ? 'strongly criticises' : 'strongly criticised')], [/\bhails\b/g, 'praises'], [/\bhailed\b(?! (?:from|a cab|a taxi))/g, 'praised'], [/\btouts\b/g, 'praises'],
  [/\b(?:nabs|nabbed)\b/g, (m) => (m === 'nabs' ? 'arrests' : 'arrested')], [/\bwoes\b/g, 'problems'], [/\bblizzard(s?)\b/g, 'snowstorm$1'], [/\brattled\b/g, 'shaken'], [/\brattles\b/g, 'shakes'], [/\bconundrum\b/g, 'puzzle'], [/\bexec(s?)\b/g, 'executive$1'], [/\bmartyred\b/g, 'killed'], [/\bousts\b/g, 'removes from office'], [/\bousted\b/g, 'removed from office'], [/\binks\b/g, 'signs'],
  [/\bbrace(s?) for\b/g, 'prepare$1 for'], [/\bbracing for\b/g, 'preparing for'], [/\bdubs\b/g, 'calls'], [/\bdubbed\b(?! in\b)/g, 'called'], [/\bgunned down\b/g, 'shot dead'], [/\bguns down\b/g, 'shoots dead'],
  [/\bkick(s|ed)? off\b/g, 'start$1'], [/\bstartsed\b/g, 'started'], [/\blocked and loaded\b|\bloaded and locked\b/gi, 'armed and ready'], [/\b(row|spat)(?= (?:over|with|about|between)\b)/g, 'dispute'],
  [/\bin (?:a )?bid to\b/g, 'in an attempt to'], [/\bbid(?= to\b)/g, 'attempt'], [/\bhikes(?= (?:tariffs?|prices?|rates?|tax(?:es)?|fees?|wages|fares?|duties|interest)\b)/g, 'raises'], [/\b(price|rate|tax|tariff|fee|fare|wage|toll) hike(s?)\b/gi, '$1 increase$2'],
  [/\b(?:ring|usher)(s?) in (?=(?:the )?(?:New Year|20\d\d)\b)/g, 'welcome$1 '], [/\b(?:ringing|ushering) in (?=(?:the )?(?:New Year|20\d\d)\b)/g, 'welcoming '], [/\b(?:rang|ushered) in (?=(?:the )?(?:New Year|20\d\d)\b)/g, 'welcomed '],
  [/\bswap(s|ped)?\b(?=(?: [\w,’'-]+){0,5} (?:prisoners?|POWs|hostages|detainees|captives|bodies)\b)/g, (_, e: string) => `exchange${e === 'ped' ? 'd' : e ?? ''}`],
  [/\b([Aa]|[Oo]ne|[Tt]wo|[Tt]hree|[Ff]our|[Ff]ive|[Tt]en|\d+) (years?|months?|weeks?) on from\b/g, '$1 $2 after'], [/\b([Aa]|[Oo]ne|[Tt]wo|[Tt]hree|[Ff]our|[Ff]ive|[Tt]en|\d+) (years?|months?|weeks?) on(?=\s*[,:;.–—]|$)/g, '$1 $2 later'],
  [/\btaps\b(?! (?:into|on|out|at|water))/g, 'appoints'], [/\btapped\b(?= (?:as|to (?:lead|head|run|serve|replace|be))\b)/g, 'chosen'],
  [/\bno-confidence (motion|vote)\b/g, '$1 of no confidence'], [/\b(?:a )?(motion|vote) of no confidence\b/g, 'a $1 of no confidence'], [/\bunder-(fives|tens|twelves|\d+s)\b/g, (_, n: string) => `children under ${{ fives: 'five', tens: 'ten', twelves: 'twelve' }[n] ?? n.slice(0, -1)}`],
  [/\beye(s?)(?= (?:second|third|fourth|first|top|a|an|the|new|more|another|big|historic|final|title|victory|win|record|return|comeback|glory)\b)/g, 'aim$1 for'],
  // "Survivors mark the fire a year on": they remember it, they do not draw on it.
  [/\b[Mm]ark(s|ed|ing)?(?= (?:[\w’'-]+ ){0,6}(?:anniversary|centenary|(?:a|one|two|three|four|five|ten|\d+) years? (?:on|since|after|later)|years (?:on|since|after|later)|Independence Day|Victory Day|Remembrance Day|Memorial Day)\b)/g, (m: string, e: string, _at: string, all: string) => {
    const sad = /\b(?:fires?|attacks?|disaster|massacre|tragedy|victims?|dead|deaths?|crash|earthquake|tsunami|genocide|killings?|murders?|bombings?|floods?|shooting|war|blast|explosion|siege|famine|hurricane|cyclone)\b/i.test(String(all)), verb = sad ? 'remember' : 'commemorate', out = e === 'ed' ? (sad ? 'remembered' : 'commemorated') : e === 'ing' ? (sad ? 'remembering' : 'commemorating') : `${verb}${e === 's' ? 's' : ''}`;
    return m[0] === 'M' ? out[0].toUpperCase() + out.slice(1) : out;
  }],
  [/\bstep(s|ped|ping)? down\b(?! (?:from the (?:bus|train|plane|podium|stage)|the (?:stairs|steps)))/gi, (m, e?: string) => `${m[0] === 'S' ? 'R' : 'r'}esign${e === 'ped' ? 'ed' : e ?? ''}`], [/\b(?:stood|stands) down(?= (?:as|over|after|amid|pending|while)\b)/g, 'suspended'],
  [/\bfrom today$/g, 'starting today'], [/\btried and tested\b/gi, 'tested'], [/\bflashpoint\b(?! (?:between|in|for|of)\b)/g, 'troubled'], [/\bmake ((?:your|our|my|their) (?:[\w’'-]+ ){0,3}resolutions?) stick\b/g, 'keep $1'],
  [/\b(two|three|four|five|six|seven|eight|nine|ten|\d+) stories of\b/gi, '$1 stories about'], [/(?<=[a-z]) set for (?=(?:two|three|another|a|an|more|new|record|further|big|huge|massive|sharp) )/g, ' about to see '],
  [/\benters (?:into )?force\b/g, 'comes into force'], [/\bentered (?:into )?force\b/g, 'came into force'], [/\bentering (?:into )?force\b/g, 'coming into force'], [/\battendees\b/g, 'participants'], [/\bbereaved(?= (?:commemorate|remember|gather|demand|say|call|urge|families))/g, (_, at: number | string, all: string) => (String(all).slice(Number(at)).startsWith('bereaved families') ? 'bereaved' : 'bereaved families')],
  [/\bN\. ?Korea(n?)\b/g, 'North Korea$1'], [/\bS\. ?Korea(n?)\b/g, 'South Korea$1'], [/\bpushed (?:back )?to (?=(?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day|next|January|February|March|April|June|July|August|September|October|November|December)/g, 'postponed to '], [/\bweather forces\b/g, 'bad weather causes'],
  [/\bpeaks (?=(?:on )?(?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day\b|this (?:week|month|weekend|year)|tonight|today|tomorrow)/g, 'reaches its peak '],
  // "bans children from social media" becomes, word by word, "forbids children out of social media".
  [/\b(ban(?:s|ned|ning)?) ((?:(?:all|young|school|primary school|secondary school) )?(?:children|teens|teenagers|minors|kids|pupils|students|under-\d+s)(?: (?:under|below|younger than|aged under)(?: the age of)? \d+| aged \d+ (?:and|or) (?:under|younger))?) from (?:using )?(social media|smartphones|mobile phones|phones|TikTok|Instagram|YouTube|energy drinks|vaping|vapes)\b/g, '$1 $3 for $2'],
  // "peaks Sunday": the day needs its "on".
  [/(?<=\b(?:peak|hits?|arrives?|opens?|begins?|starts?|ends?|votes?|meets?|returns?|launches|due|expected|held|released|killed|died|dies|closed|closes|reopens?|resumes?|airs?|premieres?|lands?|plays?|faces?) )((?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day)\b(?! (?:night|morning|evening|afternoon|Times|Mail|Mirror|Express|Telegraph|World))/g, 'on $1'],
  // "says US working to get them out": the US is working.
  [/\b(says?|said|claims?|insists?|believes?) ((?:the )?(?:US|UK|EU|UN|NATO|[A-Z][a-z]+(?:n|l|a|e|y|o|i|t|d)?)) (working|planning|considering|preparing|looking|trying|seeking|ready|willing|prepared|open) (?=to\b|for\b)/g, '$1 $2 is $3 '],
  // An outbreak that "surpasses 14,000 cases" has, in some languages, overcome them.
  [/\b(?:surpasses|tops|exceeds|surges past|passes) (?=(?:US)?[$£€₹]?\d)/g, 'reaches more than '], [/\b(?:surpassed|topped|exceeded) (?=(?:US)?[$£€₹]?\d)/g, 'reached more than '],
  // "says 'nothing imminent' on attacks on Iran"
  [/\b(says?|said) (['‘“"][^'’”"]{3,60}['’”"]) on (?=(?:[\p{L}’'-]+ ){0,2}(?:attacks?|strikes?|talks?|deals?|tariffs?|plans?)\b)/gu, '$1 $2 about '],
  // The House is a part of the parliament of the United States, and no building.
  [/\b(?:US |U\.S\. )?House (Democrats|Republicans|GOP)\b/g, (_, w: string) => `${w === 'GOP' ? 'Republicans' : w} in the US House of Representatives`], [/(?<!\b(?:White|Full|Upper|Lower|Crown|Opera|Royal|Fashion|Safe|Open|Ohio|Texas|Florida|State) )\b(?:US |U\.S\. )?House (?=(?:passes|approves|rejects|votes|backs|blocks|speaker|Speaker|panel|committee)\b)/g, 'US House of Representatives '], [/\bGOP\b/g, 'Republicans'], [/\bwar powers\b/g, 'powers to wage war'],
  // "Taiz residents tormented by fear" needs its "are", or the translators look for another verb.
  [/^((?:In \p{Lu}[\p{L} ]{2,20}, )?(?:[\p{L}’'-]+ ){1,5}?)(tormented|haunted|gripped|plagued|rocked|overshadowed|paralysed|paralyzed|angered|stunned|divided) (?=(?:by|over)(?: [\p{L}\d’'-]+){1,7}$)/gu, (m, who: string, how: string) => (/\b(?:is|are|was|were|be|been|has|have|had|who|that|which)\b/.test(m) ? m : `${who}${/(?:s|people|men|women|children|families|police)$/i.test(who.trim()) && !/(?:ss|us|is)$/i.test(who.trim()) ? 'are' : 'is'} ${how} `)],
  [/\bcoach(?= (?:bound|carrying|crash|plunge|skidded|overturned|that (?:was )?carr|with \d+ (?:people|passengers|tourists)|was (?:travell?ing|carrying|heading|on its way)))/g, 'bus'], [/\b(tour|tourist|passenger|long-distance) coach\b/gi, '$1 bus'],
];
/** "Trump weighs more strikes" is about bombs, and "Nurses plan more strikes" is about pay. Without help the translators take one for the other. */
const WAR = /\b(?:iran\w*|israel\w*|houthis?|hezbollah|hamas|gaza|ukrain\w*|russia\w*|cuba\w*|havana|tehran|yemen\w*|syria\w*|lebanon|lebanese|beirut|kyiv|moscow|sudan\w*|taliban|pentagon|military|missiles?|drones?|air|war|troops|army|navy|naval|bomb\w*|militants?|rebels|islamic state|jihad\w*|nuclear|retaliat\w*|ceasefire|truce|strait|trump|hegseth|defen[cs]e|cross-border|killed|casualties|precision|targets?|targeted|targeting)\b/i;
const WORK = /\b(?:unions?|workers?|staff|teachers?|nurses?|doctors?|pilots|drivers|pay|wages?|walkouts?|walk out|industrial action|picket\w*|general strike|hunger|transport strike|rail strike|lightning|strikers?|strikeouts?|strike rate|wickets?|bowler|batter|batsman|innings|goals?|asuu|lecturers|employees|labou?r)\b/i;
const fight = (t: string): string => {
  let s = t.replace(/\b(strikes|strike|struck) (?=(?:a |an |the )?(?:\w+ )?(?:deals?|agreement|balance|bargain|chord|pact)\b)/g, (_, w: string) => (w === 'strikes' ? 'reaches ' : w === 'struck' ? 'reached ' : 'reach ')).replace(/\b(earthquake|storm|hurricane|cyclone|typhoon|disaster|tragedy|tornado|tsunami) (strikes|struck)\b/gi, (_, w: string, v: string) => `${w} ${v === 'struck' ? 'hit' : 'hits'}`);
  if (/\bstr(?:ikes?|iking|uck)\b/i.test(s) && WAR.test(s) && !WORK.test(s)) s = s.replace(/\b(?<!air |Air |first |pre-emptive |preemptive )strikes\b(?! out)/g, 'attacks').replace(/\bStrikes\b/g, 'Attacks').replace(/\b(?<!air |Air |strike |pre-emptive |preemptive )strike\b(?! (?:force|group|package|price|out))/g, 'attack').replace(/\bstruck\b(?! (?:by|down|me|him|her|off|out|up))/g, 'hit').replace(/\b(an? )(attack)\b/g, 'an $2');
  // "US defends Cuba attack": without help, Cuba attacks.
  return s.replace(/(?<=\b(?:on|after|over|about|of|defends?|defended|defending|condemns?|condemned|condemning|considers?|considering|plans?|planning|orders?|ordered|denounces?|denounced|justif(?:y|ies|ied)|new|more|fresh|further|possible|potential|major|US|U\.S\.|Israeli|American|Russian|for|before|amid|following|against|despite|criticises|supports?|opposes?|resuming|Trump's|Trump’s|Israel's|Israel’s|America's|America’s|Putin's|Putin’s) )(\p{Lu}[\p{L}-]+) (attacks?|air strikes?|airstrikes?)\b(?! (?:\p{Lu}|on\b))/gu, (all, place: string, what: string) => (placesIn(place).length && !/(?:an|ian|ish|ese|eli|i)$/.test(place.replace(/^(?:Iran|Sudan|Japan|Pakistan|Afghanistan|Taiwan|Lebanon|Azerbaijan|Brunei|Mali|Haiti|Fiji|Karachi|Delhi|Dubai|Abu Dhabi|Kazakhstan|Uzbekistan|Turkmenistan|Tajikistan|Kyrgyzstan|Oman|Jordan|Bhutan|Yerevan)$/, '')) ? `${what} on ${place}` : all));
};
/** "65 dead as avalanche buries village": read fast, people died as a village. With "an avalanche" and "a village" that is over. */
const THING = 'avalanche|earthquake|storm|snowstorm|cyclone|hurricane|typhoon|tornado|flood|landslide|mudslide|wildfire|fire|blaze|explosion|blast|bomb|shooting|attack|strike|raid|crash|collision|derailment|leak|outage|blackout|shortage|crisis|scandal|drought|heatwave|outbreak|virus|disease|plane|jet|aircraft|helicopter|drone|missile|rocket|ship|boat|ferry|tanker|vessel|train|bus|car|truck|lorry|building|tower|bridge|dam|roof|wall|ceiling|stage|balcony|crane|mine|volcano|gunman|man|woman|boy|girl|driver|pilot|soldier|judge|court|jury|panel|committee|regulator|watchdog|report|study|survey|poll|bank|company|airline|airport|hospital|school|factory|union|club|team|striker|strike|protest|rally|row|dispute|war|conflict|battle|fight|deal|ceasefire|agreement|pact|treaty|summit|deadline|ban|tariff|tax|law|bill|budget|vote|election|referendum|trial|investigation|inquiry|lawsuit|campaign|festival|comet|asteroid|satellite|spacecraft|probe|whale|shark|crocodile|tiger|elephant|bear|dog|recession|slump|rally|boom|wave|surge|village|town|city|house|home|hotel|market|camp|base|plant|road|highway|tunnel|crowd|group|child|tourist|resort|island|stadium|church|mosque|temple|apartment|neighbou?rhood|convoy|pipeline|refinery|port|power station|power plant';
const a = (x: string) => `${/^(?:[aeio]|u(?!ni|se|sa|k\b))/i.test(x) ? 'an' : 'a'} ${x}`;
const AS = new RegExp(`\\b(as|after|when|while|because|whether) ((?:(?:huge|big|massive|major|powerful|strong|deadly|severe|new|second|third|rare|giant|small|cargo|passenger|oil|gas|school|police|car|bus|train|plane|winter|snow|forest|house|factory|military|army|fighter|cruise|suicide|roadside|power) )?(?:${THING})) (?=(?:[a-z]+(?:s|ed)|hit|struck|fell|sank|broke|burst|crashed)\\b)(?!was\\b|is\\b)`, 'g');
const OF = new RegExp(`\\b([a-z]{3,}(?:s|ed)|near|on|in|at) (${THING})(?= (?:in|on|at|near|off|of|outside|along|and|during|after|before|with|by|from|to|that|where)\\b|[,.;]|$)`, 'g');
/** "as Russian-made S-400s removed": who removed what? With "are" it is clear. */
const DONE = /(?<!\b(?:known|named|described|seen|such|well|much|far|long|soon|same|serves?|served|works?|worked|appointed|elected|regarded|just) )\b(as|while) ((?:[\p{L}\d'’-]+ ){1,5}?)(removed|attacked|arrested|killed|injured|jailed|charged|launched|approved|cancell?ed|postponed|suspended|delayed|lifted|imposed|announced|released|freed|found|damaged|destroyed|evacuated|rescued|stolen|leaked|seized|blocked|banned|reopened|closed|detained|deported|displaced|stranded|grounded)(?= (?:in|on|at|by|from|near|over|for|during|amid|after|to|across)\b|[.,;]|$)/gu;
/** "says 18 soldiers killed in clashes": they were killed. */
const SAID = new RegExp(DONE.source.replace('(as|while)', '(says|said|say|claims|confirms|reports)').replace('removed|attacked|', 'removed|attacked|wounded|'), 'gu');
const were = (t: string) => t.replace(SAID, (all, w: string, who: string, did: string) => (/\b(?:is|are|was|were|be|been|has|have|had|gets?|got|and|or|that|who|which|it|he|she|they|we)\b/.test(who) || /(?<![\p{L}-])\p{Ll}+(?:s|ed) \S/u.test(who.replace(/^(?:\d[\d,.]*|[a-z]+) (?=[a-z]+s $)/, '')) ? all : `${w} ${who}${/(?:s|people|men|women|children) $/.test(who) && !/(?:ss|us|is) $/.test(who) ? 'were' : 'was'} ${did}`));
const passive = (t: string) => were(t).replace(DONE, (all, w: string, who: string, did: string) => (/\b(?:is|are|was|were|be|been|has|have|had|gets?|says?|and|or|that|who|which)\b/.test(who) || /(?<![\p{L}-])\p{Ll}+(?:s|ed) \S/u.test(who) ? all : `${w} ${who}${/s $/.test(who) && !/(?:ss|us|is) $/.test(who) ? 'are' : 'is'} ${did}`));
const articles = (t: string) => passive(t).replace(AS, (_, w: string, x: string) => `${w} ${a(x)} `).replace(/^(.*?\b(?:as|after|when|while|because) an? [^,;]*)$/, (all) => all.replace(/\b(as|after|when|while|because) an? .*$/, (rest) => rest.replace(OF, (m, v: string, x: string) => (/^(?:as|this|his|its|was|is|has|us)$/.test(v) || /^(?:home|school|court|church|war|fire|strike)$/.test(x) ? m : `${v} ${a(x)}`))));
/** "With Trump, Putin" and "sanctions, restrictions": headlines save the word "and", and then Putin is another sentence. */
const joined = (t: string) => t
  .replace(/(?<=\b(?:with|between|from|by|of|for|against|and) )((?:\p{Lu}[\p{L}’'-]+)(?: \p{Lu}[\p{L}’'-]+){0,2}), ((?:\p{Lu}[\p{L}’'-]+)(?: \p{Lu}[\p{L}’'-]+){0,2})(?= \p{Ll}|[.]?$)/gu, (all, x: string, y: string) => { const p = placesIn(x)[0], q = placesIn(y)[0]; return (!p && !q) || (p && q && p !== q) ? `${x} and ${y}` : all; })
  .replace(/\b(\p{Ll}{3,}s), (\p{Ll}{3,}s)(?= (?:as|in|on|at|after|for|from|to|over|by|with|amid|during|of|near|against|before)\b|[.]?$)/gu, (all, x: string, y: string) => (isWord(x) && isWord(y) ? `${x} and ${y}` : all));
/** Headlines are written short, and the translators then guess. "FMs to meet" becomes "Foreign ministers will meet", and "$1.2b" becomes "$1.2 billion". */
export function fuller(text: string): string {
  let t = calm(text)
    .replace(/([$£€¥₹]\s?\d[\d,.]*)\s?-?(bn|b|tn|trn|mn|m|k)\b(?!\.)/gi, (_, n: string, k: string) => `${n} ${{ b: 'billion', t: 'trillion', m: 'million', k: 'thousand' }[k[0].toLowerCase()]}`)
    .replace(/\bRs\.?\s?(\d[\d,.]*\d|\d)(?:\s?(crores?|lakhs?|million|billion|trillion|thousand|cr|bn|mn|m|b)\b)?(?=[\s,.;:)'’-]|$)/gi, (_, n: string, k?: string) => `${n}${k ? ` ${({ cr: 'crore', crores: 'crore', lakhs: 'lakh', bn: 'billion', b: 'billion', mn: 'million', m: 'million' } as Record<string, string>)[k.toLowerCase()] ?? k.toLowerCase()}` : ''} rupees`)
    .replace(/\bspox\b/gi, 'spokesperson').replace(/\bDems\b/g, 'Democrats').replace(/\bFMs\b/g, 'foreign ministers').replace(/\bFM(?= (?:[A-Z]|says|meets|calls|urges|warns|visits|arrives|holds))/g, 'Foreign Minister').replace(/\bPMs\b/g, 'prime ministers').replace(/\b[Gg]ovt\b\.?/g, (x) => (x[0] === 'G' ? 'Government' : 'government'))
    .replace(/(^|[:;] )World (?:sees|rings|ushers) in (?=20\d\d|(?:the )?New Year)/g, '$1The world welcomes ').replace(/(^|[:;] )World (?=(?:welcomes?|celebrates?|leaders|powers|reacts|marks|faces|watches|waits)\b)/g, '$1The world ').replace(/The world (?=leaders|powers)/g, 'World ')
    .replace(/\b(\d[\d,.]*|dozens|hundreds|thousands|scores)( [a-z]+)? feared (killed|dead|drowned|trapped|missing|lost)\b/gi, (_, n: string, who: string | undefined, how: string) => `${n}${who ?? ' people'} are feared ${how === 'killed' ? 'dead' : how}`);
  t = fight(t);
  for (const [re, to] of EASY) t = t.replace(re, to as string);
  // A toll is a road charge, unless people died.
  if (/\b(?:dead|deaths?|died|killed|missing|avalanche|earthquake|floods?|crash|attack|storm|cyclone|typhoon|blast|fire)\b/i.test(t)) t = t.replace(/(?<!death )\btoll\b(?! (?:road|plaza|increase|gate|booth|free|bridge))/g, 'death toll');
  // "Murder probe launched", but not the one that flies to Mars.
  if (!/\b(?:space|lunar|moon|mars|nasa|solar|venus|jupiter|orbit|spacecraft)\b/i.test(t)) t = t.replace(/\bprobe\b(?! (?:the|a|an|into the \w+ of)\b)/g, 'investigation');
  t = joined(articles(t));
  t = t.replace(/^[a-z]/, (c) => c.toUpperCase());
  // "Trump to visit China" is about the future, and "Plan to ban cars fails" is not.
  const m = new RegExp(`^((?:[\\p{L}.’'-]+,? ){1,6}?)to (?=(?:${DOES})\\b)`, 'u').exec(t);
  if (m && m[1].trim().split(/\s+/).every((w, i) => { const x = w.replace(/,$/, ''); return WHO.test(x) || (/^\p{Lu}/u.test(x) && !(isWord(x) && !i)); }) && !/^(?:and|of|the)\s*$/i.test(m[1])) t = `${m[1]}will ${t.slice(m[0].length)}`;
  return t;
}
const ENDS = /[.?!…]["”’')\]]*$/;
/** With a full stop behind it, a headline becomes a stiff sentence, and in Chinese or Hindi often a wrong one. Without it, the models write a headline. The smallest models need the stop. */
const STOP = new Set(['ml', 'te', 'ta']);
/** Headlines leave words out, and the models are used to whole sentences. "Russia, Ukraine swap prisoners" becomes "Russia and Ukraine swap prisoners." */
export const whole = (t: string, stop = true) => {
  const s = fuller(t).replace(/\bU\.S\.(A\.)?/g, 'US').replace(/\bU\.N\./g, 'UN').replace(/\bU\.K\./g, 'UK').replace(/\bE\.U\./g, 'EU').replace(/\b(Dr|Mr|Mrs|Ms|St|Gen|Sen|Gov|Rep|Lt|Col|Prof)\. (?=[A-Z])/g, '$1 ')
    .replace(/^([A-Z][\w.’'-]+(?: [A-Z][\w.’'-]+)*), ([A-Z][\w.’'-]+(?: [A-Z][\w.’'-]+)*) (?=[a-z])/, '$1 and $2 ');
  return !stop || ENDS.test(s) ? s : `${s}.`;
};
/** The same without brackets and quotation marks, for a sentence that came back damaged. */
const simpler = (t: string) => t.replace(/\s*\([^()]{0,90}\)/g, '').replace(/[“”"]/g, '').replace(/\s[–—]\s/g, ', ').replace(/\s+/g, ' ').trim();
const DIGITS = '٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹०१२३४५६७८९০১২৩৪৫৬৭৮৯௦௧௨௩௪௫௬௭௮௯౦౧౨౩౪౫౬౭౮౯൦൧൨൩൪൫൬൭൮൯';
const latin = (t: string) => t.replace(/[^\x00-\x7f]/g, (c) => { const i = DIGITS.indexOf(c); return i < 0 ? c : String(i % 10); });
/** "10,000", "10 000" and "1,00,000" are one number each. "December 31, 2026" holds two. */
const numbers = (t: string) => (latin(t).replace(/(\d{1,2}):(\d\d)(?!\d)/g, '$1 | $2').match(/\d+(?:[.,'’\u00a0\u202f ]\d{2,3}(?!\d))*(?:[.,:]\d+)?/g) ?? []).map((n) => n.replace(/\D/g, ''));
/** "The 17th president", "the 1980s", "under-16s", "a 10-year plan", "10 pm" and "G20": many languages write these in words. "(40 miles)" may go. */
const inWords = (t: string) => t.replace(/\bcovid-?19\b|\bT20I?s?\b|(?<=\b(?:in|of|out of) )10\b(?! )/gi, ' ').replace(/\b(\w+ in) 10\b/g, '$1').replace(/\b\d{1,2}[:.](\d\d) ?[ap]\.?m\b/gi, '| $1').replace(/\((?:about |around |nearly |roughly )?[\d.,]+ ?(?:miles?|km|kilomet(?:er|re)s?|feet|ft|inches|acres|hectares|pounds|lbs?|kg|°?[CF])\)|\bG(?:7|8|20|77)\b|\b\d{1,2}(?::00)? ?[ap]\.?m\b/gi, ' ').replace(/\b\d{1,2}(?:st|nd|rd|th)\b|\b(?:1[89]|20)\d0[’']?s\b|\b\d{2}[’']?s\b|\b\d{1,2}-(?=(?:year|month|week|day|hour|minute|member|man|woman|nation|point)\b)/g, ' ');
const THOUSAND = /\b(?:mil|mille|tausend|seribu|тысяч\p{L}*)\b|ألف|हजार|हज़ार|হাজার|వెయ్యి|వేల|ஆயிர|ആയിര/iu;
/** "14,000" may become "14 thousand", in any language. */
const shorter = (x: string) => (/^\d+0{6}$/.test(x) ? [x.slice(0, -6), x.slice(0, -3)] : /^\d+000$/.test(x) ? [x.slice(0, -3)] : []);
const MANY: Record<string, number> = { thousand: 1e3, lakh: 1e5, million: 1e6, mn: 1e6, m: 1e6, crore: 1e7, billion: 1e9, bn: 1e9, b: 1e9, trillion: 1e12, tn: 1e12 }, EAST: Record<string, number> = { 千: 1e3, 万: 1e4, 萬: 1e4, 亿: 1e8, 億: 1e8, 兆: 1e12 };
const value = (t: string) => Number(t.replace(/,/g, '').replace(/\.$/, ''));
/** Chinese and Japanese count in ten thousands and hundred millions: "$350 million" is "3.5亿" and "3億5000万". */
const eastern = (t: string): number[] => [...latin(t).matchAll(/(\d[\d,.]*)\s*(千|百)?(万|萬|亿|億|兆)(?:(\d[\d,.]*)\s*(千)?(万|萬|億|亿))?(\d[\d,]*)?/g)].map((m) => value(m[1]) * (m[2] === '千' ? 1e3 : m[2] === '百' ? 100 : 1) * EAST[m[3]] + (m[4] ? value(m[4]) * (m[5] ? 1e3 : 1) * EAST[m[6]] : 0) + (m[7] ? value(m[7]) : 0));
/** 37 is 三十七, and 100 is 百. */
const inHan = (x: number): string => { const d = '〇一二三四五六七八九'; return x === 100 ? '百' : x > 99 || x < 10 || x % 1 ? '\0' : `${x > 19 ? d[Math.floor(x / 10)] : ''}十${x % 10 ? d[x % 10] : ''}`; };
const SCRIPT: Record<string, RegExp> = { zh: /[\u4e00-\u9fff]/g, ja: /[\u3040-\u30ff\u4e00-\u9fff]/g, hi: /[\u0900-\u097f]/g, ar: /[\u0600-\u06ff]/g, bn: /[\u0980-\u09ff]/g, ru: /[\u0400-\u04ff]/g, te: /[\u0c00-\u0c7f]/g, ta: /[\u0b80-\u0bff]/g, ml: /[\u0d00-\u0d7f]/g };
/** Small Latin words that may stand in any language: units, and the small words inside of a name such as "House of the Dragon". */
const UNIT = /^(?:km|kg|cm|mm|ml|mg|mph|kmh|kwh|mw|gw|am|pm|bn|mn|tn|gb|tb|mb|hz|www|com|org|net)$/i, INNER = /^(?:of|the|and|on|for|in|to|a|an|at|by|with|from|de|la|du|des|del|da|do|dos|das|von|van|der|den|di|y|e|et|le|les|el|al|bin|bint|ibn|un|und)$/;
/** English words that the translator did not know and left as they were: "शक्तिशाली blizzard", "Gucci exec извинился". Names may stay. */
export function leftover(to: string): boolean {
  const t = to.replace(/“[^”]*”|"[^"]*"|‘[^’]*’|«[^»]*»|《[^》]*》|『[^』]*』|「[^」]*」|\([^()]*\)|\{[^{}]*\}|[#@]\S+|\b[\w-]+(?:\.[\w-]+)+/g, ' | ');
  const w = [...t.matchAll(/\p{Script=Latin}[\p{Script=Latin}\p{M}'’-]*/gu)].map((m) => ({ x: m[0], at: m.index, end: m.index + m[0].length })), close = (a?: { end: number }, b?: { at: number }) => !!a && !!b && /^\s?[,.&:]?\s*$/.test(t.slice(a.end, b.at));
  return w.some(({ x }, i) => {
    if (!/^[a-z]{2,}$/.test(x) || UNIT.test(x)) return false;
    const left = close(w[i - 1], w[i]) ? w[i - 1].x : '', right = close(w[i], w[i + 1]) ? w[i + 1].x : '';
    return !(INNER.test(x) && (left || right)) && !(/^\p{Lu}/u.test(left) && /^\p{Lu}/u.test(right));
  });
}
/** A translation that lost a number, half of the sentence or the language is worse than the English original. */
export function sound(from: string, to: string, code: string): boolean {
  const t = to.trim(), n = from.split(/\s+/).length;
  // "TradingView" and "LinkedIn" stay as they are, and count for nothing.
  const letters = ((SCRIPT[code] ? t.replace(/[A-Z][\w.'’&-]*/g, (w) => (from.includes(w) ? '' : w)) : t).match(/\p{L}/gu) ?? []).length;
  // "Luiz Inácio Lula da Silva" is the same in Spanish.
  if (!t || (t === from && n > 3 && !from.split(/\s+/).every((w) => /^\p{Lu}/u.test(w) || /^(?:da|de|do|dos|das|del|la|von|van|bin|al|el|of|the|and)$/.test(w))) || /(\S+)( \1){3}/.test(t)) return false;
  // Signs of a formula and of a broken letter come from nowhere.
  if (/\ufffd/.test(t) || (/[\u2200-\u22ff\u25a0-\u25ff]/.test(t.replace(/[≤≥−∙]/g, '')) && !/[\u2200-\u22ff\u25a0-\u25ff]/.test(from))) return false;
  if (SCRIPT[code] && n > 2 && leftover(t)) return false;
  const own = SCRIPT[code] ? (t.match(SCRIPT[code]) ?? []).length : letters;
  if (letters && own < letters * (n < 4 ? 0.2 : 0.45)) return false;
  const wide = code === 'zh' || code === 'ja', size = wide ? (t.length - (letters - own) * 0.8) / (code === 'ja' ? 2.1 : 1.7) : t.split(/\s+/).length;
  if (n > 5 && (size < n * 0.36 || size > n * 2.8)) return false;
  const have = numbers(t).join(' '), some = new Set(numbers(t)), big = wide ? eastern(t) : [], same = (v: number) => big.some((b) => Math.abs(b - v) <= v * 0.006);
  const rest = wide ? inWords(from).replace(/(\d[\d,.]*)[\s-]?(thousand|million|billion|trillion|lakh|crore|mn|bn|tn|m|b)\b/gi, (all, x: string, k: string) => (same(value(x) * MANY[k.toLowerCase()]) ? ' ' : all)) : inWords(from);
  return numbers(rest).every((x) => have.includes(x) || shorter(x).some((y) => some.has(y)) || (x === '1000' && THOUSAND.test(t)) || (wide && x.length > 3 && same(Number(x))) || (wide && t.includes(inHan(Number(x)))) || (x.length === 1 && n > 3));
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
  const money = new Intl.DisplayNames([code], { type: 'currency' });
  for (const [iso, name] of MONEY) { const own = money.of(iso); if (own && own !== iso) out[name] = own; }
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

/** The hard words and what they mean. A single word is where a machine fails most: to it, a truce is a truck. So a hand has done them. */
const hard = (e: Edition, more: Story[] = []) => [...e.stories, ...(e.lands ?? []), ...e.opinions, ...more].flatMap((x) => (x.words ?? []).flatMap((w) => [w.term, w.meaning]));
type Kept = Record<string, [string, number, number?]>;
/** Goes up when the check of a translation changes, or what the translators get to read. Then the sentences that it is about get another try. */
const RULE = 5;

/** How many stories from home stand on the first page of a language. */
const HOME_MOST = 18;
/**
 * The papers of a country write about the big news of the day as well, and that is there already, translated and with its background. Only what
 * these stories do not tell stays in the news from home. All that was translated in the last days says which words are common.
 */
function onlyNew(dir: string, code: string, e: Edition, table: Record<string, string>, pool: string[]): string {
  const file = join(dir, 'own', `${code}.json`);
  if (!existsSync(file)) return '';
  const own = JSON.parse(readFileSync(file, 'utf8')) as { stories: Story[] }, { told, same } = comparer(code, [...pool, ...own.stories.map((s) => s.summary)]);
  const big = e.stories.flatMap((s) => { const h = table[hash(s.headline)]; return h ? [{ at: s.countries, name: s.headline, t: told(h, [...sentences(s.summary), ...s.points].map((x) => table[hash(x)] ?? '').join(' ')) }] : []; });
  const left: { at: string[]; name: string; t: Told; s: Story }[] = [], gone: string[] = [];
  for (const s of own.stories) {
    // Two accidents in one town are two stories. Only for the big news of a country less is enough.
    const t = told(s.headline, toldBy(s)), twin = big.find((x) => same(x.t, t, where(x.at, s.countries))) ?? left.find((x) => same(x.t, t, where(x.at, s.countries) === 'far' ? 'far' : ''));
    if (twin) gone.push(`"${s.headline.slice(0, 70)}" = "${twin.name.slice(0, 70)}"`); else left.push({ at: s.countries, name: s.headline, t, s });
  }
  writeFileSync(file, JSON.stringify({ ...own, stories: left.slice(0, HOME_MOST).map((x) => x.s) }));
  return `News from home in ${code}: ${Math.min(left.length, HOME_MOST)} of ${own.stories.length}. ${gone.length ? `Told already: ${gone.slice(0, 6).join(' | ')}` : ''}`;
}

/** The first stories of the front page in a file of their own, thirty times smaller than the edition. */
export const startOf = ({ version, generatedAt, mode, counts, tongues, radio, stories }: Edition): Edition => ({ version, generatedAt, mode, counts, tongues, radio, part: true, stories: stories.filter((s) => !isSoft(s.topic)).slice(0, 12), opinions: [] });

export async function translate(minutes: number) {
  const started = Date.now(), until = started + minutes * 60000, out = SITE, keep = join(CACHE, 'lang');
  const e = JSON.parse(readFileSync(join(out, 'edition.json'), 'utf8')) as Edition, hour = Math.floor(Date.now() / 3.6e6);
  const { engine: base, tongues } = JSON.parse(readFileSync('newsroom/lang/models.json', 'utf8')) as { engine: NpmModel; tongues: Record<string, NpmModel | FileModel> };
  const keys = JSON.parse(readFileSync('newsroom/lang/keys.json', 'utf8')) as string[], byHand = JSON.parse(readFileSync('newsroom/lang/words.json', 'utf8')) as Record<string, Record<string, string>>, only = process.env.TONGUES?.split(',');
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
    const home = (HOMES[code] ?? []).slice(0, 5).flatMap(landOf), hand = byHand[code] ?? {}, lines = linesOf(e, home).filter((t) => !hand[t]), app = keys.filter((k) => !ui[k] && !/\{#?\}/.test(k)).flatMap((k) => sentences(k));
    // The words of the app come first. A page with half of its buttons in English looks broken.
    const all = [...new Set([...app, ...lines])], need = all.filter((t) => { const k = kept[hash(t)]; return !k || (k[2] !== RULE && (!k[0] || fuller(t) !== t || (!STOP.has(code) && !ENDS.test(t)) || !sound(t, mend(k[0], code), code))); });
    let made = 0, bad = 0;
    const saved = new Set<string>();
    const left: string[] = [];
    for (let i = 0; i < need.length && Date.now() < until; i += 48) {
      const part = need.slice(i, i + 48), got = await ask({ code, texts: part.map((t) => whole(t, STOP.has(code))) });
      const clean = (t: string, x?: string) => dress(mend(undot(t, x?.replace(/\s+/g, ' ').trim() ?? ''), code), code), out = part.map((t, n) => clean(t, got[n]));
      // What came back damaged gets a second try in an easier form.
      const again = part.map((t, n) => n).filter((n) => !sound(part[n], out[n], code) && (simpler(part[n]) !== part[n] || (!STOP.has(code) && !ENDS.test(part[n]))) && /[a-z]{3}/.test(simpler(part[n])));
      if (again.length) { const more = await ask({ code, texts: again.map((n) => whole(simpler(part[n]))) }); again.forEach((n, i) => { const x = clean(simpler(part[n]), more[i]); if (sound(simpler(part[n]), x, code)) { out[n] = x; saved.add(part[n]); } }); }
      part.forEach((t, n) => { const x = out[n], ok = saved.has(t) || sound(t, x, code); kept[hash(t)] = ok ? [x, hour, RULE] : ['', hour, RULE]; if (ok) made++; else { bad++; if (left.length < 400) left.push(`${t} => ${x || '(nothing)'}`); } });
    }
    const table: Record<string, string> = {};
    for (const t of all) { const k = kept[hash(t)]; if (k) { k[1] = hour; if (k[0]) table[hash(t)] = mend(k[0], code); } }
    for (const t of hard(e, home)) if (hand[t]) table[hash(t)] = hand[t];
    for (const [k, [, at]] of Object.entries(kept)) if (hour - at > 24 * 10) delete kept[k];
    writeFileSync(file, JSON.stringify(kept));
    const first = e.stories[0], has = lines.filter((t) => table[hash(t)]).length;
    notes.push(`${code}: ${has} of ${lines.length} sentences, ${made} new (${saved.size} at the second try) and ${bad} left out, in ${Math.round((Date.now() - t0) / 1000)} seconds. ${first ? table[hash(first.headline)] ?? '(first headline in English)' : ''}`);
    if (process.env.SHOW_LEFT) left.forEach((x) => notes.push(`${code} left: ${x}`));
    // Half a translation is worse than none.
    if (has < lines.length * 0.5) return;
    writeFileSync(join(out, 'lang', `${code}.json`), JSON.stringify({ code, at: e.generatedAt, ui, lines: table }));
    // For the very first visit: the words of the app and of the first stories.
    writeFileSync(join(out, 'lang', `${code}-start.json`), JSON.stringify({ code, at: e.generatedAt, part: true, ui, lines: Object.fromEntries([...app, ...linesOf(startOf(e)), ...hard(startOf(e))].flatMap((t) => { const h = hash(t); return table[h] ? [[h, table[h]]] : []; })) }));
    done.push(code);
    const home1 = onlyNew(out, code, e, table, Object.values(kept).slice(-20000).flatMap(([x]) => (x ? [x] : [])));
    if (home1) notes.push(`${code} ${home1}`);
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
