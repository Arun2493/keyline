import type { KeptWs } from './ws';
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { DayRecap, EarthEvent, FactCheck, Game, Opinion, Story, WeekRecap } from '../../src/types';
import { settings } from './settings';

/** What we remember about a story but do not send to phones. */
export interface Own {
  /** Searches for a photo, and when we last looked for one. */
  photos?: string[]; looked?: number;
  lookup?: string[]; dates?: { date: string; text: string }[];
}
/** One story we wrote, with the articles it was written from. */
export interface Brief {
  story: Story & Own;
  /** Ids of every article that belongs to the story. */
  articles: string[];
  /** How many of them there were when we last wrote it. */
  wroteFrom: number;
  wroteAt: number;
  score: number;
}
export interface State {
  version: 1;
  /** The map game of the day, and the countries of the last ones, so they do not come again too soon. */
  game?: { game: Game; past: string[] };
  /** The tables of the leagues, and when their pages were read. */
  tables?: Record<string, { read: number; list: import('../../src/types').League[] }>;
  /** Whether a fact belongs to its story, by story and sentence. */
  fits?: Record<string, { at: number; ok: boolean; /** How close its meaning is to the news itself. */ near?: number }>;
  /** The way in which tables and results were read. */
  sportRule?: number;
  /** Who won the last races and golf tournaments. */
  races?: Record<string, { read: number; list: import('../../src/types').Match[] }>;
  /** Results of the last days. A sport with one match a week would be empty most of the time without them. */
  scores?: import('../../src/types').Match[];
  /** A word, a fact and the history of each day, so that they are asked for once. */
  daily?: Record<string, import('../../src/types').Daily>;
  briefs: Record<string, Brief>;
  opinions: Record<string, { opinion: Opinion | null; at: number }>;
  /** English headline and gist of articles in other languages. */
  gists: Record<string, { title: string; gist: string; at: number }>;
  facts: Record<string, { fact: FactCheck | null; at: number }>;
  /** The first lines of Wikipedia articles. */
  intros: Record<string, { title: string; text: string; url: string; at: number } | { text: ''; at: number }>;
  /** When we first saw articles that carry no date. */
  firstSeen: Record<string, number>;
  /** How many hours in a row a feed has failed. */
  fails: Record<string, number>;
  spent: { day: string; usd: number };
  x: { day: string; stories: number };
  day?: { recap: DayRecap; at: number };
  week?: { recap: WeekRecap; at: number };
  earth?: { list: EarthEvent[]; at: number };
  /** Articles of Wikipedia that fit a story, by the id of the story. */
  /** The big news of the last week, see alerts.ts. */
  big?: import('../../src/types').BigNews[];
  /** Articles of sites without a feed, by address. */
  looked?: Record<string, { title: string; summary: string; published: number; picture?: string; at: number }>;
  about?: Record<string, { at: number; pages: { title: string; text: string; url: string }[] }>;
  /** The last story of every country, for hours in which its papers are silent. */
  lands?: Record<string, Story>;
  /** The articles of each story by its id, so that it keeps this id from hour to hour. See keep.ts. */
  names?: Record<string, { at: number; head: string; of: string[] }>;
  /** Feeds of local news sites that are gone. */
  local?: { gone: string[]; at: number };
  /** The five Ws and the five whys of each story. */
  ws?: Record<string, KeptWs>;
  /** The sentence that carries the point of a view, by the id of the view. Without `t` the page has none, or may not be read. */
  points?: Record<string, { at: number; t?: string; /** What could follow, in the author's words. */ m?: string; /** The photo that the page offers. */ p?: string; rule?: number }>;
  /** When we first saw an article of a town that carries no date. */
  townSeen?: Record<string, number>;
}

const fresh = (): State => ({ version: 1, briefs: {}, opinions: {}, gists: {}, facts: {}, intros: {}, firstSeen: {}, fails: {}, spent: { day: '', usd: 0 }, x: { day: '', stories: 0 } });
const file = () => join(settings.cache, 'state.json');

/** Yesterday's memory: from the cache, or from the published site when the cache is gone. */
export async function loadState(): Promise<{ state: State; from: 'cache' | 'site' | 'new' }> {
  const good = (s: State) => s?.version === 1 && !!s.briefs;
  try {
    const s = JSON.parse(readFileSync(file(), 'utf8')) as State;
    if (good(s)) return { state: { ...fresh(), ...s }, from: 'cache' };
  } catch { /* No cache yet. */ }
  try {
    if (/YOURNAME/.test(settings.site)) throw new Error('No site yet');
    const res = await fetch(`${settings.site}/state.json`, { signal: AbortSignal.timeout(20000) });
    const s = (await res.json()) as State;
    if (res.ok && good(s)) return { state: { ...fresh(), ...s }, from: 'site' };
  } catch { /* First run. */ }
  return { state: fresh(), from: 'new' };
}

const DAY = 864e5;
export function saveState(s: State, at: number): string {
  const keep = <T>(o: Record<string, T>, ok: (v: T) => boolean) => Object.fromEntries(Object.entries(o).filter(([, v]) => ok(v)));
  s.briefs = keep(s.briefs, (b) => at - Date.parse(b.story.publishedAt) < 9 * DAY);
  s.opinions = keep(s.opinions, (o) => at - o.at < 12 * DAY);
  s.facts = keep(s.facts, (f) => at - f.at < 25 * DAY);
  s.intros = keep(s.intros, (i) => at - i.at < 10 * DAY);
  if (s.looked) s.looked = keep(s.looked, (x) => at - x.at < 40 * DAY);
  if (s.about) s.about = keep(s.about, (a) => at - a.at < 8 * DAY);
  if (s.lands) s.lands = keep(s.lands, (x) => at - Date.parse(x.publishedAt) < 7 * DAY);
  s.gists = keep(s.gists, (g) => at - g.at < 4 * DAY);
  s.firstSeen = keep(s.firstSeen, (t) => at - t < 9 * DAY);
  const text = JSON.stringify(s);
  mkdirSync(settings.cache, { recursive: true });
  // Written to a second file first, so a run that stops half way never leaves half a memory.
  writeFileSync(`${file()}.new`, text);
  renameSync(`${file()}.new`, file());
  return text;
}
export const utcDay = (t: number) => new Date(t).toISOString().slice(0, 10);
