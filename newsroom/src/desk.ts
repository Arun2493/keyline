import { Cluster, group, rank, tokens } from '../../src/lib/cluster';
import { choose, storyId } from '../../src/lib/compose';
import { countryName, placesIn, REGIONS, regionName, regionOf } from '../../src/lib/geo';
import { guessTopic } from '../../src/lib/topics';
import { hash, shorten } from '../../src/lib/text';
import { coverWorld, spreadOut, takeTurns } from '../../src/lib/world';
import type { Opinion, Region, SourceRef, Story } from '../../src/types';
import { checkOpinion, checkStory, GoodStory, RawOpinion, RawStory } from './check';
import { Claude, inParallel, StopWriting } from './claude';
import { languageName } from './language';
import { DESK, GIST, OPINION, SHOW_DESK, STORY } from './prompts';
import type { Article } from './read';
import { settings } from './settings';
import type { Brief, Own, State } from './state';

const HOUR = 3.6e6;
const articles = (c: Cluster) => c.docs as Article[];

/** One event and every article about it, in every language. */
export interface Event { all: Article[]; cluster: Cluster; outlets: number; nations: number; score: number }

/**
 * Groups articles into events across languages. Each language is grouped on its own first. The biggest groups get an English
 * headline, and that headline joins them to the same event in other languages.
 */
export async function findEvents(news: Article[], claude: Claude, state: State, at: number, log: (s: string) => void): Promise<Event[]> {
  const english = news.filter((a) => a.lang === 'en');
  const byLang = new Map<string, Article[]>();
  for (const a of news) if (a.lang !== 'en') byLang.set(a.lang, [...(byLang.get(a.lang) ?? []), a]);
  const foreign: { rep: Article; members: Article[]; score: number }[] = [];
  for (const [lang, list] of byLang) {
    const top = rank(group(list), at).slice(0, /^(es|fr|de|pt|ar|zh|ru)/.test(lang) ? 12 : 6);
    for (const c of top) {
      const m = articles(c);
      const rep = m.find((a) => state.gists[a.id]) ?? [...m].sort((a, b) => Math.min(b.summary.length, 300) - Math.min(a.summary.length, 300) || a.depth - b.depth)[0];
      foreign.push({ rep, members: m, score: c.score });
    }
  }
  if (claude.client) await translate(foreign.map((f) => f.rep), claude, state, at, log);
  const stand = new Map<string, Article[]>();
  const pool: Article[] = [...english];
  for (const f of foreign) {
    const g = state.gists[f.rep.id];
    if (!g) continue;
    const id = `g-${f.rep.id}`;
    stand.set(id, f.members);
    pool.push({ ...f.rep, id, title: g.title, summary: g.gist, key: undefined, depth: Math.min(...f.members.map((m) => m.depth)), published: Math.max(...f.members.map((m) => m.published)) });
  }
  const ranked = rank(group(pool), at);
  const events = ranked.map((c) => {
    const all = articles(c).flatMap((a) => stand.get(a.id) ?? [a]);
    const outlets = new Set(all.map((a) => a.outlet)).size;
    const nations = new Set(all.map((a) => a.country).filter(Boolean)).size;
    const age = Math.max(0, at - c.newest) / HOUR;
    const top = Math.max(...all.map((a) => 1 - a.depth));
    return { all, cluster: c, outlets, nations, score: Math.log2(1 + outlets) + 1.3 * Math.log2(1 + nations) + 0.8 * top - age / 9 };
  }).sort((a, b) => b.score - a.score);
  log(`${pool.length} articles in ${byLang.size + 1} languages make ${events.length} events, ${events.filter((e) => e.outlets > 1).length} with more than one outlet`);
  return events;
}

