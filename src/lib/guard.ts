import type { BigNews, ComingUp, Daily, EarthEvent, Edition, FactCheck, Game, Headline, League, Line, Match, Opinion, Picture, Question, Quote, Round, Said, SourceRef, Story, Topic } from '../types';
import { webLink } from './address';
import { COUNTRIES } from './geo';
import { hash } from './text';

const TOPIC = new Set<Topic>(['world', 'business', 'tech', 'science', 'health', 'climate', 'sport', 'culture', 'entertainment', 'politics', 'lifestyle']);
const is = (x: unknown): x is string => typeof x === 'string';
const words = (x: unknown): x is string => is(x) && !!x.trim();
const list = <T>(x: unknown, ok: (v: T) => boolean): T[] => (Array.isArray(x) ? (x as T[]).filter((v) => !!v && ok(v)) : []);
const day = (x: unknown) => is(x) && Number.isFinite(Date.parse(x));
const number = (x: unknown, or: number) => (typeof x === 'number' && Number.isFinite(x) ? x : or);
const lands = (x: unknown) => list<string>(x, (c) => is(c) && (c === 'UN' || !!COUNTRIES[c]));
const said = (x: Said | undefined) => (!!x && words(x.text) && is(x.by) && webLink(x.url) ? x : undefined);
/** A photo comes from the web, or lies next to the edition. */
const photo = (x: unknown) => is(x) && (!!webLink(x) || /^(\.{0,2}\/)?[\w-][\w./-]*$/.test(x));

const knownOf = (k: Story['known']): Story['known'] => {
  const why = said(k?.why), context = list<Said>(k?.context, (x) => !!said(x)), facts = list<Said>(k?.facts, (x) => !!said(x));
  return why || context.length || facts.length ? { ...(why ? { why } : {}), ...(context.length ? { context } : {}), ...(facts.length ? { facts } : {}) } : undefined;
};
const pictureOf = (p: Picture | undefined): Picture | undefined => (p && photo(p.url) ? { ...p, credit: is(p.credit) ? p.credit : '', caption: is(p.caption) ? p.caption : undefined, small: photo(p.small) ? p.small : undefined, back: photo(p.back) ? p.back : undefined, link: webLink(p.link) } : undefined);
const ref = (r: SourceRef) => is(r.outlet) && is(r.title) && !!webLink(r.url) && (r.text === undefined || is(r.text));

const lineOf = (x: Line | undefined): Line | undefined => (x && words(x.text) ? { text: x.text, ...(is(x.by) && webLink(x.url) ? { by: x.by, url: x.url } : {}), ...(words(x.ask) ? { ask: x.ask } : {}), ...(x.old === true ? { old: true } : {}) } : undefined);
const wsOf = (w: Story['ws']): Story['ws'] => (w && typeof w === 'object' ? { who: lineOf(w.who), what: lineOf(w.what), when: lineOf(w.when), where: lineOf(w.where), why: lineOf(w.why), how: lineOf(w.how) } : undefined);

