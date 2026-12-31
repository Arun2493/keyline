import { readFileSync } from 'node:fs';
import { APP_NAME, PUBLISHER_NAME, SITE_URL, SUPPORT_EMAIL } from '../../src/config';

/** settings.json is read at every run, so a change there counts at once. */
const own = (() => { try { return JSON.parse(readFileSync('settings.json', 'utf8')) as Record<string, string>; } catch { return {}; } })();

const env = process.env;
const num = (v: string | undefined, or: number) => (v && Number.isFinite(+v) ? +v : or);

/** Everything the newsroom can be told from outside. In GitHub: Settings, Secrets and variables, Actions. */
export const settings = {
  app: APP_NAME,
  publisher: env.PUBLISHER_NAME || own.publisher || PUBLISHER_NAME,
  email: env.SUPPORT_EMAIL || own.supportEmail || SUPPORT_EMAIL,
  site: (env.SITE_URL || own.site || SITE_URL).replace(/\/+$/, ''),
  /** Which Claude model writes the stories. */
  model: env.WRITER_MODEL || 'claude-haiku-5-5',
  /** Writing stops for the day when it has cost this much, and starts again the next day. */
  dailyUsd: num(env.DAILY_BUDGET_USD, 1),
  stories: num(env.STORIES, 84),
  /** Films, series, music and games, on top of the news. */
  entertainment: num(env.ENTERTAINMENT, 14),
  /** At least this many stories from every part of the world. */
  perRegion: num(env.STORIES_PER_REGION, 8),
  /** Editorials and magazine pieces together. */
  opinions: num(env.OPINIONS, 90),
  facts: num(env.FACT_CHECKS, 12),
  /** Posts from X are paid by the piece, so this is off until you add a key, and small by default. */
  xToken: env.X_BEARER_TOKEN || '',
  xStoriesADay: num(env.X_STORIES_A_DAY, 4),
  hasWriter: !!env.ANTHROPIC_API_KEY,
  /** Only in a trial run: writes the data into the log. */
  show: env.SHOW_DATA === 'true',
  sources: env.SOURCES_FILE || 'newsroom/sources.json',
  corrections: env.CORRECTIONS_FILE || 'newsroom/corrections.json',
  out: env.SITE_DIR || 'site',
  cache: env.CACHE_DIR || 'newsroom/.cache',
  web: 'newsroom/web',
  /** Where the translators lie. */
  tongues: env.TONGUES_DIR || `${env.HOME}/keyline-tongues`,
  /** Where the small model lies that tells what a text is about. */
  meaning: env.MEANING_DIR || `${env.HOME}/keyline-meaning`,
  /** Storms, floods, fires and more from GDACS, NASA and USGS, for the page "Earth now". */
  earth: env.EARTH !== 'off',
  /** The news sites of single towns, for "Near you". */
  local: env.LOCAL_SITES !== 'off',
  wikipedia: env.WIKIPEDIA_API || 'https://en.wikipedia.org/w/api.php',
  commons: env.COMMONS_API || 'https://commons.wikimedia.org/w/api.php',
  /** Milliseconds between two questions to Wikimedia. */
  wikiGap: num(env.WIKI_GAP, 140),
  xApi: env.X_API || 'https://api.x.com/2',
  now: () => num(env.NEWSROOM_NOW, Date.now()),
};

/** Dollars per million tokens: read, write. */
const PRICE: Record<string, [number, number]> = {
  'claude-haiku-5-5': [0.1, 0.5],
  'claude-sonnet-5-6': [2, 10],
  'claude-opus-5-6': [4, 20],
};
export const priceOf = (model: string) => PRICE[model] ?? [5, 25];
