import type { Edition, FactCheck, Opinion, Story, Topic } from '../types';
import { Cluster, Doc, group, rank, sameNews, tokens } from './cluster';
import { placesIn, countryName, regionOf } from './geo';
import { hardWords } from './glossary';
import { guessShow, guessTopic, viewTopic } from './topics';
import { hash, sentences, shorten, tidyText, viewTitle, wordCount } from './text';
import { explain } from './explain';
import { coverWorld, factFrom, spreadOut, takeTurns } from './world';

/** Finds the clause that carries the most of the story. Returns an exact piece of `text`. */
export function pickKeyline(text: string, weights: Map<string, number>): string {
  const pieces: string[] = [];
  for (const s of sentences(text)) {
    if (wordCount(s) <= 16) pieces.push(s.replace(/[.!?…]+["”’]?$/, ''));
    for (const clause of s.split(/(?:[,;:]\s|\s[–—-]\s)/)) pieces.push(clause.replace(/[.!?…]+["”’]?$/, ''));
  }
  let best = '', top = -1;
  for (const p of pieces) {
    const clean = p.trim();
    const n = wordCount(clean);
    if (n < 4 || n > 18 || !text.includes(clean)) continue;
    let sum = 0;
    for (const t of new Set(tokens(clean))) sum += weights.get(t) ?? 0.05;
    const score = sum / Math.pow(n, 0.55);
    if (score > top) { top = score; best = clean; }
  }
  return best;
}

/** Some sites begin the text with the headline. It stands above the text already. */
const notTwice = (text: string, title: string) => {
  const t = title.replace(/[.!?…]+$/, '');
  if (!text.toLowerCase().startsWith(t.toLowerCase())) return text;
  const rest = text.slice(t.length).replace(/^[\s.:;,!?…–—-]+/, '');
  return wordCount(rest) >= 9 && /^["“‘']?[\p{Lu}\d]/u.test(rest) ? rest : text;
};

/** Builds a story straight from what the outlets say, with no AI. `used` counts how often each outlet already told a story, so others get their turn. */
export function storyFrom(c: Cluster, used: Map<string, number> = new Map()): Story | null {
  // A text that its site cut off comes after a whole one.
  const quality = (d: Doc) => Math.min(wordCount(d.summary), 45) / 45 + (d.picture ? 0.35 : 0) + (1 - d.depth) * 0.3 - (used.get(d.outlet) ?? 0) * 0.25 - (/(…|\.\.\.)["”’)]?$/.test(d.summary) ? 0.3 : 0);
  const docs = [...c.docs].sort((a, b) => quality(b) - quality(a));
  const lead = docs.find((d) => wordCount(d.summary) >= 9) ?? docs[0];
  if (wordCount(lead.summary) < 9) return null;
  const summary = shorten(notTwice(tidyText(lead.summary), lead.title), 60);
  const text = `${lead.title}. ${summary}`;
  const { why, before, facts, points } = explain(docs, lead, text);
  const known = { ...(why ? { why } : {}), ...(before ? { context: [before] } : {}), ...(facts.length ? { facts } : {}) };
  const places = placesIn(lead.title, `${summary} ${docs.slice(0, 5).map((d) => d.title).join(' ')}`);
  const votes = new Map<string, number>();
  for (const d of c.docs) if (d.topic && d.topic !== 'world') votes.set(d.topic, (votes.get(d.topic) ?? 0) + 1);
  const hint = [...votes].sort((a, b) => b[1] - a[1])[0];
  // More than half of the outlets have to put it under a topic. One of two is not enough.
  const topic = guessTopic(lead.title, summary, hint && hint[1] * 2 > c.docs.length ? hint[0] : undefined);
  const seen = new Set<string>();
  const sources = [lead, ...docs.filter((d) => d !== lead)]
    .filter((d) => !seen.has(d.outlet) && seen.add(d.outlet))
    .slice(0, 12)
    .map((d) => ({ outlet: d.outlet, country: d.country, title: d.title, url: d.url }));
  const withPicture = lead.picture ? lead : docs.find((d) => d.picture);
  const oldest = Math.min(...c.docs.map((d) => d.published));
  return {
    id: storyId(c),
    topic,
    ...(topic === 'entertainment' ? { show: guessShow(lead.title, summary) } : {}),
    countries: places,
    place: places.slice(0, 2).map(countryName).join(', '),
    headline: lead.title,
    summary,
    keyline: pickKeyline(summary, c.weights),
    points,
    why: '',
    ...(Object.keys(known).length ? { known } : {}),
    words: hardWords([lead.title, summary, why?.text, before?.text, ...facts.map((f) => f.text), ...points].filter(Boolean).join(' ')),
    picture: withPicture?.picture ? { url: withPicture.picture, credit: withPicture.outlet, link: withPicture.url } : undefined,
    sources,
    outlets: c.outlets,
    nations: c.countries,
    publishedAt: new Date(oldest).toISOString(),
    updatedAt: new Date(c.newest).toISOString(),
  };
}

/** Stays the same from hour to hour as more outlets join, because the oldest article names the story. */
export function storyId(c: Cluster): string {
  const first = [...c.docs].sort((a, b) => a.published - b.published || (a.url < b.url ? -1 : 1))[0];
  return hash(first.url);
}

/** Editorials and magazine pieces in one edition. The page opens with the first ones, and the reader finds the rest by topic, place and publication. */
export const MOST_VIEWS = { editorials: 48, magazines: 60 };

/** Not a view of today, although it stands among them. */
const NO_VIEW = /^from the past pages\b|\b(crossword|sudoku|horoscopes?)\b/i;

export function opinionFrom(d: Doc): Opinion | null {
  if (wordCount(d.summary) < 10 || NO_VIEW.test(d.title)) return null;
  const { title, author } = viewTitle(d.title, d.author && !/http|@/.test(d.author) && d.author.length < 60 ? d.author.replace(/,.*$/, '') : undefined);
  const summary = shorten(notTwice(tidyText(d.summary), title), 60);
  const w = new Map(tokens(`${d.title} ${summary}`).map((t) => [t, 1] as const));
  return {
    id: hash(d.url),
    kind: d.magazine ? 'Magazine' : /editorial/i.test(`${d.url} ${d.title}`) ? 'Editorial' : /theconversation/.test(d.url) ? 'Analysis' : 'Opinion',
    // A science magazine writes about science, also when the words do not say so.
    topic: d.topic && d.topic !== 'world' ? (d.topic as Topic) : viewTopic(d.title, summary),
    outlet: d.outlet,
    country: d.country,
    author,
    headline: title,
    summary,
    keyline: pickKeyline(summary, w),
    points: [],
    words: hardWords(`${d.title} ${summary}`),
    url: d.url,
    publishedAt: new Date(d.published).toISOString(),
  };
}

/** Takes the strongest stories but keeps the edition mixed: no topic or country can fill it. */
export function choose(ranked: Cluster[], want: number, topicOf: (c: Cluster) => Topic, countryOf: (c: Cluster) => string | undefined): Cluster[] {
  const topics = new Map<string, number>(), places = new Map<string, number>();
  const picked: Cluster[] = [], rest: Cluster[] = [];
  for (const c of ranked) {
    if (picked.length >= want) break;
    const t = topicOf(c), p = countryOf(c) ?? '-';
    const okTopic = (topics.get(t) ?? 0) < Math.ceil(want * (t === 'world' ? 0.45 : 0.16));
    const okPlace = p === '-' || (places.get(p) ?? 0) < Math.max(2, Math.ceil(want * 0.14));
    if (okTopic && okPlace) {
      picked.push(c);
      topics.set(t, (topics.get(t) ?? 0) + 1);
      places.set(p, (places.get(p) ?? 0) + 1);
    } else rest.push(c);
  }
  for (const c of rest) if (picked.length < want) picked.push(c);
  return picked.sort((a, b) => b.score - a.score);
}

/** At least this many stories from every part of the world, as long as that much was reported there. */
export const LEAST_PER_REGION = 8;
/** Films, series, music and games in each edition, from as many countries as possible. */
export const LEAST_SHOW = 10;

export function editionFrom(news: Doc[], opinion: Doc[], now: number, want = 45, checks: Doc[] = []): Edition {
  const ranked = rank(group(news), now);
  const memo = new Map<Cluster, Story | null>();
  const story = (c: Cluster) => {
    if (!memo.has(c)) memo.set(c, storyFrom(c));
    return memo.get(c) ?? null;
  };
  const usable = ranked.slice(0, want * 5).filter((c) => story(c));
  const chosen = choose(usable, want, (c) => story(c)!.topic, (c) => story(c)!.countries[0]);
  // Quiet parts of the world rarely reach the top on their own, so look further down the list for them.
  const near = new Map<Cluster, ReturnType<typeof regionOf>>();
  const isShow = (c: Cluster) => c.docs.filter((d) => d.topic === 'entertainment').length * 2 > c.docs.length;
  // The World page leaves films, music and games out, so they do not count for a part of the world here either.
  const partOf = (c: Cluster) => {
    if (!near.has(c)) near.set(c, (memo.has(c) ? story(c)?.topic === 'entertainment' : isShow(c)) ? undefined : regionOf((memo.has(c) ? story(c)?.countries : placesIn(c.docs[0].title, c.docs[0].summary))?.[0] ?? ''));
    return near.get(c);
  };
  const further = ranked.filter((c) => (memo.has(c) ? !!story(c) : wordCount(c.docs[0].summary) >= 12));
  const whole = coverWorld(chosen, further, partOf, LEAST_PER_REGION, want);
  const spread = spreadOut(whole, further, (c) => ({ outlets: c.outlets, outlet: c.docs[0].outlet, part: partOf(c) }), LEAST_PER_REGION);
  const shows = takeTurns(further.filter((c) => isShow(c) && !spread.includes(c)).map((c) => ({ c, outlet: c.docs[0].outlet, country: c.docs[0].country, publishedAt: new Date(c.newest).toISOString() })), 2, 60, 6).map((x) => x.c);
  // Two clusters can still tell the same news. Then the first one stays.
  const mixed = [...spread, ...shows.slice(0, Math.max(0, LEAST_SHOW - spread.filter(isShow).length))].reduce<Cluster[]>((out, x) => (out.some((y) => sameNews(y.docs[0].title, x.docs[0].title)) ? out : [...out, x]), []);
  const told = new Map<string, number>();
  const stories = mixed.flatMap((c) => {
    const s = storyFrom(c, told);
    if (s) told.set(s.sources[0].outlet, (told.get(s.sources[0].outlet) ?? 0) + 1);
    return s ? [s] : [];
  });
  const views = opinion.filter((d) => now - d.published < 7 * 864e5).map(opinionFrom).filter((o): o is Opinion => !!o);
  const opinions = [...takeTurns(views.filter((o) => o.kind !== 'Magazine'), 3, MOST_VIEWS.editorials, 12), ...takeTurns(views.filter((o) => o.kind === 'Magazine'), 3, MOST_VIEWS.magazines, 24)];
  return {
    version: 1,
    generatedAt: new Date(now).toISOString(),
    mode: 'direct',
    counts: {
      outlets: new Set([...news, ...opinion].map((d) => d.outlet)).size,
      countries: new Set([...news, ...opinion].map((d) => d.country)).size,
      articles: news.length + opinion.length,
    },
    stories,
    opinions,
    facts: takeTurns(checks.filter((d) => now - d.published < 21 * 864e5).map(factFrom).filter((f): f is FactCheck => !!f), 3, 12),
  };
}
