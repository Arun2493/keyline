/**
 * The newsroom. Runs once an hour: reads the world's news sites, picks what matters, writes it in plain words, checks it,
 * and puts one file on the web that every phone reads.
 */
import { appendFileSync, cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { Doc, group, once, rank, teller, tokens } from '../../src/lib/cluster';
import { abroadOut, editionFrom, landsFrom, moreFrom, NO_NEWS, odd, reports } from '../../src/lib/compose';
import { strangers } from './apart';
import { collectEarth } from '../../src/lib/earth';
import { COUNTRIES, countryName, isCountry, partOf, placesIn, regionOf, REGIONS } from '../../src/lib/geo';
import { TONGUES } from '../../src/lib/lang';
import { dayRecap, trailsOf, weekRecap } from '../../src/lib/recap';
import { hash } from '../../src/lib/text';
import { isSoft } from '../../src/lib/topics';
import { coverWorld } from '../../src/lib/world';
import type { ComingUp, EarthEvent, Edition, Story } from '../../src/types';
import { addBigNews } from './alerts';
import { Claude } from './claude';
import { addBackground } from './background';
import { addBehind } from './behind';
import { addContext } from './context';
import { dailyFor } from './daily';
import { applyCorrections, readCorrections, skipped } from './corrections';
import { findEvents, pickEvents, pickShow, writeOpinions, writeStories } from './desk';
import { appPreview, gonePage, homePage, pageCss, privacyPage, storyPage, supportPage, viewPage } from './pages';
import { writeFacts } from './facts';
import { localRows, readTowns } from './local';
import { ownNews } from './own';
import { markets } from './markets';
import { addPictures, copyPictures } from './pictures';
import { addPoints, addViewPictures } from './point';
import { Article, FeedReport, readAll, SourceRow } from './read';
import { HOMES } from '../../src/lib/lang';
import { keepNames } from './keep';
import { makeDay, makeWeek } from './recaps';
import { jobsFor, ownWords, quizOf, reasons } from './pen';
import { calm } from './net';
import { rememberFlash } from './between';
import { gameFor } from './game';
import { goodNews } from './good';
import { lastLook } from './lastlook';
import { settings } from './settings';
import { keepScores, leaguesFrom, scoresFrom, withLists } from './scores';
import { sitesOf } from './sites';
import { Brief, loadState, Own, saveState, State } from './state';
import { cricketResults } from './cricket';
import { lastWinners } from './races';
import { leagueTables } from './tables';
import { calm as capitals } from './case';
import { sayOnce } from './repeats';
import { tellOnce } from './twice';
import { addWs } from './ws';
import { addPosts } from './xposts';

const HOUR = 3.6e6;
const notes: string[] = [];
const log = (s: string) => { const t = calm(s); notes.push(t); console.log(t); };

export async function run(): Promise<Edition> {
  const at = settings.now();
  const started = Date.now();
  mkdirSync(settings.cache, { recursive: true });
  const { state, from } = await loadState();
  // Headlines from before are written like those of today: capitals for names only.
  for (const s of [...Object.values(state.briefs).map((b) => b.story), ...Object.values(state.lands ?? {})]) s.headline = capitals(s.headline, s.summary);
  for (const b of state.big ?? []) b.headline = capitals(b.headline, b.text);
  log(from === 'new' ? 'First run: starting with an empty memory' : `Memory from the ${from}: ${Object.keys(state.briefs).length} stories`);
  try {
    return await work(state, at, started);
  } catch (e) {
    // Keep what was already written and paid for. The next run goes on from there.
    saveState(state, at);
    throw e;
  }
}

async function work(state: State, at: number, started: number): Promise<Edition> {
  const by = readCorrections(log);
  applyCorrections(state, by);
  const sources = (JSON.parse(readFileSync(settings.sources, 'utf8')) as SourceRow[]).filter((s) => !skipped(s.url, by));
  const nature = readNature(state, at), between = await rememberFlash(state, at, log);
  const reading = await readAll(sources, state, at, log), towns = await readTowns(state, at, log);
  // An outlet can also turn up through somebody else's feed.
  for (const list of [reading.news, reading.opinion, reading.facts, reading.older]) for (let i = list.length - 1; i >= 0; i--) if (skipped(list[i].url, by)) list.splice(i, 1);
  const everything = [...reading.news, ...reading.opinion, ...reading.facts];
  if (reading.news.length < 30) throw new Error(`Only ${reading.news.length} news articles arrived. The old edition stays online.`);

  const claude = new Claude(state, at);
  const counts = { outlets: new Set(everything.map((a) => a.outlet)).size, countries: new Set(everything.map((a) => a.country).filter(Boolean)).size, articles: everything.length };
  const gone = new Set(by.hide), english = <T extends { lang: string }>(l: T[]) => l.filter((a) => a.lang === 'en');
  let edition: Edition | undefined, apart: Set<string> | undefined;
  // A wrong key, no credit or a bad hour at Claude must not stop the news: then this hour comes in the papers' own words.
  if (claude.client && settings.fullClaude) try {
    const events = await findEvents(reading.news, claude, state, at, log);
    const news = await pickEvents(events, claude, at, log);
    const picks = woven(news, await pickShow(events, news, claude, at, log));
    // The first questions show whether it answers at all. Without that, the memory would make an edition of old stories and no editorials.
    if (!claude.calls) throw new Error('it gave no answer');
    const briefs = await writeStories(picks, claude, state, at, log);
    await addContext(briefs, claude, state, at, log, reading.news);
    const opinions = await writeOpinions(reading.opinion, claude, state, at, log);
    const facts = await writeFacts(reading.facts, claude, state, at, log);
    applyCorrections(state, by);
    const stories = editionStories(briefs, state, at).filter((s) => !gone.has(s.id));
    if (stories.length < 5) throw new Error(`Only ${stories.length} stories could be written. ${claude.reasonStopped ?? ''} The old edition stays online.`);
    // Half an edition is none: credit that ends in the middle, or texts that do not pass the checks. Then this hour comes in the papers' own words, and what is written already waits for the next one.
    if (briefs.length < Math.min(20, picks.length * 0.3) || (opinions.length < 20 && english(reading.opinion).length > 60)) throw new Error(`only ${briefs.length} stories and ${opinions.length} editorials could be written`);
    await addPictures(stories, claude, at, log);
    await addPosts(stories, claude, state, at, log);
    edition = { version: 1, generatedAt: new Date(at).toISOString(), mode: 'newsroom', counts, stories, opinions: opinions.filter((o) => !gone.has(o.id)), facts: facts.filter((f) => !gone.has(f.id)), coming: comingUp(stories, at), day: await makeDay(stories, claude, state, at, log), week: await makeWeek(state, claude, at, log, gone) };
    // The other countries come in the words of their own papers.
    const beside = landsFrom(rank(group(english(reading.news)), at), stories, at, reading.older);
    keepNames(beside, state, at, new Set(stories.map((s) => s.id)));
    edition.lands = everyCountry(beside, stories, state, at, gone, log);
    await addWs(edition.lands, state, at, log);
    await sayOnce(edition.lands, log);
    if (claude.reasonStopped) log(`Writing stopped: ${claude.reasonStopped}`);
    log(`Claude: ${claude.calls} calls, ${Math.round(claude.read / 1000)}k tokens read, ${Math.round(claude.wrote / 1000)}k written, about $${claude.usd.toFixed(3)} this hour, $${state.spent.usd.toFixed(3)} today`);
  } catch (e) {
    edition = undefined;
    log(`Claude could not write this edition: ${(claude.reasonStopped ?? (e as Error).message).slice(0, 200)}. Stories use the outlets’ own words`);
  }
  if (!edition) {
    // No key: the words of the outlets.
    if (!claude.client) log('No ANTHROPIC_API_KEY, so stories use the outlets’ own words');
    const make = (apart?: Set<string>) => { reports.clear(); abroadOut.length = 0; return editionFrom(english(reading.news), english(reading.opinion), at, settings.stories, english(reading.facts), reading.older, apart); };
    edition = { ...make(), counts };
    apart = await strangers([...edition.stories, ...(edition.lands ?? [])], log);
    if (apart.size) edition = { ...make(apart), counts };
    log(`Reports about the same thing in another country, left out: ${abroadOut.length}${abroadOut.length ? `. ${[...new Set(abroadOut)].slice(0, 40).join(' | ')}` : ''}`);
    Object.assign(edition, await tellOnce(edition.stories, edition.lands ?? [], log));
    log(`Stories that got their old name back: ${keepNames([...edition.stories, ...(edition.lands ?? [])], state, at)}`);
    edition.stories = edition.stories.filter((s) => !gone.has(s.id));
    edition.lands = everyCountry(edition.lands ?? [], edition.stories, state, at, gone, log);
    await addBackground([...edition.stories, ...edition.lands], state, at, log);
    await addWs([...edition.stories, ...edition.lands], state, at, log);
    await sayOnce([...edition.stories, ...edition.lands], log);
  }
  // Many magazines sell their articles. This is for readers who do not buy them.
  await addBehind(edition.opinions, [...english(reading.news), ...reading.older, ...english(reading.opinion)], [...edition.stories, ...(edition.lands ?? [])], state, at, log);
  await addPoints(edition.opinions, state, at, log, undefined, [...edition.stories, ...(edition.lands ?? [])]);
  addViewPictures(edition.opinions, reading.opinion, state, log);
  // A bad hour here must not stop the news.
  try { edition.good = await goodNews(reading.good, english(reading.news), [...edition.stories, ...(edition.lands ?? [])], at, log); } catch (e) { log(`Good news: ${(e as Error).message}`); }
  const winners = await lastWinners(state, at, log), tables = await leagueTables(state, at, log), scores = leaguesFrom(keepScores(state, [...winners, ...withLists(scoresFrom(english([...reading.results, ...reading.news]), at), await cricketResults(at, log))], at), tables);
  if (tables.length) edition.tables = tables;
  log(`Scores: ${scores.length}. ${scores.slice(0, 40).map((m) => `${m.league || m.sport}: ${m.a} ${m.x ?? m.xs ?? ''}-${m.y ?? m.ys ?? ''} ${m.b}${m.how ? ` (${m.how})` : ''}`).join(' | ')}`);
  if (scores.length) edition.scores = scores;
  const quotes = await markets(english([...reading.markets, ...reading.news]), at, log);
  if (quotes.length) edition.markets = quotes;
  const good = await dailyFor(state, at, log);
  if (good) edition.daily = good;
  const earth = await nature;
  if (earth?.length) edition.earth = earth;
  // Phones read a few sites by themselves, so they need to know this too.
  const skip = [...by.skipSites, ...towns.gone];
  if (skip.length) edition.skip = skip;
  const lands = moreFrom(english(reading.news), edition, at, reading.older, apart);
  const taken = new Set([...edition.stories, ...(edition.lands ?? [])].map((s) => s.id));
  keepNames([...lands.values()].flat(), state, at, taken);
  log(`More from ${lands.size} countries, ${[...lands.values()].flat().length} stories`);
  // What each language's own papers talk about, in their own words.
  const homes = new Map(TONGUES.filter((t) => t.code !== 'en').map((t) => [t.code, ownNews(reading.news, t.code, at)] as const));
  for (const l of homes.values()) keepNames(l, state, at, taken);
  log(`Own news by language: ${[...homes].map(([code, l]) => `${code} ${l.length}`).join(', ')}`);
  if (settings.show) for (const [code, l] of homes) for (const s of l.slice(0, 8)) log(`Own | ${code} | ${s.countries[0]} | ${s.outlets} | ${s.sources[0].outlet} | ${s.headline} | ${s.summary.slice(0, 160)} | ${s.points.length}`);
  const sites = sitesOf([...reading.news, ...reading.opinion, ...reading.facts, ...(towns.news ?? [])], at);
  log(`Sites that readers can add: ${sites.index.length}`);
  if (edition.mode !== 'newsroom') await finish(edition, state, at, claude);
  edition.big = addBigNews(edition.stories, state, at);
  edition.game = gameFor([...edition.stories, ...(edition.lands ?? [])], state, at, log);
  await publish(edition, state, reading.reports, at, lands, towns.files, homes, sites);
  writeFileSync(join(settings.out, 'flash.json'), JSON.stringify({ ...between, made: Math.round(Date.now() / 1000) }));
  if (odd.n) log(`${odd.n} odd articles were left out`);
  log(`Done in ${Math.round((Date.now() - started) / 1000)} seconds: ${edition.stories.length} stories, ${edition.opinions.length} opinions`);
  // Only for us. It must never keep an edition from going out.
  try { report(edition, reading.reports); } catch (e) { log(`Report: ${(e as Error).message}`); }
  summary(reading.reports);
  if (settings.show) showData({ edition, news: english(reading.news), older: reading.older, opinion: english(reading.opinion), results: english(reading.results), markets: english(reading.markets), own: reading.news.filter((a) => a.lang !== 'en' && HOMES[a.lang.split('-')[0]]?.includes(a.country)) });
  return edition;
}

/**
 * Everything that compares stories with the reports needs the words of the papers, so this comes last: the small free writer tells the
 * stories in our own words. Without it, or when it fails, they keep the words of their papers. The recap and the alerts then take what stands there.
 */
async function finish(edition: Edition, state: State, at: number, claude: Claude) {
  const all = [...edition.stories, ...(edition.good ?? []).filter((s) => !edition.stories.includes(s) && !edition.lands?.includes(s)), ...(edition.lands ?? [])];
  writeFileSync(join(settings.cache, 'pen-jobs.json'), JSON.stringify(jobsFor(all, at)));
  // The free writer can tell a story as well. Only Claude can take the last look and say why something matters, so these get their part of the money.
  claude.leave(0.5);
  try { await ownWords(all, at, log, claude.client ? claude : undefined, new Set([...edition.stories, ...(edition.good ?? [])].map((s) => s.id))); if (claude.client) log(`Claude retold stories: ${claude.calls} calls, ${Math.round(claude.read / 1000)}k tokens read, ${Math.round(claude.wrote / 1000)}k written, $${claude.usd.toFixed(4)} this time, $${state.spent.usd.toFixed(4)} today${claude.reasonStopped ? `. It stopped: ${claude.reasonStopped}` : ''}`); } catch (e) { log(`Own words: ${(e as Error).message}`); }
  claude.leave(0);
  if (claude.client) try { const x = await lastLook(edition.stories, edition.good ?? [], at, log, claude); edition.stories = x.stories; if (edition.good) edition.good = x.good; } catch (e) { log(`The last look: ${(e as Error).message}`); }
  if (claude.client) try { await reasons(edition.stories, at, log, claude); } catch (e) { log(`Why it matters: ${(e as Error).message}`); }
  // How a story came to this point, from what we told on the days before.
  const trails = trailsOf(edition.stories, Object.values(state.briefs).map((b) => b.story).filter((s) => !edition.stories.some((x) => x.id === s.id && x.headline === s.headline)).map((s) => ({ ...s, id: `~${s.id}` })), at);
  for (const s of edition.stories) { const t = trails.get(s.id); if (t) s.trail = t; }
  log(`How it unfolded: ${trails.size} stories have steps on several days`);
  console.log(`::group::How it unfolded\n${edition.stories.filter((s) => s.trail).map((s) => `${s.headline}\n${s.trail!.map((x) => `    ${x.date.slice(0, 10)} ${x.text}`).join('\n')}`).join('\n')}\n::endgroup::`);
  try { const quiz = await quizOf(edition.stories, at, log, claude.client ? claude : undefined); if (quiz) edition.quiz = quiz; } catch (e) { log(`Quiz: ${(e as Error).message}`); }
  for (const s of edition.stories) {
    // What the same story said on another day is a step of its own in the week.
    const was = state.briefs[s.id], on = (x: Story) => x.toldAt ?? x.updatedAt ?? x.publishedAt;
    if (was && was.story.headline !== s.headline && on(was.story).slice(0, 10) !== on(s).slice(0, 10)) { const id = hash(`${s.id} ${on(was.story).slice(0, 10)}`); state.briefs[id] = { ...was, story: { ...was.story, id } }; }
    state.briefs[s.id] = { story: s, articles: [], wroteFrom: 0, wroteAt: at, score: 0 };
  }
  // The day comes from this edition, so every line opens its story. The week also needs what came before, but every story once.
  edition.day = dayRecap(edition.stories, at);
  edition.week = weekRecap(once([...edition.stories, ...Object.values(state.briefs).map((b) => b.story).filter((s) => !NO_NEWS.test(s.headline))]), at);
}

/** A country keeps its last story until a newer one comes, for a week at most. So a paper that does not answer leaves no gap. */
export function everyCountry(lands: Story[], stories: Story[], state: State, at: number, gone: Set<string>, log: (s: string) => void): Story[] {
  const isNew = teller(), last = (state.lands ??= {}), when = (s: Story) => Date.parse(s.updatedAt ?? s.publishedAt), late = (s: Story) => at - when(s) > 120 * HOUR;
  // The rules get better, so what was right yesterday has to pass them again.
  const holds = (s: Story, iso: string) => { const at = placesIn(s.headline, s.summary); return !NO_NEWS.test(s.headline) && (!at.length || at.includes(iso)); };
  for (const [iso, s] of Object.entries(last)) if (!holds(s, iso)) delete last[iso];
  // Something from two weeks ago makes room for what we told a few days ago.
  const out = lands.filter((s) => { const l = last[s.countries[0]]; return !gone.has(s.id) && !(late(s) && l && holds(l, s.countries[0]) && when(l) > when(s)); });
  const has = new Set<string>();
  for (const s of [...stories, ...out]) { isNew(s); if (!isSoft(s.topic) && s.countries[0]) has.add(s.countries[0]); }
  let kept = 0;
  for (const [iso, s] of Object.entries(last)) if (!has.has(iso) && !gone.has(s.id) && at - Date.parse(s.publishedAt) < 7 * 24 * HOUR && isNew(s)) { out.push(s); has.add(iso); kept++; }
  for (const s of [...stories, ...out].reverse()) if (!isSoft(s.topic) && s.countries[0] && !gone.has(s.id)) last[s.countries[0]] = s;
  const all = Object.keys(COUNTRIES).filter(isCountry), none = all.filter((iso) => !has.has(iso)), more = [...has].filter((iso) => !isCountry(iso));
  log(`Countries with a story of their own: ${all.length - none.length} of ${all.length}, and ${more.length} other places. ${out.length} of these stories stand beside the main ones, ${kept} are from before, ${out.filter(late).length} are older than five days`);
  for (const { key, name } of REGIONS) { const l = none.filter((iso) => regionOf(iso) === key); if (l.length) log(`No story yet from ${name}: ${l.map(countryName).join(', ')}`); }
  return out;
}

/** Everything a reader gets to see, in short, so that an edition can be checked in the log. */
function report(edition: Edition, feeds: FeedReport[]) {
  const say = (t: string) => console.log(`  ${calm(t)}`);
  const cut = (t: string, n = 170) => (t.length > n ? `${t.slice(0, n)}...` : t);
  const tell = (s: Story) => {
    const k = s.known;
    const days = Math.round((settings.now() - Date.parse(s.updatedAt ?? s.publishedAt)) / 864e5);
    say(`- [${s.topic}] ${s.countries.join(' ') || 'no country'} | ${s.headline}${days > 4 ? ` (${days} days old)` : ''}`);
    say(`  text: ${cut(s.summary)}`);
    if (s.why || k?.why) say(`  why: ${s.why || `${k!.why!.text} (${k!.why!.by})`}`);
    for (const c of k?.context ?? []) say(`  context: ${cut(c.text)} (${c.by === 'Wikipedia' ? decodeURIComponent(c.url.split('/').pop() ?? '') : c.by})`);
    for (const f of k?.facts ?? []) say(`  fact: ${f.text} (${f.by})`);
    for (const x of s.points) say(`  others: ${x}`);
    if (s.ws?.why) say(`  5 Ws, why: ${s.ws.why.text} (${s.ws.why.by ?? ''})`);
    if (s.ws?.how) say(`  5 Ws, how: ${s.ws.how.text} (${s.ws.how.by ?? ''})`);
    for (const x of (s.whys ?? []).slice(1)) say(`  why that: ${x.text} (${x.by ?? ''})`);
  };
  console.log('::group::What every story says');
  edition.stories.forEach(tell);
  console.log('::endgroup::');
  console.log('::group::The top story of every other country');
  [...(edition.lands ?? [])].sort((a, b) => String(partOf(a)).localeCompare(String(partOf(b)))).forEach(tell);
  console.log('::endgroup::');
  console.log('::group::The good news');
  (edition.good ?? []).forEach((s) => { tell(s); say(`  from: ${s.sources.map((x) => x.outlet).join(', ')}${s.picture ? '' : ', no picture'}`); });
  console.log('::endgroup::');
  const silent = feeds.filter((r) => !r.ok);
  console.log(`::group::${silent.length} feeds that did not answer`);
  for (const r of silent) say(`- ${r.country || '--'} | ${r.outlet} | ${r.url} | ${r.note}`);
  console.log('::endgroup::');
  console.log('::group::The recap, the editorials and the magazines');
  const d = edition.day, w = edition.week;
  for (const b of edition.big ?? []) say(`big news, ${b.at.slice(5, 16)}: ${b.headline} (${b.outlets} outlets, ${b.nations} countries)`);
  if (d) { say(`day: ${d.lead}`); for (const l of d.lines) say(`  ${l.region}: ${l.text}`); for (const n of d.numbers) say(`  number: ${n.value} | ${n.label}`); }
  if (w) { if (w.lead) say(`week: ${w.lead}`); for (const t of w.threads) { say(`week: ${t.title}`); for (const x of t.steps) say(`  ${new Date(x.date).toUTCString().slice(0, 7)} ${x.text}`); } for (const n of w.numbers) say(`  number: ${n.value} | ${n.label}`); }
  for (const o of edition.opinions) {
    say(`- ${o.kind} [${o.topic}] ${o.outlet}${o.author ? `, ${o.author}` : ''}: ${o.headline}`);
    for (const c of o.known?.context ?? []) say(`  about: ${cut(c.text)} (${decodeURIComponent(c.url.split('/').pop() ?? '')})`);
    if (o.same) say(`  the same in: ${o.same.outlet}`);
    for (const r of o.reads ?? []) say(`  free: ${r.outlet}: ${r.title}`);
  }
  console.log('::endgroup::');
}

/** A little entertainment between the news: one story after every ten, and the rest at the end. */
export function woven<T>(news: T[], show: T[]): T[] {
  const out = [...news];
  show.forEach((e, i) => out.splice(Math.min(out.length, 10 + i * 11), 0, e));
  return out;
}

/** One question an hour for everybody, so the phones do not all ask these services. Keeps the last answer for half a day. */
async function readNature(state: State, at: number): Promise<EarthEvent[] | undefined> {
  if (!settings.earth) return undefined;
  try {
    const list = await collectEarth(true);
    state.earth = { list, at };
    log(`Nature: ${list.length} events, ${[...new Set(list.map((e) => e.kind))].join(', ')}`);
  } catch (e) { log(`${(e as Error).message}`); }
  return state.earth && at - state.earth.at < 12 * HOUR ? state.earth.list : undefined;
}

/** This hour's picks first, then the rest of the last day, so nobody misses a story by looking later. */
export function editionStories(briefs: Brief[], state: State, at: number): Story[] {
  const now = new Set(briefs.map((b) => b.story.id));
  const older = Object.values(state.briefs)
    .filter((b) => !now.has(b.story.id) && at - Date.parse(b.story.updatedAt ?? b.story.publishedAt) < 26 * HOUR)
    .sort((a, b) => b.score - a.score || Date.parse(b.story.publishedAt) - Date.parse(a.story.publishedAt));
  const list = [...briefs, ...older];
  // On a quiet day a part of the world keeps its last big stories a little longer.
  const kept = Object.values(state.briefs).filter((b) => !list.includes(b) && at - Date.parse(b.story.updatedAt ?? b.story.publishedAt) < 60 * HOUR).sort((a, b) => Date.parse(b.story.publishedAt) - Date.parse(a.story.publishedAt));
  // If an older story turns out to be the same event as a newer one, only the first stays.
  const same = group(list.map((b, i) => ({ id: b.story.id, title: b.story.headline, summary: b.story.summary, outlet: b.story.id, country: '', url: '', published: Date.parse(b.story.publishedAt), depth: i / list.length })), { join: 0.5, merge: 0.55, hours: 60 });
  const first = new Set(same.map((g) => g.docs.map((d) => d.id).sort((a, b) => list.findIndex((x) => x.story.id === a) - list.findIndex((x) => x.story.id === b))[0]));
  const once = list.filter((b) => first.has(b.story.id));
  const most = settings.stories + settings.entertainment + 15;
  return coverWorld(once.slice(0, most), [...once.slice(most), ...kept], (b) => (isSoft(b.story.topic) ? undefined : regionOf(b.story.countries[0] ?? '')), Math.max(1, settings.perRegion - 2), most).map((b) => b.story);
}

/** Dates to watch, taken from the stories: what happens, on which day, and where. */
export function comingUp(stories: (Story & Own)[], at: number): ComingUp[] {
  const today = new Date(at).toISOString().slice(0, 10);
  const all = stories.flatMap((s) => (s.dates ?? []).map((d) => ({ date: d.date, text: d.text, countries: s.countries.slice(0, 2), storyId: s.id, ...(s.topic === 'entertainment' ? { topic: s.topic } : {}) })))
    .filter((d) => d.date >= today).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  const out: ComingUp[] = [];
  for (const d of all) {
    const mine = new Set(tokens(d.text));
    const twice = out.some((o) => o.date === d.date && tokens(o.text).filter((t) => mine.has(t)).length >= Math.min(3, mine.size * 0.5));
    if (!twice) out.push(d);
  }
  return out.slice(0, 22);
}

async function publish(edition: Edition, state: State, reports: FeedReport[], at: number, lands: Map<string, Story[]>, towns: Map<string, string>, homes: Map<string, Story[]>, sites: ReturnType<typeof sitesOf>) {
  const { out } = settings;
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  const put = (name: string, text: string) => writeFileSync(join(out, name), text);
  const { files, stories } = await copyPictures(edition.stories, log);
  if (files.size) mkdirSync(join(out, 'pictures'), { recursive: true });
  for (const [name, data] of files) writeFileSync(join(out, 'pictures', name), data);
  // Some notes are only for us.
  put('edition.json', JSON.stringify({ ...edition, stories: stories.map(({ photos: _p, looked: _k, lookup: _l, dates: _d, ...s }: Story & Own) => s) }));
  mkdirSync(join(out, 'land'), { recursive: true });
  for (const [iso, list] of lands) if (/^[A-Z]{2}$/.test(iso)) put(`land/${iso}.json`, JSON.stringify({ at: edition.generatedAt, stories: list }));
  mkdirSync(join(out, 'own'), { recursive: true });
  for (const [code, list] of homes) if (list.length) put(`own/${code}.json`, JSON.stringify({ at: edition.generatedAt, stories: list }));
  mkdirSync(join(out, 'site'), { recursive: true });
  for (const [id, text] of sites.files) put(`site/${id}.json`, text);
  put('sites.json', JSON.stringify({ at: edition.generatedAt, list: sites.index }));
  mkdirSync(join(out, 'near'), { recursive: true });
  for (const [id, text] of towns) if (/^[a-z0-9]{3,40}$/i.test(id)) put(`near/${id}.json`, text);
  // A small file for phones that only want to know if something big has happened.
  put('big.json', JSON.stringify({ at: edition.generatedAt, big: (edition.big ?? []).slice(0, 6) }));
  saveState(state, at);
  // Everybody can read these two. What the writing costs is nobody's business.
  put('state.json', JSON.stringify({ ...state, spent: undefined, x: undefined }));
  put('health.json', JSON.stringify({ checkedAt: new Date(at).toISOString(), working: reports.filter((r) => r.ok).length, failing: reports.filter((r) => !r.ok).length, notes: notes.filter((n) => !/\$\d/.test(n)), feeds: reports.sort((a, b) => Number(a.ok) - Number(b.ok) || a.outlet.localeCompare(b.outlet)) }, null, 1));
  put('index.html', homePage(edition, existsSync(settings.web)));
  put('privacy.html', privacyPage());
  put('support.html', supportPage(edition));
  put('404.html', gonePage());
  put('page.css', pageCss);
  sharedPages(edition, stories, state, put);
  if (!existsSync(settings.web)) return;
  cpSync(settings.web, join(out, 'app'), { recursive: true });
  const start = join(out, 'app', 'index.html');
  writeFileSync(start, readFileSync(start, 'utf8').replace('</head>', () => `${appPreview()}</head>`));
}

/** A page for every story and every view, so that a shared link shows what it is about and leads into the app. */
function sharedPages(edition: Edition, stories: Story[], state: State, put: (name: string, text: string) => void) {
  mkdirSync(join(settings.out, 's'), { recursive: true });
  const now = [...stories, ...(edition.lands ?? []), ...(edition.good ?? [])], here = new Set(now.map((s) => s.id)), done = new Set<string>();
  const add = (id: string, make: () => string) => { if (/^[a-z0-9]{4,40}$/i.test(id) && !done.has(id)) try { put(`s/${id}.html`, make()); done.add(id); } catch (e) { log(`Page for ${id}: ${(e as Error).message}`); } };
  // A story from yesterday leads to what it says today.
  const by = new Map(now.flatMap((s) => s.sources.map((x) => [x.url, s.id] as const)));
  const today = (s: Story) => {
    if (here.has(s.id)) return s.id;
    const n = new Map<string, number>();
    for (const x of s.sources) { const id = by.get(x.url); if (id) n.set(id, (n.get(id) ?? 0) + 1); }
    const best = [...n].sort((a, b) => b[1] - a[1])[0];
    return best && best[1] * 3 >= s.sources.length ? best[0] : undefined;
  };
  for (const s of [...now, ...Object.values(state.lands ?? {}), ...Object.values(state.briefs).map((b) => b.story)]) add(s.id, () => storyPage(s, today(s), edition.mode === 'newsroom'));
  for (const o of edition.opinions) add(o.id, () => viewPage(o, edition.mode === 'newsroom'));
  log(`Pages for shared stories: ${done.size}`);
}

/** A trial run puts nothing online. So it writes what it read and made into its log, packed, and the next change can be tested with real news. */
function showData({ edition, ...docs }: { edition: Edition; [list: string]: Edition | Doc[] }) {
  const small = Object.fromEntries(Object.entries(docs).map(([k, l]) => [k, (l as Doc[]).map((d) => ({ id: d.id, title: d.title, summary: d.summary.slice(0, 420), outlet: d.outlet, country: d.country, url: d.url, published: d.published, depth: d.depth, topic: d.topic, magazine: d.magazine, author: d.author, lang: (d as Article).lang, part: (d as Article).part }))]));
  const text = gzipSync(JSON.stringify({ edition, ...small }), { level: 9 }).toString('base64');
  console.log('::group::The data of this trial');
  for (let i = 0; i < text.length; i += 4000) console.log(`DATA ${text.slice(i, i + 4000)}`);
  console.log('::endgroup::');
}

function summary(reports: FeedReport[]) {
  const file = process.env.GITHUB_STEP_SUMMARY;
  if (!file) return;
  const bad = reports.filter((r) => !r.ok);
  appendFileSync(file, `## This hour\n\n${notes.map((n) => `- ${n}`).join('\n')}\n\n<details><summary>${bad.length} feeds did not answer</summary>\n\n| Outlet | Address | Reason |\n|---|---|---|\n${bad.map((r) => `| ${[r.outlet, r.url, r.note].map((t) => t.replace(/[|<>[\]`\r\n]/g, ' ')).join(' | ')} |`).join('\n')}\n\n</details>\n`);
}

/** `npm run feeds`: asks every site once and shows which ones do not answer. Writes no stories and costs nothing. */
async function checkFeeds() {
  const { state } = await loadState();
  const rows = JSON.parse(readFileSync(settings.sources, 'utf8')) as SourceRow[], known = new Set(rows.map((r) => r.url));
  const { reports } = await readAll([...rows, ...localRows.filter((r) => !known.has(r.url))], state, settings.now(), log);
  const bad = reports.filter((r) => !r.ok).sort((a, b) => a.outlet.localeCompare(b.outlet));
  for (const r of bad) console.log(`${r.outlet.padEnd(34).slice(0, 34)} ${r.note.padEnd(26).slice(0, 26)} ${r.url}`);
  console.log(`${reports.length - bad.length} of ${reports.length} feeds work. The ${bad.length} above do not answer from here.`);
}

/** The last lines of the log have to arrive before the program ends. */
const written = () => new Promise<void>((ok) => { process.stdout.write('', () => ok()); setTimeout(ok, 8000); });
if (process.argv[1] && /(newsroom\.mjs|run\.ts)$/.test(process.argv[1])) {
  (process.argv.includes('--check') ? checkFeeds() : run()).then(async () => { await written(); process.exit(0); }, async (e) => { console.error(`::error::${calm((e as Error).message)}`); await written(); process.exit(1); });
}
