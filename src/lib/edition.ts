import AsyncStorage from '@react-native-async-storage/async-storage';
import { DIRECT_EVERY_MIN, EDITION_URL, PREVIEW } from '../config';
import { useStore } from '../store';
import type { Edition, Story } from '../types';
import { remember, lastDays } from './archive';
import type { Doc } from './cluster';
import { editionFrom, storyFrom } from './compose';
import { docsFrom } from './docs';
import { dayRecap, weekRecap } from './recap';
import { decodeBody, parseFeed } from './rss';
import { SOURCES, Source } from './sources';
import { leftOut } from './skip';
import { soundEdition, soundStories } from './guard';
import { getJson } from './json';
import { now, setPreviewClock } from './time';
import { webLink } from './address';
import { pureEdition } from './pure';
import { speakUp, wordsFor } from './tongue';

const ACCEPT = 'application/rss+xml, application/atom+xml, application/xml;q=0.9, text/xml;q=0.9, */*;q=0.5';

const MOST = 6e6;
export async function getText(url: string, ms = 12000): Promise<string> {
  if (!webLink(url)) throw new Error('Not a public address');
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), ms);
  try {
    const res = await fetch(url, { signal: stop.signal, headers: { Accept: ACCEPT } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    // No feed is this big. A phone must not fill its memory with one.
    if (Number(res.headers.get('content-length') ?? 0) > MOST) throw new Error('Too big');
    const body = await res.arrayBuffer();
    if (body.byteLength > MOST) throw new Error('Too big');
    return decodeBody(body, res.headers.get('content-type') ?? '');
  } finally {
    clearTimeout(timer);
  }
}

/** Reads every outlet, a few at a time. Outlets that fail are skipped. */
async function readOutlets(sources: Source[], step: (done: number, total: number) => void) {
  const at = now();
  const news: Doc[] = [], opinion: Doc[] = [], checks: Doc[] = [], failed: string[] = [];
  const queue = [...sources];
  let done = 0;
  const worker = async () => {
    for (let s = queue.shift(); s; s = queue.shift()) {
      try {
        const side = s.opinion || s.magazine;
        (s.checks ? checks : side ? opinion : news).push(...docsFrom(await getText(s.url), s, at, s.checks ? 504 : side ? 168 : 40).map((d) => ({ ...d, magazine: s.magazine })));
      } catch {
        failed.push(s.outlet);
      }
      step(++done, sources.length);
    }
  };
  await Promise.all(Array.from({ length: 12 }, worker));
  const once = <T extends { id: string }>(list: T[]) => [...new Map(list.map((x) => [x.id, x])).values()];
  return { news: once(news), opinion: once(opinion), checks: once(checks), failed };
}

/** A browser keeps files by itself and asks whether they are still new. The start page has asked for the edition already, and that answer is used here. */
const browser = typeof document !== 'undefined';
let asked = false;
async function fromNewsroom(): Promise<Edition | 'same'> {
  const tag = await AsyncStorage.getItem('keyline-etag').catch(() => null);
  const has = !!useStore.getState().full;
  const res = await fetch(EDITION_URL, browser ? (asked ? { cache: 'no-cache' } : {}) : { headers: has && tag ? { 'If-None-Match': tag } : {} });
  asked = true;
  if (res.status === 304) return 'same';
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const next = res.headers.get('etag');
  if (browser && has && next && next === tag) return 'same';
  const e = soundEdition(await res.json());
  if (next) await AsyncStorage.setItem('keyline-etag', next).catch(() => {});
  const had = useStore.getState().full;
  return e.generatedAt === had?.generatedAt && !had.part ? 'same' : e;
}
/** The very first time nobody should look at an empty page until all the news is there. Its first stories come in a small file of their own. */
async function firstStories() {
  const [raw, words] = await Promise.all([getJson(EDITION_URL.replace(/[^/]*$/, 'start.json'), 9000), speakUp()]), e = soundEdition(raw), st = useStore.getState();
  if (!st.full && words && e.stories.length > 5) st.set({ edition: { ...e, part: true }, load: 'ready' });
}

/** What the phone has kept comes first. Otherwise the old news could lay itself over the new. */
const kept = () => new Promise<void>((go) => { if (useStore.persist.hasHydrated()) return go(); const t = setTimeout(go, 4000); useStore.persist.onFinishHydration(() => { clearTimeout(t); go(); }); });
let busy: Promise<void> | null = null;
/** Gets the latest edition. Safe to call often: it does nothing when the current one is still new. */
export function refresh(force = false): Promise<void> {
  busy ??= kept().then(() => run(force)).finally(() => { busy = null; });
  return busy;
}

async function run(force: boolean) {
  const st = useStore.getState();
  const at = now();
  if (PREVIEW) {
    if (st.edition?.mode === 'preview' && st.load === 'ready') return;
    const e = (await (await fetch('./edition.json')).json()) as Edition;
    setPreviewClock(e.generatedAt);
    st.set({ edition: e, load: 'ready', checkedAt: now() });
    return;
  }
  const newsroom = !!EDITION_URL;
  if (!force && st.edition && !newsroom && at - st.checkedAt < DIRECT_EVERY_MIN * 60000) return;
  if (!st.edition) st.set({ load: 'loading' });
  let e: Edition | 'same' | null = null;
  if (newsroom && !st.full) void firstStories().catch(() => {});
  if (newsroom) e = await fromNewsroom().catch(() => null);
  // Without a newsroom, or when it is far behind, the phone reads the outlets itself.
  const old = st.edition ? at - Date.parse(st.edition.generatedAt) : Infinity;
  if (!e && (!newsroom || old > 6 * 3.6e6)) {
    const mute = new Set(st.outletsOff);
    const { news, opinion, checks } = await readOutlets(SOURCES.filter((s) => !mute.has(s.outlet) && !leftOut(s.url, st.edition?.skip)), (done, total) => st.set({ progress: { done, total } }));
    if (news.length > 20) {
      e = { ...editionFrom(news, opinion, at, undefined, checks), skip: st.edition?.skip };
      await remember(e);
      const week = await lastDays();
      e.day = dayRecap(week, at);
      e.week = weekRecap(week, at);
    }
  }
  if (e === 'same') st.set({ load: 'ready', checkedAt: at });
  else if (e) {
    const words = await wordsFor(e);
    // The words of the reader's language did not come with it. The news of an hour ago in that language is better than new headlines in English.
    if (!words && st.full) { await AsyncStorage.removeItem('keyline-etag').catch(() => {}); return st.set({ load: 'ready' }); }
    const before = new Set((st.full ?? st.edition)?.stories.map((s) => s.id));
    const fresh = before.size ? pureEdition(e).stories.filter((s) => !before.has(s.id)).map((s) => s.id) : [];
    st.set({ edition: e, load: 'ready', checkedAt: at, fresh, ...(words || {}) });
    // A browser has little room, and the newsroom sends the week along.
    if (e.mode !== 'direct' && !browser) void remember(e);
  } else st.set({ load: st.edition ? 'offline' : 'empty' });
  void readMine();
}

/** Reads the sites the user added. */
export async function readMine(): Promise<void> {
  const { mySources, set } = useStore.getState();
  if (!mySources.length) return set({ mine: [] });
  const at = now();
  // What the newsroom reads already is there for browsers as well.
  const ready = (await Promise.all(mySources.filter((m) => m.file && EDITION_URL).map(async (m) => {
    try { return soundStories(((await getJson(EDITION_URL.replace(/[^/]*$/, `site/${m.file}.json`))) as { stories?: unknown })?.stories); } catch { return []; }
  }))).flat();
  const lists = await Promise.all(
    mySources.filter((m) => !m.file).map(async (m) => {
      try {
        return docsFrom(await getText(m.url), { outlet: m.name, country: '', topic: 'world' }, at, 24 * 14).slice(0, 12);
      } catch {
        return [];
      }
    }),
  );
  const mine = lists
    .flat()
    .sort((a, b) => b.published - a.published)
    .map((d) => storyFrom({ docs: [d], weights: new Map(), outlets: 1, countries: 1, newest: d.published, score: 0 }))
    .filter((s): s is Story => !!s);
  set({ mine: [...ready, ...mine].sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt)) });
}