function story(s: Story): Story | undefined {
  if (!words(s.id) || !TOPIC.has(s.topic) || !words(s.headline) || !is(s.summary) || !day(s.publishedAt)) return undefined;
  return {
    ...s,
    countries: lands(s.countries), place: is(s.place) ? s.place : '', keyline: is(s.keyline) ? s.keyline : '', why: is(s.why) ? s.why : '',
    points: list<string>(s.points, is), words: list(s.words, (w) => is(w.term) && is(w.meaning)),
    sources: list<SourceRef>(s.sources, (r) => is(r.outlet) && !!webLink(r.url)),
    outlets: number(s.outlets, 1), nations: number(s.nations, 1), updatedAt: day(s.updatedAt) ? s.updatedAt : undefined,
    picture: pictureOf(s.picture),
    known: knownOf(s.known), ours: s.ours === true ? true : undefined,
    ws: wsOf(s.ws),
    whys: s.whys ? list<Line>(s.whys, (x) => !!lineOf(x)).map((x) => lineOf(x)!).slice(0, 5) : undefined,
    next: words(s.next) ? s.next : undefined,
    trail: s.trail ? list<NonNullable<Story['trail']>[number]>(s.trail, (x) => day(x.date) && words(x.text)).slice(-6) : undefined,
    voice: s.voice && is(s.voice.at) && Array.isArray(s.voice.by) ? s.voice : undefined,
    aid: s.aid && is(s.aid.title) && Array.isArray(s.aid.items) ? s.aid : undefined,
    who: s.who ? list(s.who, (w) => is(w.name) && is(w.text)) : undefined,
    posts: s.posts ? list(s.posts, (x) => is(x.name) && is(x.text) && !!webLink(x.url)) : undefined,
    more: s.more ? list(s.more, (x) => is(x.title) && !!webLink(x.url)) : undefined,
  };
}
export const soundNews = (x: unknown): BigNews[] => list<BigNews>(x, (b) => words(b.id) && day(b.at) && TOPIC.has(b.topic) && words(b.headline) && is(b.text) && is(b.place) && Number.isFinite(b.outlets) && Number.isFinite(b.nations)).slice(0, 30);
const view = (o: Opinion) => words(o.id) && TOPIC.has(o.topic) && words(o.headline) && is(o.summary) && is(o.outlet) && is(o.country) && day(o.publishedAt) && !!webLink(o.url) && Array.isArray(o.points) && Array.isArray(o.words) && (!o.other || (is(o.other.text) && !!webLink(o.other.url)));
const check = (f: FactCheck) => words(f.id) && TOPIC.has(f.topic) && words(f.claim) && is(f.verdict) && is(f.truth) && is(f.outlet) && day(f.publishedAt) && !!webLink(f.url);

/** The news of one town, as the newsroom writes it: title, address and time of each article. */
export function soundTown(x: unknown, outlet: string): { at: number; list: Headline[] } {
  const f = x as { at?: unknown; list?: unknown };
  if (!f || typeof f !== 'object' || !day(f.at)) throw new Error('Unknown format');
  return { at: Date.parse(f.at as string), list: list<unknown[]>(f.list, (l) => Array.isArray(l) && words(l[0]) && !!webLink(l[1] as string) && day(l[2])).slice(0, 20).map(([title, url, at]) => ({ id: hash(url as string), title: (title as string).slice(0, 300), outlet, url: url as string, at: at as string, local: true })) };
}
/** More stories from one country. */
export const soundStories = (x: unknown): Story[] => list<Story>(x, () => true).flatMap((s) => story(s) ?? []).slice(0, 60);
/**
 * What comes over the internet is looked at before the app keeps it. A part that is broken or leads somewhere strange is left out,
 * so one bad story can never take the app down, not even when somebody changed the file on its way.
 */