async function translate(list: Article[], claude: Claude, state: State, at: number, log: (s: string) => void) {
  const need = list.filter((a) => !state.gists[a.id]);
  const parts = Array.from({ length: Math.ceil(need.length / 24) }, (_, i) => need.slice(i * 24, i * 24 + 24));
  let done = 0;
  await inParallel(parts, 4, async (part) => {
    try {
      const { data } = await claude.ask<{ items: { n: number; title: string; gist: string }[] }>(GIST, [{
        role: 'user',
        content: JSON.stringify(part.map((a, n) => ({ n, language: languageName(a.lang) ?? a.lang, title: a.title.slice(0, 220), extract: a.summary.slice(0, 420) }))),
      }]);
      for (const x of data.items) if (part[x.n] && x.title) { state.gists[part[x.n].id] = { title: x.title.slice(0, 160), gist: x.gist.slice(0, 320), at }; done++; }
    } catch (e) {
      if (!(e instanceof StopWriting)) log(`Translating: ${(e as Error).message}`);
    }
  });
  if (need.length) log(`Put ${done} of ${need.length} headlines from other languages into English`);
}

const titleOf = (e: Event) => e.cluster.docs[0].title;
const place = (e: Event) => placesIn(titleOf(e), e.cluster.docs.slice(0, 4).map((d) => `${d.title} ${d.summary.slice(0, 200)}`).join(' '))[0];
const parts = new WeakMap<Event, Region | 'none'>();
/** The part of the world an event belongs to, judged by the places in its headline. */
export const partOf = (e: Event): Region | undefined => {
  if (!parts.has(e)) parts.set(e, regionOf(place(e) ?? '') ?? 'none');
  const p = parts.get(e)!;
  return p === 'none' ? undefined : p;
};
const topicOf = (e: Event) => {
  const votes = new Map<string, number>();
  for (const a of e.all) if (a.topic && a.topic !== 'world') votes.set(a.topic, (votes.get(a.topic) ?? 0) + 1);
  const hint = [...votes].sort((a, b) => b[1] - a[1])[0];
  return guessTopic(titleOf(e), e.cluster.docs[0].summary, hint && hint[1] * 2 >= e.all.length ? hint[0] : undefined);
};

/**
 * Picks the stories of this edition. Claude chooses from the strongest events. Without Claude, a simple rule keeps the mix.
 * Either way, no part of the world is left out when something was reported there.
 */