/** Finds the news feed of a website from any address on it. */
export async function findFeed(input: string): Promise<{ url: string; name: string }> {
  const url = `https://${input.trim().replace(/^https?:\/\//i, '')}`;
  const root = new URL(url);
  const tryFeed = async (u: string) => {
    const f = parseFeed(await getText(u, 9000));
    if (!f.items.length) throw new Error('Empty feed');
    return { url: u, name: f.title.slice(0, 60) || root.hostname.replace(/^www\./, '') };
  };
  const page = (await getText(url, 9000)).slice(0, 600000);
  try {
    const f = parseFeed(page);
    if (f.items.length) return { url, name: f.title.slice(0, 60) || root.hostname };
  } catch { /* It is a web page, so look for its feed. */ }
  const tags = page.match(/<link[^<>]+type=["']application\/(?:rss|atom)\+xml["'][^>]*>/gi) ?? [];
  const found = tags.map((t) => /href=["']([^"']+)["']/i.exec(t)?.[1]).filter(Boolean).map((h) => new URL(h!.replace(/&amp;/g, '&'), url).href);
  for (const u of [...found.slice(0, 3), ...['/feed/', '/rss', '/rss.xml', '/feed.xml', '/index.xml', '/atom.xml'].map((p) => root.origin + p)]) {
    try {
      return await tryFeed(u);
    } catch { /* next */ }
  }
  throw new Error('No news feed found');
}