/** The map game is all there or not there at all. */
function soundGame(x: unknown): Game | undefined {
  const g = x as Game | undefined;
  const rounds = list<Round>(g?.rounds, (r) => is(r.id) && is(r.iso) && !!COUNTRIES[r.iso] && is(r.text) && is(r.headline) && is(r.outlet) && !!webLink(r.url));
  return g && is(g.day) && Number.isFinite(g.n) && rounds.length === 5 ? { day: g.day, n: g.n, rounds } : undefined;
}
const maybeText = (x: unknown) => x === undefined || is(x);
const maybe = (x: unknown) => x === undefined || (typeof x === 'number' && Number.isFinite(x));
const match = (m: Match) => words(m.id) && is(m.sport) && is(m.league) && words(m.a) && words(m.b) && maybe(m.x) && maybe(m.y) && (m.x === undefined) === (m.y === undefined) && (m.x !== undefined || words(m.how)) && maybeText(m.xs) && maybeText(m.ys) && (m.xs === undefined) === (m.ys === undefined) && day(m.at) && !!webLink(m.url) && is(m.by);
const league = (t: League) => words(t.key) && is(t.sport) && words(t.name) && maybeText(t.group) && Array.isArray(t.cols) && t.cols.length < 9 && t.cols.every(is) && day(t.at) && !!webLink(t.url) && Array.isArray(t.rows) && t.rows.length > 0 && t.rows.length < 60 && t.rows.every((r) => !!r && Number.isFinite(r.pos) && words(r.team) && Array.isArray(r.vals) && r.vals.length === t.cols.length && r.vals.every(is));
const quote = (q: Quote) => words(q.key) && words(q.name) && is(q.land) && /^(index|goods|money)$/.test(q.kind) && maybe(q.value) && maybe(q.pct) && (q.value !== undefined || q.pct !== undefined) && day(q.at) && is(q.by) && !!webLink(q.url) && (q.line === undefined || (Array.isArray(q.line) && q.line.every(Number.isFinite)));
const daily = (d: Daily): Daily[] => {
  if (!is(d.day) || !/^\d{4}-\d\d-\d\d$/.test(d.day)) return [];
  const then = list<Daily['then'][number]>(d.then, (t) => Number.isFinite(t.year) && words(t.text) && !!webLink(t.url)).slice(0, 5), w = d.word, f = d.fact;
  const word = w && words(w.term) && is(w.kind) && words(w.meaning) && webLink(w.url) ? { ...w, use: words(w.use) ? w.use : undefined } : undefined, fact = f && words(f.text) && webLink(f.url) ? f : undefined;
  return word || fact || then.length ? [{ day: d.day, then, ...(word ? { word } : {}), ...(fact ? { fact } : {}) }] : [];
};
export function soundEdition(raw: unknown): Edition {
  const e = raw as Edition;
  if (!e || typeof e !== 'object' || e.version !== 1 || !Array.isArray(e.stories) || !day(e.generatedAt)) throw new Error('Unknown edition format');
  const stories = e.stories.flatMap((s) => (s && story(s)) || []), c = e.counts;
  if (e.stories.length && !stories.length) throw new Error('No sound story in this edition');
  const { day: d, week: w } = e;
  return {
    ...e, stories,
    counts: { outlets: number(c?.outlets, 0), countries: number(c?.countries, 0), articles: number(c?.articles, 0) },
    ...(e.lands ? { lands: list<Story>(e.lands, () => true).flatMap((s) => story(s) ?? []) } : {}),
    radio: e.radio && is(e.radio.at) && Array.isArray(e.radio.by) && Array.isArray(e.radio.has) ? { at: e.radio.at, by: e.radio.by.filter(is), has: e.radio.has.filter(is) } : undefined,
    ...(e.good ? { good: list<Story>(e.good, () => true).flatMap((s) => story(s) ?? []).slice(0, 40) } : {}),
    opinions: list(e.opinions, view).map((o) => ({ ...o, takeaway: words(o.takeaway) ? o.takeaway : undefined, quoted: o.quoted === true || undefined, means: said(o.means), picture: pictureOf(o.picture), known: knownOf(o.known), reads: o.reads ? list<SourceRef>(o.reads, ref) : undefined, same: o.same && ref(o.same) ? o.same : undefined, story: is(o.story) ? o.story : undefined })),
    ...(e.facts ? { facts: list(e.facts, check) } : {}),
    day: d && is(d.lead) && Array.isArray(d.lines) && Array.isArray(d.numbers) ? d : undefined,
    week: w && is(w.lead) && Array.isArray(w.threads) && Array.isArray(w.more) && Array.isArray(w.numbers) && w.threads.every((t) => TOPIC.has(t?.topic) && Array.isArray(t.steps) && Array.isArray(t.storyIds)) ? w : undefined,
    ...(e.coming ? { coming: list<ComingUp>(e.coming, (x) => is(x.date) && is(x.text) && Array.isArray(x.countries)) } : {}),
    ...(e.earth ? { earth: list<EarthEvent>(e.earth, (x) => is(x.kind) && is(x.title) && Number.isFinite(x.lat) && Number.isFinite(x.lng) && day(x.at)) } : {}),
    ...(e.skip ? { skip: list<string>(e.skip, is) } : {}),
    ...(e.big ? { big: soundNews(e.big) } : {}),
    ...(soundGame(e.game) ? { game: soundGame(e.game) } : {}),
    ...(e.quiz ? { quiz: list<Question>(e.quiz, (q) => words(q.q) && words(q.why) && Array.isArray(q.options) && q.options.length > 1 && q.options.length < 5 && q.options.every(words) && Number.isInteger(q.answer) && !!q.options[q.answer]).slice(0, 8) } : {}),
    ...(e.scores ? { scores: list(e.scores, match).slice(0, 200) } : {}),
    ...(e.tables ? { tables: list(e.tables, league).slice(0, 60) } : {}),
    ...(e.markets ? { markets: list(e.markets, quote).slice(0, 60) } : {}),
    ...(e.daily ? { daily: list<Daily>(e.daily, () => true).flatMap(daily).slice(0, 7) } : {}),
    ...(e.tongues ? { tongues: list<string>(e.tongues, is) } : {}),
  };
}