export async function pickEvents(all: Event[], claude: Claude, at: number, log: (s: string) => void): Promise<Event[]> {
  const want = settings.stories;
  // Films, music and games have a desk of their own. Only what the whole world talks about competes with the news.
  const events = all.filter((e) => topicOf(e) !== 'entertainment' || e.outlets >= 10);
  const strong = events.filter((e) => e.outlets > 1).slice(0, 130);
  const solo = (t: (e: Event) => boolean, n: number) => events.filter((e) => e.outlets === 1 && t(e) && e.cluster.docs[0].summary.length > 80).slice(0, n);
  // Science often starts at one outlet, so it gets a fair chance too.
  // The same goes for parts of the world that few outlets write about.
  const local = REGIONS.flatMap((r) => events.filter((e) => partOf(e) === r.key && e.cluster.docs[0].summary.length > 60).slice(0, 16));
  const list = [...new Set([...strong, ...local, ...solo((e) => /science|health|climate|culture|tech/.test(topicOf(e)), 28), ...solo((e) => topicOf(e) === 'world', 15)])];
  const least = settings.perRegion;
  // The World page leaves films, music and games out, so they do not count for a part of the world here either.
  const news = (e: Event) => (topicOf(e) === 'entertainment' ? undefined : partOf(e));
  const whole = (picked: Event[]) => {
    const ranked = [...list].sort((a, b) => b.score - a.score), low = Math.max(1, least - 1);
    const full = spreadOut(coverWorld(picked, ranked, news, low, want + 6), ranked, (e) => ({ outlets: e.outlets, outlet: e.all[0].outlet, part: news(e) }), low);
    log(`Stories per part of the world: ${REGIONS.map((r) => `${r.name} ${full.filter((e) => news(e) === r.key).length}`).join(', ')}. ${full.filter((e) => e.outlets === 1).length} of ${full.length} rest on one outlet`);
    return full;
  };
  if (claude.client) {
    try {
      const { data } = await claude.ask<{ picks: { n: number; same: number[] }[] }>(DESK(want, least), [{
        role: 'user',
        content: list.map((e, n) => `[${n}] ${partOf(e) ? `${regionName(partOf(e)!)}. ` : ''}${e.outlets} outlets, ${e.nations} countries, ${Math.max(1, Math.round((at - e.cluster.newest) / HOUR))} h ago. ${titleOf(e).slice(0, 150)}${e.outlets < 4 ? `. ${e.cluster.docs[0].summary.slice(0, 110)}` : ''}`).join('\n'),
      }]);
      const used = new Set<number>();
      const picked: Event[] = [];
      for (const p of data.picks) {
        if (!list[p.n] || used.has(p.n)) continue;
        used.add(p.n);
        let e = list[p.n];
        for (const s of p.same) if (list[s] && !used.has(s)) { used.add(s); e = join(e, list[s]); }
        picked.push(e);
        if (picked.length >= want) break;
      }
      if (picked.length >= Math.min(want, list.length) * 0.5) {
        log(`The desk chose ${picked.length} of ${list.length} events`);
        return whole(picked);
      }
      log(`The desk chose only ${picked.length}, so the simple rule chooses this time`);
    } catch (e) {
      log(`The simple rule chooses this time (${(e as Error).message})`);
    }
  }
  const byCluster = new Map(list.map((e) => [e.cluster, e]));
  return whole(choose(list.map((e) => { e.cluster.score = e.score; return e.cluster; }).sort((a, b) => b.score - a.score), want, (c) => topicOf(byCluster.get(c)!), (c) => place(byCluster.get(c)!)).map((c) => byCluster.get(c)!));
}
/** Films, series, music and games from as many countries as possible. */
export async function pickShow(events: Event[], taken: Event[], claude: Claude, at: number, log: (s: string) => void): Promise<Event[]> {
  const want = settings.entertainment, has = new Set(taken.flatMap((e) => e.all.map((a) => a.id)));
  const list = events.filter((e) => topicOf(e) === 'entertainment' && !e.all.some((a) => has.has(a.id)) && e.cluster.docs[0].summary.length > 60);
  if (!want || !list.length) return [];
  const land = (e: Event) => place(e) ?? e.all[0].country ?? '';
  const inTurn = (l: Event[]) => takeTurns(l.map((e) => ({ e, outlet: e.all[0].outlet, country: land(e), publishedAt: new Date(e.cluster.newest).toISOString() })), 2, 90, 12).map((x) => x.e);
  // The strongest from everywhere, and the best of each country, so that no country fills the list.
  const pool = [...new Set([...list.slice(0, 45), ...inTurn(list)])].slice(0, 90);
  let picked: Event[] = [];
  if (claude.client) {
    try {
      const { data } = await claude.ask<{ picks: { n: number; same: number[] }[] }>(SHOW_DESK(want), [{
        role: 'user',
        content: pool.map((e, n) => `[${n}] ${land(e) ? `${countryName(land(e))}. ` : ''}${e.outlets} outlets, ${Math.max(1, Math.round((at - e.cluster.newest) / HOUR))} h ago. ${titleOf(e).slice(0, 150)}. ${e.cluster.docs[0].summary.slice(0, 110)}`).join('\n'),
      }]);
      const used = new Set<number>();
      for (const p of data.picks) {
        if (!pool[p.n] || used.has(p.n) || picked.length >= want) continue;
        used.add(p.n);
        let e = pool[p.n];
        for (const s of p.same) if (pool[s] && !used.has(s)) { used.add(s); e = join(e, pool[s]); }
        picked.push(e);
      }
    } catch (e) {
      if (!(e instanceof StopWriting)) log(`The entertainment desk: ${(e as Error).message}`);
    }
  }
  if (picked.length < want / 2) picked = [...picked, ...inTurn(list).filter((e) => !picked.includes(e))].slice(0, want);
  log(`Entertainment: ${picked.length} of ${list.length} events, from ${new Set(picked.map(land)).size} countries`);
  return picked;
}

