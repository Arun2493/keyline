/**
 * Between two editions something very big can happen. This looks for it, for free: it reads the news sites once more, and no writer is asked.
 * What it finds stands first in the edition that is online, and phones can tell about it. It changes files in the folder of the site and nothing else.
 */
import { appendFileSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Doc, sameNews, tokens } from '../../src/lib/cluster';
import { editionFrom, reports } from '../../src/lib/compose';
import { countryName } from '../../src/lib/geo';
import { hash } from '../../src/lib/text';
import { isSoft } from '../../src/lib/topics';
import type { BigNews, Edition, Story } from '../../src/types';
import { addBigNews } from './alerts';
import { Flash, FlashFile, soundFlash } from './between';
import { calm as capitals } from './case';
import { readCorrections, skipped } from './corrections';
import { calm } from './net';
import { appPreview, homePage, storyPage } from './pages';
import { readAll, SourceRow } from './read';
import { settings } from './settings';
import type { State } from './state';
import { startOf } from './translate';

const HOUR = 3.6e6;
/** How long ago its first reports may be, and how much of the world must tell it by then. */
const YOUNG = 4 * HOUR, OUTLETS = 10, NATIONS = 8;
/** Only what a reader sees on the first page of a story. That one of its papers has it in a headline does not mean that we have told it. */
const wordsOf = (s: Pick<Story, 'headline' | 'summary'> & Partial<Story>) => tokens([s.headline, s.summary, s.place ?? ''].join(' '));
/**
 * The words on which the papers agree and that no story about the same countries has yet, and how much of it the story that comes nearest tells. Another wording is nothing new, because every paper
 * chooses its own. A name, a place or what happened stands in most of the headlines.
 */
export function newWords(titles: string[], story: Pick<Story, 'countries'>, told: Story[], big: BigNews[] = []): { fresh: string[]; near: number } {
  const n = new Map<string, number>();
  for (const t of titles) for (const w of new Set(tokens(t))) n.set(w, (n.get(w) ?? 0) + 1);
  const core = [...n].filter(([, k]) => k >= Math.max(3, titles.length * 0.34)).map(([w]) => w);
  const lands = new Set(story.countries.flatMap((c) => tokens(countryName(c)))), each = [...told.filter((s) => s.countries.some((c) => story.countries.includes(c))).map(wordsOf), ...big.map((b) => tokens(`${b.headline} ${b.text} ${b.place}`))].map((l) => new Set(l));
  const news = core.filter((w) => !lands.has(w));
  return { fresh: news.filter((w) => !each.some((l) => l.has(w))), near: news.length < 3 ? 1 : Math.max(0, ...each.map((l) => news.filter((w) => l.has(w)).length / news.length)) };
}

/** The biggest news of the last hours that the edition does not tell. */
export function findFlash(news: Doc[], e: Edition, at: number, log: (s: string) => void): Story | undefined {
  const young = news.filter((d) => at - d.published < YOUNG && at >= d.published), told = [...e.stories, ...(e.lands ?? []), ...(e.good ?? [])];
  if (young.length < 30) { log(`Only ${young.length} new reports, too few to judge`); return undefined; }
  const list = editionFrom(young, [], at, 30).stories.filter((s) => !isSoft(s.topic) && s.topic !== 'sport').sort((a, b) => b.outlets - a.outlets).slice(0, 12);
  const big = (e.big ?? []).filter((b) => at - Date.parse(b.at) < 72 * HOUR);
  let found: Story | undefined;
  for (const s of list) {
    const titles = (reports.get(s.id) ?? []).map((d) => d.title), { fresh, near } = newWords(titles, s, told, big);
    const no = s.outlets < OUTLETS || s.nations < NATIONS ? 'not big enough' : told.some((x) => sameNews(x.headline, s.headline)) || big.some((b) => sameNews(b.headline, s.headline)) ? 'told already' : !fresh.length || near >= 0.6 ? 'nothing new in it' : found ? 'one at a time' : '';
    log(`${no ? `no, ${no}` : 'YES'} | ${s.headline} | ${s.outlets} outlets, ${s.nations} countries | new: ${fresh.slice(0, 8).join(' ') || '-'} | told: ${Math.round(near * 100)}%`);
    if (!no) found = s;
  }
  return found;
}

/** Puts the story first, and says so in every file that names the edition. */
export function putIn(s: Story, e: Edition, at: number, file: FlashFile): { edition: Edition; file: FlashFile; alert: boolean } {
  s.headline = capitals(s.headline, s.summary);
  // What has just happened in a story that goes on for days is a story of its own, and the other one stays.
  const own = reports.get(s.id);
  if ([...e.stories, ...(e.lands ?? [])].some((x) => x.id === s.id)) { s.id = hash(`${s.id} ${at}`); if (own) reports.set(s.id, own); }
  const memory = { big: [...(e.big ?? [])].reverse() } as State, before = memory.big!.length, big = addBigNews([s], memory, at, 20, true), alert = memory.big!.length > before;
  const flash: Flash = { id: s.id, at, head: s.headline, of: [...new Set((reports.get(s.id) ?? s.sources).map((d) => hash(d.url)))].slice(0, 80), ...(alert ? { big: big[0] } : {}) };
  return { edition: { ...e, generatedAt: new Date(at).toISOString(), stories: [s, ...e.stories.filter((x) => x.id !== s.id)], big }, file: { ...file, list: [flash, ...file.list].slice(0, 12) }, alert };
}