function join(a: Event, b: Event): Event {
  const all = [...new Map([...a.all, ...b.all].map((x) => [x.id, x])).values()];
  return { all, cluster: { ...a.cluster, docs: [...a.cluster.docs, ...b.cluster.docs], newest: Math.max(a.cluster.newest, b.cluster.newest) }, outlets: new Set(all.map((x) => x.outlet)).size, nations: new Set(all.map((x) => x.country).filter(Boolean)).size, score: Math.max(a.score, b.score) };
}

/** The story we already have about this event, if there is one. */
export function known(e: Event, state: State, at: number): Brief | undefined {
  const ids = new Set(e.all.map((a) => a.id));
  let best: Brief | undefined, top = 0;
  for (const b of Object.values(state.briefs)) {
    if (at - b.wroteAt > 72 * HOUR) continue;
    const both = b.articles.filter((x) => ids.has(x)).length;
    const share = both / Math.min(ids.size, b.articles.length);
    if (both && share >= 0.34 && share * both > top) { top = share * both; best = b; }
  }
  return best;
}

/** One article per outlet, with countries taking turns, so a reader sees how different places report it. The country where it happens comes first. */
export function mixed(all: Article[], n: number, home?: string): Article[] {
  const perOutlet = new Map<string, Article>();
  const good = (a: Article) => (a.lang === 'en' ? 0.5 : 0) + (1 - a.depth) * 0.6 + Math.min(a.summary.length, 320) / 320;
  for (const a of [...all].sort((x, y) => good(y) - good(x))) if (!perOutlet.has(a.outlet)) perOutlet.set(a.outlet, a);
  const byCountry = new Map<string, Article[]>();
  for (const a of perOutlet.values()) byCountry.set(a.country, [...(byCountry.get(a.country) ?? []), a]);
  const lines = [...byCountry].sort(([a], [b]) => Number(b === home) - Number(a === home)).map(([, l]) => l);
  const out: Article[] = [];
  for (let i = 0; out.length < n && lines.some((l) => l[i]); i++) for (const l of lines) if (l[i] && out.length < n) out.push(l[i]);
  return out;
}
const refs = (all: Article[], state: State, home?: string): SourceRef[] => mixed(all, 14, home).map((a) => {
  const lang = languageName(a.lang);
  return { outlet: a.outlet, country: a.country, title: (lang && state.gists[a.id]?.title) || a.title, url: a.url, ...(lang ? { lang } : {}) };
});

const stamp = (t: number) => new Date(t).toLocaleString('en-GB', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const safe = (s: string) => s.replace(/</g, '‹').replace(/>/g, '›');

/** Writes or updates the stories. Stories that have not changed much keep their words, so "Read" stays true. */
export async function writeStories(events: Event[], claude: Claude, state: State, at: number, log: (s: string) => void): Promise<Brief[]> {
  const result: (Brief | undefined)[] = new Array(events.length);
  const todo: { e: Event; i: number; old?: Brief }[] = [];
  const claimed = new Set<Brief>();
  events.forEach((e, i) => {
    const found = known(e, state, at);
    const old = found && !claimed.has(found) ? found : undefined;
    if (old) {
      claimed.add(old);
      const more = e.all.filter((a) => !old.articles.includes(a.id)).length;
      const hours = (at - old.wroteAt) / HOUR;
      refreshBrief(old, e, state);
      result[i] = old;
      if ((hours >= 2 && more >= Math.max(3, old.wroteFrom * 0.35)) || (hours >= 6 && more >= 2)) todo.push({ e, i, old });
    } else if (!found) todo.push({ e, i });
  });
  let made = 0, updated = 0, dropped = 0;
  await inParallel(todo, 5, async ({ e, i, old }) => {
    try {
      const written = await writeOne(e, claude, state, at, old?.story);
      if (!written) { dropped++; return; }
      const { photos, lookup, dates, ...rest } = written;
      const oldest = Math.min(...e.all.map((a) => a.published));
      let id = old?.story.id ?? storyId({ ...e.cluster, docs: e.all });
      if (!old && state.briefs[id]) id = hash(`${id}${at}`);
      const story: Story & Own = {
        id, ...rest, sources: refs(e.all, state, rest.countries[0]), outlets: e.outlets, nations: Math.max(1, e.nations),
        publishedAt: old?.story.publishedAt ?? new Date(Math.max(oldest, at - 36 * HOUR)).toISOString(),
        ...(old ? { updatedAt: new Date(at).toISOString(), posts: old.story.posts, background: old.story.background, hook: old.story.hook, shift: old.story.shift, who: old.story.who, more: old.story.more, ...(old.story.picture ? { picture: old.story.picture } : {}) } : {}), photos, lookup, dates,
      };
      const b: Brief = { story, articles: [...new Set([...(old?.articles ?? []), ...e.all.map((a) => a.id)])].slice(-160), wroteFrom: e.all.length, wroteAt: at, score: e.score };
      state.briefs[id] = b;
      result[i] = b;
      if (old) updated++; else made++;
    } catch (err) {
      if (!(err instanceof StopWriting)) log(`A story could not be written: ${(err as Error).message}`);
    }
  });
  log(`Wrote ${made} new stories, updated ${updated}, kept ${result.filter(Boolean).length - made - updated}, left out ${dropped}`);
  return result.filter((b): b is Brief => !!b);
}

function refreshBrief(b: Brief, e: Event, state: State) {
  b.articles = [...new Set([...b.articles, ...e.all.map((a) => a.id)])].slice(-160);
  b.score = e.score;
  b.story.outlets = Math.max(b.story.outlets, e.outlets);
  b.story.nations = Math.max(b.story.nations, e.nations);
  const seen = new Set<string>();
  b.story.sources = [...refs(e.all, state, b.story.countries[0]), ...b.story.sources].filter((r) => !seen.has(r.outlet) && seen.add(r.outlet)).slice(0, 14);
}

async function writeOne(e: Event, claude: Claude, state: State, at: number, old?: Story): Promise<GoodStory | null> {
  const picks = mixed(e.all, 10, place(e));
  const extract = (a: Article) => shorten(a.summary, 110);
  const reports = picks.map((a) => `${a.title}\n${a.summary.slice(0, 1200)}\n${state.gists[a.id] ? `${state.gists[a.id].title} ${state.gists[a.id].gist}` : ''}`);
  const dates = [...new Set(picks.map((a) => a.published)), at];
  const ask = [
    `Now it is ${stamp(at)} UTC.`,
    '<reports>',
    ...picks.map((a, n) => `<report n="${n + 1}" outlet="${safe(a.outlet)}"${a.country ? ` country="${countryName(a.country)}"` : ''} published="${stamp(a.published)}">\n<title>${safe(a.title)}</title>\n<extract>${safe(extract(a))}</extract>\n</report>`),
    '</reports>',
    `${e.outlets} outlets in ${Math.max(1, e.nations)} countries carry this story.`,
    ...(old ? [`The app already has the version below. Keep what is still right, and change what the newer reports change.\n<current>${safe(JSON.stringify({ headline: old.headline, summary: old.summary, points: old.points, why: old.why, next: old.next ?? null }))}</current>`] : []),
  ].join('\n');
  const turns: { role: 'user' | 'assistant'; content: string }[] = [{ role: 'user', content: ask }];
  for (let go = 0; go < 3; go++) {
    const { data, text } = await claude.ask<RawStory>(STORY, turns);
    if (data.skip) return null;
    const { ok, problems } = checkStory(data, reports, dates, go === 2);
    if (ok) return ok;
    turns.push({ role: 'assistant', content: text }, { role: 'user', content: `Please fix this and send the whole story again:\n- ${problems.join('\n- ')}` });
  }
  return null;
}

/** Editorials, columns and magazine pieces: a mix of outlets and countries, each in a few plain sentences. */
export async function writeOpinions(list: Article[], claude: Claude, state: State, at: number, log: (s: string) => void): Promise<Opinion[]> {
  const rested = list.filter((a) => a.summary.length > 60 && !/\b(podcast|crossword|horoscope|quiz|newsletter|letters? to the editor|cartoon)\b/i.test(a.title)).sort((a, b) => b.published - a.published);
  const line = (['opinion', 'magazine'] as const).flatMap((kind) => takeTurns(
    rested.filter((a) => a.kind === kind && state.opinions[a.id]?.opinion !== null).map((a) => ({ a, outlet: a.outlet, country: a.country, publishedAt: new Date(a.published).toISOString() })),
    3, Math.ceil(settings.opinions * (kind === 'opinion' ? 0.5 : 0.6)), kind === 'opinion' ? 12 : 24,
  ).map((x) => x.a));
  const bag = new Map(rested.map((a) => [a.id, new Set(tokens(`${state.gists[a.id]?.title ?? a.title} ${a.summary.slice(0, 400)}`))]));
  let made = 0;
  await inParallel(line.filter((a) => !state.opinions[a.id]), 5, async (a) => {
    const mine = bag.get(a.id)!;
    const others = rested
      .filter((b) => b.outlet !== a.outlet && b.lang === 'en')
      .map((b) => ({ b, n: [...bag.get(b.id)!].filter((t) => mine.has(t)).length }))
      .filter((x) => x.n >= 3).sort((x, y) => y.n - x.n).slice(0, 8).map((x) => x.b);
    const ask = [
      `Now it is ${stamp(at)} UTC.`,
      `<piece outlet="${safe(a.outlet)}"${a.country ? ` country="${countryName(a.country)}"` : ''}${a.author ? ` author="${safe(a.author.slice(0, 60))}"` : ''} published="${stamp(a.published)}">\n<title>${safe(a.title)}</title>\n<extract>${safe(shorten(a.summary, 170))}</extract>\n</piece>`,
      '<other_pieces>',
      ...others.map((b, n) => `[${n}] ${safe(b.outlet)}: ${safe(b.title)}. ${safe(shorten(b.summary, 45))}`),
      '</other_pieces>',
    ].join('\n');
    const turns: { role: 'user' | 'assistant'; content: string }[] = [{ role: 'user', content: ask }];
    try {
      for (let go = 0; go < 2; go++) {
        const { data, text } = await claude.ask<RawOpinion>(OPINION, turns);
        if (data.skip) { state.opinions[a.id] = { opinion: null, at }; return; }
        const { ok, problems } = checkOpinion(data, `${a.title}\n${a.summary}`, [a.published, at], go === 1);
        if (ok) {
          const { other, ...rest } = ok;
          const o = other && others[other.n];
          const lang = languageName(a.lang);
          state.opinions[a.id] = {
            at,
            opinion: {
              id: a.id, ...rest, kind: a.kind === 'magazine' ? 'Magazine' : rest.kind === 'Magazine' ? 'Opinion' : rest.kind, outlet: a.outlet, country: a.country,
              author: a.author && !/http|@|staff|editor|admin/i.test(a.author) && a.author.length < 60 ? a.author.replace(/,.*$/, '') : undefined,
              ...(lang ? { lang } : {}), ...(o ? { other: { text: other.text, outlet: o.outlet, url: o.url } } : {}),
              url: a.url, publishedAt: new Date(a.published).toISOString(),
            },
          };
          made++;
          return;
        }
        turns.push({ role: 'assistant', content: text }, { role: 'user', content: `Please fix this and send the whole answer again:\n- ${problems.join('\n- ')}` });
      }
      state.opinions[a.id] = { opinion: null, at };
    } catch (e) {
      if (!(e instanceof StopWriting)) log(`An editorial could not be written: ${(e as Error).message}`);
    }
  });
  const out = line.map((a) => state.opinions[a.id]?.opinion).filter((o): o is Opinion => !!o);
  log(`Wrote ${made} new editorials and magazine pieces, ${out.length} in this edition`);
  // Countries take turns in the list as well.
  return (['opinion', 'magazine'] as const).flatMap((k) => takeTurns(out.filter((o) => (o.kind === 'Magazine') === (k === 'magazine')), 3, settings.opinions));
}