const read = <T>(p: string): T | undefined => { try { return JSON.parse(readFileSync(p, 'utf8')) as T; } catch { return undefined; } };
async function flash(): Promise<void> {
  const at = settings.now(), dir = settings.out, log = (s: string) => console.log(calm(s)), try1 = process.argv.includes('--try'), ready = process.argv.includes('--before');
  const e = read<Edition>(join(dir, 'edition.json'));
  if (!e?.stories?.length) return log('There is no edition to add to');
  // By hand: the newest app goes online around the edition that is there, and no news is read.
  if (process.argv.includes('--app')) {
    cpSync(settings.web, join(dir, 'app'), { recursive: true });
    const start = join(dir, 'app', 'index.html');
    writeFileSync(start, readFileSync(start, 'utf8').replace('</head>', () => `${appPreview()}</head>`));
    log('The newest app goes online with the edition that is there');
    if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, 'found=yes\n');
    return;
  }
  const file = soundFlash(read(join(dir, 'flash.json')), at);
  // The newsroom calls this as well, right before its edition goes online. That moment counts as the birth of the edition.
  if (ready) { file.made = Math.round(Date.now() / 1000); writeFileSync(join(dir, 'flash.json'), JSON.stringify(file)); }
  const by = readCorrections(log), memory = { firstSeen: { none: at }, fails: {}, briefs: {} } as unknown as State;
  // The news of the world in English. Towns, magazines, sport and results can wait.
  const rows = (JSON.parse(readFileSync(settings.sources, 'utf8')) as SourceRow[]).filter((r) => !r.kind && !r.town && !r.links && (!r.lang || r.lang === 'en') && !skipped(r.url, by));
  const { news } = await readAll(rows, memory, at, log);
  const s = findFlash(news.filter((d) => d.lang === 'en' && !skipped(d.url, by)), e, at, log);
  if (!s) return log('Nothing very big is missing');
  if (by.hide.includes(s.id)) return log('It is on the list of stories to hide');
  const { edition, file: next, alert } = putIn(s, e, at, file);
  log(`${try1 ? 'It would add' : 'Added'}: ${s.headline} | ${s.summary}${alert ? ' | with an alert' : ' | without an alert'}`);
  if (try1) return;
  writeFileSync(join(dir, 'edition.json'), JSON.stringify(edition));
  writeFileSync(join(dir, 'flash.json'), JSON.stringify(next));
  writeFileSync(join(dir, 'big.json'), JSON.stringify({ at: edition.generatedAt, big: (edition.big ?? []).slice(0, 6) }));
  if (existsSync(join(dir, 'start.json'))) writeFileSync(join(dir, 'start.json'), JSON.stringify(startOf(edition)));
  // The translations and the news of each country belong to this edition, so they have to name the same time.
  for (const sub of ['lang', 'land', 'own']) if (existsSync(join(dir, sub))) for (const f of readdirSync(join(dir, sub))) {
    const p = join(dir, sub, f), t = readFileSync(p, 'utf8'), mark = `"at":"${e.generatedAt}"`;
    if (f.endsWith('.json') && t.includes(mark)) writeFileSync(p, t.replace(mark, () => `"at":"${edition.generatedAt}"`));
  }
  mkdirSync(join(dir, 's'), { recursive: true });
  writeFileSync(join(dir, 's', `${s.id}.html`), storyPage(s, s.id, false));
  writeFileSync(join(dir, 'index.html'), homePage(edition, existsSync(join(dir, 'app'))));
  // The newsroom remembers it too, when its memory is here.
  const p = join(settings.cache, 'state.json'), state = ready ? read<State>(p) : undefined;
  if (state?.version === 1) { const f0 = next.list[0]; (state.names ??= {})[s.id] = { at, head: f0.head, of: f0.of }; state.big = [...(edition.big ?? [])].reverse(); writeFileSync(p, JSON.stringify(state)); }
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, 'found=yes\n');
}

const written = () => new Promise<void>((ok) => { process.stdout.write('', () => ok()); setTimeout(ok, 8000); });
if (process.argv[1] && /flash\.(mjs|ts)$/.test(process.argv[1])) flash().then(async () => { await written(); process.exit(0); }, async (x) => { console.error(`::error::${calm((x as Error).message)}`); await written(); process.exit(1); });
