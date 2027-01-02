import { create } from 'zustand';
import { persist, type PersistStorage } from 'zustand/middleware';
import type { Picture, Edition, EarthKind, Headline, Opinion, Place, Region, Story, Topic, Weather } from './types';
import { allOf, storyOf } from './lib/all';
import { disk } from './lib/disk';
import { COUNTRIES, countryName, partOf, REGIONS, regionName, regionOf } from './lib/geo';
import type { Played, Streak } from './lib/game';
import { inMinutes, newIn } from './lib/grown';
import { homeFor, HOMES, tongue, tr } from './lib/lang';
import { isHeld, pureEdition, pureList } from './lib/pure';
import { Breaks, rested, resting, restTest } from './lib/rest';
import { now } from './lib/time';
import { isSoft, TOPICS, topicName } from './lib/topics';
import type { VoiceChoice } from './lib/voices';
import type { LookName } from './theme';

export interface Reminder { on: boolean; at: string }
export interface Settings {
  theme: 'system' | 'light' | 'dark';
  /** The colours, see LOOKS in theme.ts. Undefined is the classic one. */
  look?: LookName;
  textSize: number;
  pictures: boolean;
  /** A sound on the welcome page. */
  hello: boolean;
  /** Who reads aloud, and how fast. */
  voice: VoiceChoice;
  speech: number;
  morning: Reminder;
  evening: Reminder;
  weekly: Reminder;
  big: boolean;
  /** Tell me when bad weather is coming to one of my places. */
  storms: boolean;
  /** Undefined until the reader chooses: then the phone's region decides. */
  fahrenheit?: boolean;
  /** Undefined until the reader chooses: then the language of the phone counts. */
  lang?: string;
}
/** A story that the reader follows: what it said last, and what was new then. */
export interface Track { id: string; headline: string; summary: string; countries: string[]; topic: Topic; at: number; seen: number; text: string; lang: string; news?: string; newsAt?: number }
/** How long the news may take. */
export type Minutes = 2 | 5 | 10;
export interface MySource { url: string; name: string; /** The newsroom reads this site, and its stories lie next to the edition under this name. */ file?: string }
/** What a reader can choose to read. Any number of these can be on at once. */
export type Choice = 'following' | 'mine' | 'near' | 'good' | 'few' | Topic | `at:${Region}` | `in:${string}`;
/**
 * What the deck shows. `picks` is the reader's own choice, and empty means top stories.
 * `visit` is a deck that another page opened, such as Africa from the world map. Empty means every story. The reader's choice stays as it is.
 */
export interface Look { picks: Choice[]; visit?: Choice[]; unread?: boolean }
/** Editorials and magazines have a choice of their own: topics, parts of the world and publications. */
export type ViewPart = 'editorials' | 'magazines';
export type ViewPick = Topic | `at:${Region}` | `by:${string}`;
export type Tab = 'today' | 'views' | 'world' | 'recap' | 'you';
export type Load = 'idle' | 'loading' | 'ready' | 'offline' | 'empty';

interface State {
  /** What the reader sees. In another language than English it holds only what is there in that language. */
  edition?: Edition;
  /** The same edition as it came. Whoever sets `edition` sets this one, and the first one follows by itself. */
  full?: Edition;
  mine: Story[];
  /** More stories from a country that the reader opened, with the edition they belong to. They are not kept on the phone. */
  more: Record<string, { at: string; stories: Story[] }>;
  load: Load;
  /** The language that is on the screen, and its edition. It changes when the translations arrive. */
  tongue: string;
  progress: { done: number; total: number };
  checkedAt: number;
  /** Ids that arrived with the latest update. */
  fresh: string[];
  read: Record<string, number>;
  /** What a story said when it was read, so that the app can show what is new in it. */
  was: Record<string, { t: string; l: string; at: number; /** When the story had its last report then. */ u: number }>;
  /** Stories that the reader follows. */
  tracks: Track[];
  /** The topics that come first. */
  fond: Topic[];
  /** So many minutes of top stories at a time. Undefined means all of them. */
  minutes?: Minutes;
  /** The first questions were answered or skipped. */
  begun: boolean;
  /** Countries you have read about, and when that was. It stays on this phone. */
  been: Record<string, number>;
  saved: (Story | Opinion)[];
  follows: string[];
  outletsOff: string[];
  /** What the reader takes a break from, and until when. See src/lib/rest.ts. */
  breaks: Breaks;
  mySources: MySource[];
  /** Companies that the reader follows, as the exchanges write them: "LRCX". */
  stocks: string[];
  /** The league whose table stands first. */
  league?: string;
  /** Where the reader wants to know the weather, and what we last heard. */
  places: Place[];
  weather: Record<string, Weather>;
  /** Where the reader is: the id of one of `places`. */
  home?: string;
  /** The phone finds the place itself, so it changes on a trip. */
  homeMoves: boolean;
  /** Headlines from news sites near the reader. */
  near?: { place: string; at: number; list: Headline[] };
  /** Weather alerts that were sent, so none comes twice. */
  warned: Record<string, number>;
  settings: Settings;
  /** True once the reader has swiped to a second story. */
  swiped: boolean;
  /** Whether this phone lets us send reminders. Undefined until we have looked. */
  mayRemind?: boolean;
  /** True once we have offered the evening recap. */
  offered: boolean;
  tab: Tab;
  /** The page that was open before "You". */
  from?: Tab;
  /** What the reader chose to read, kept on this phone. Empty means top stories. */
  picks: Choice[];
  visit?: Choice[];
  /** The sections at the top of Today, in the order of the reader. Undefined means the ones that suit most. */
  sections?: ('local' | Choice)[];
  /** When the reader last looked at the big news of the last days, and which of it the phone has told about. */
  bellAt?: number;
  told: string[];
  /** Leave out what was read. */
  unread: boolean;
  /** The choice on the page with editorials and magazines. Empty means the newest from everywhere. */
  viewPicks: Record<ViewPart, ViewPick[]>;
  /** Continents chosen on the World page. Empty means all of them. */
  continents: Region[];
  /** The two parts of the World page, and the kinds of events that "Earth now" shows. */
  world: 'near' | 'news' | 'earth';
  kinds: EarthKind[];
  /** An editorial or a magazine piece to open as soon as its page is there. */
  view?: string;
  /** A story to open in the deck as soon as it is there. */
  jump?: string;
  explain?: { id: string; part?: 'coverage' };
  /** The welcome page lies over everything. */
  greets?: boolean;
  /** A photo that fills the screen. */
  photo?: Picture;
  /** When the app was open the last time, and on which days, as "2027-01-02". It stays on this phone. */
  seenAt?: number;
  days: string[];
  /** `word` is a hard word, and the text says what it means. */
  toast?: { text: string; key: number; word?: string };
  alert?: { title: string; body: string; period?: 'day' | 'week'; story?: string; key: number };
  recap: 'day' | 'week' | 'next';
  /** The reader would rather read the recap than watch it. */
  recapText?: boolean;
  /** The recap that plays as a film of pictures right now. */
  reel?: 'day' | 'week';
  /** The map game is open, what the player tried today, and how many days in a row. */
  playing?: boolean;
  played?: Played;
  streak?: Streak;
  /** The picture the film opens with, when it was playing in the page before. */
  reelAt?: string;
  set: (p: Partial<State>) => void;
  setSettings: (p: Partial<Settings>) => void;
  markRead: (id: string) => void;
  markUnread: (id: string) => void;
  toggleSaved: (x: Story | Opinion) => void;
  toggleOutlet: (o: string) => void;
  /** Takes breaks that are over off the list, so what rested comes back. */
  wake: () => void;
  follow: (w: string) => void;
  unfollow: (w: string) => void;
  togglePlace: (p: Place) => void;
  /** Without a place, the app forgets where the reader is. */
  setHome: (p?: Place, moves?: boolean) => void;
  say: (text: string) => void;
}

export const isStory = (x: Story | Opinion): x is Story => 'sources' in x;

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      mine: [],
      more: {},
      load: 'idle',
      tongue: 'en',
      progress: { done: 0, total: 0 },
      checkedAt: 0,
      fresh: [],
      read: {},
      was: {},
      tracks: [],
      fond: [],
      begun: false,
      been: {},
      days: [],
      saved: [],
      follows: [],
      outletsOff: [],
      breaks: {},
      mySources: [],
      stocks: [],
      places: [],
      homeMoves: false,
      weather: {},
      warned: {},
      told: [],
      settings: {
        theme: 'system', textSize: 1, pictures: true, hello: true, voice: 'all', speech: 1,
        morning: { on: false, at: '07:30' }, evening: { on: true, at: '20:30' }, weekly: { on: true, at: '18:00' }, big: false, storms: true,
      },
      swiped: false,
      offered: false,
      tab: 'today',
      picks: [],
      unread: false,
      viewPicks: { editorials: [], magazines: [] },
      continents: [],
      world: 'news',
      kinds: [],
      recap: 'day',
      // Hands nothing back: saving returns a promise, and an effect must never return one.
      set: (p) => {
        if (!('edition' in p) && !p.breaks) return set(p);
        const s = get(), full = 'edition' in p ? p.edition : s.full ?? s.edition;
        set({ ...p, full, edition: shown(full, p.breaks ?? s.breaks) });
      },
      wake: () => { const { breaks, set: put } = get(), t = now(), left = Object.entries(breaks).filter(([, until]) => !until || until > t); if (left.length < Object.keys(breaks).length) put({ breaks: Object.fromEntries(left) }); },
      setSettings: (p) => { set({ settings: { ...get().settings, ...p } }); },
      markRead: (id) => {
        const s = get();
        const story = storyOf(s.edition, id) ?? s.mine.find((x) => x.id === id);
        if (s.read[id] && !(story && grewOf(story))) return;
        set({ ...(story ? { was: { ...s.was, [id]: { t: `${tr(story.headline)}\n${tr(story.summary)}`, l: tongue(), at: now(), u: Date.parse(story.updatedAt ?? story.publishedAt) } } } : {}), read: { ...s.read, [id]: now() }, ...(story?.countries.length ? { been: { ...s.been, ...Object.fromEntries(story.countries.slice(0, 4).map((c) => [c, now()])) } } : {}) });
      },
      markUnread: (id) => { const read = { ...get().read }; delete read[id]; set({ read }); },
      toggleSaved: (x) => {
        const has = get().saved.some((s) => s.id === x.id);
        set({ saved: has ? get().saved.filter((s) => s.id !== x.id) : [x, ...get().saved].slice(0, 300) });
        get().say(has ? 'Removed from saved' : 'Saved. Find it behind the person at the top.');
      },
      toggleOutlet: (o) => set({ outletsOff: get().outletsOff.includes(o) ? get().outletsOff.filter((x) => x !== o) : [...get().outletsOff, o] }),
      follow: (w) => { const t = w.trim(); if (t && !get().follows.some((x) => x.toLowerCase() === t.toLowerCase())) set({ follows: [t, ...get().follows] }); },
      unfollow: (w) => {
        const follows = get().follows.filter((x) => x !== w);
        set({ follows, ...(follows.length ? {} : { picks: get().picks.filter((p) => p !== 'following') }) });
      },
      togglePlace: (p) => {
        const { places, weather, say, home, setHome } = get();
        if (p.id === home) return setHome();
        if (places.some((x) => x.id === p.id)) {
          const { [p.id]: _, ...rest } = weather;
          return set({ places: places.filter((x) => x.id !== p.id), weather: rest });
        }
        if (places.length >= 12) return say('Twelve places is the most. Take one away first.');
        set({ places: [...places, p] });
      },
      setHome: (p, homeMoves = false) => {
        const { places, home, near } = get(), rest = places.filter((x) => x.id !== home && x.id !== p?.id);
        if (p) set({ home: p.id, homeMoves, places: [p, ...rest].slice(0, 12), ...(near?.place === p.id ? {} : { near: undefined }) });
        else set({ home: undefined, homeMoves: false, near: undefined, places: rest, picks: get().picks.filter((x) => x !== 'near') });
      },
      say: (text) => { set({ toast: { text, key: Date.now() } }); },
    }),
    {
      name: 'keyline',
      version: 1,
      storage: disk as PersistStorage<Partial<State>>,
      partialize: (s) => ({
        edition: s.full?.part ? undefined : s.full ?? s.edition, checkedAt: s.checkedAt, read: trim(s.read), was: Object.fromEntries(Object.entries(s.was).sort((a, b) => b[1].at - a[1].at).slice(0, 150)), tracks: s.tracks, fond: s.fond, minutes: s.minutes, begun: s.begun, been: trim(s.been), saved: s.saved, follows: s.follows,
        picks: s.picks, sections: s.sections, bellAt: s.bellAt, told: s.told, viewPicks: s.viewPicks, outletsOff: s.outletsOff, breaks: s.breaks, mySources: s.mySources, stocks: s.stocks, league: s.league, places: s.places, home: s.home, homeMoves: s.homeMoves, near: s.near, more: homeNews(s.more), weather: s.weather, warned: s.warned, settings: s.settings, swiped: s.swiped, offered: s.offered, recapText: s.recapText, played: s.played, streak: s.streak, seenAt: s.seenAt, days: s.days.slice(-400),
      }),
      merge: (kept, base) => {
        const k = (kept ?? {}) as Partial<State>;
        return { ...base, ...k, full: k.edition, edition: shown(k.edition, k.breaks ?? {}), breaks: k.breaks ?? {}, was: k.was ?? {}, tracks: k.tracks ?? [], fond: k.fond ?? [], begun: k.begun ?? !!(k.seenAt || Object.keys(k.read ?? {}).length), been: k.been ?? {}, days: k.days ?? [], more: homeNews(k.more), told: k.told ?? [], stocks: k.stocks ?? [], picks: (k.picks ?? []).filter(known), sections: k.sections?.filter((t) => t === 'local' || known(t)), viewPicks: { ...base.viewPicks, ...(k.viewPicks ?? {}) }, settings: { ...base.settings, ...(k.settings ?? {}) } };
      },
    },
  ),
);

/** What the reader sees: what is there in the own language, without what the reader takes a break from. */
const shown = (e: Edition | undefined, breaks: Breaks) => e && rested(pureEdition(e), resting(breaks, now()), tr);
/** What rests now, as one text, so that a page knows when to draw itself again. */
export const restsNow = (s: { breaks?: Breaks }): string => resting(s.breaks, now()).sort().join();
/** The edition on the screen: another one, or the same one with something taken out of it. */
export const editionKey = (s: { edition?: Edition; breaks?: Breaks }): string => `${s.edition?.generatedAt} ${restsNow(s)}`;
/** How many stories of this edition rest. */
export const hiddenIn = (s: { full?: Edition; breaks?: Breaks }): number => { const keys = resting(s.breaks, now()), test = restTest(keys, tr); return keys.length && s.full ? allOf(pureEdition(s.full)).filter((x) => test(x)).length : 0; };

/** The news from home in the language of the reader is kept, so that it is there without internet too. The news of single countries is not. */
function homeNews(more: unknown): State['more'] {
  return Object.fromEntries(Object.entries((more && typeof more === 'object' ? more : {}) as State['more']).filter(([k, x]) => /^~[a-z]{2}$/.test(k) && Array.isArray(x?.stories) && x.stories.every((y) => typeof y?.id === 'string' && typeof y.headline === 'string')).slice(-2));
}
/** Forgets read marks after a month, so the list never grows for ever. */
function trim(read: Record<string, number>) {
  const old = now() - 31 * 864e5;
  return Object.fromEntries(Object.entries(read).filter(([, t]) => t > old));
}

const grew = new WeakMap<Story, { was: string; text?: string }>();
/** The sentence that is new in a story since the reader read it, in the language on the screen. */
export function grewOf(x: Story): string | undefined {
  const { was, read } = useStore.getState(), w = was[x.id];
  if (!w || !read[x.id] || w.l !== tongue() || Date.parse(x.updatedAt ?? x.publishedAt) <= w.u) return undefined;
  const text = tr(x.summary), key = `${w.at} ${w.l} ${text.length}`, had = grew.get(x);
  if (had?.was === key) return had.text;
  const fresh = newIn(text, w.t);
  grew.set(x, { was: key, text: fresh });
  return fresh;
}
export type Mark = 'unread' | 'read' | 'updated';
export function markOf(x: Story | Opinion, read: Record<string, number>): Mark {
  return !read[x.id] ? 'unread' : isStory(x) && grewOf(x) ? 'updated' : 'read';
}

export const matches = (x: Story | Opinion, words: string[]) => {
  if (!words.length) return false;
  const own = tr(x.headline), text = `${x.headline} ${x.summary} ${isStory(x) ? x.place : x.outlet} ${x.topic}${own === x.headline ? '' : ` ${own} ${tr(x.summary)}`}`.toLowerCase();
  return words.some((w) => text.includes(w.toLowerCase()));
};

/** Films, music and games are only for readers who chose them. All other topics are for everybody. */
export const likes = (topic: Topic | undefined, picks: Choice[]) => !isSoft(topic) || picks.includes(topic!);

/** How many stories the front page holds. The rest is one tap away under World and the topics. */
export const FRONT = 40;

const CHOICES = new Set<string>(['following', 'mine', 'near', 'good', 'few', ...TOPICS.map((t) => t.key), ...REGIONS.map((x) => `at:${x.key}`)]);
const known = (p: string): p is Choice => CHOICES.has(p) || (p.startsWith('in:') && !!COUNTRIES[p.slice(3)]);
/** On if it was off, off if it was on. */
export const flip = <T>(list: T[], x: T): T[] => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x]);

export const choiceName = (p: Choice) =>
  p === 'following' ? 'Following' : p === 'mine' ? 'My sites' : p === 'near' ? 'Near you' : p === 'good' ? 'Good news' : p === 'few' ? 'Under the radar'
    : p.startsWith('at:') ? regionName(p.slice(3) as Region) : p.startsWith('in:') ? countryName(p.slice(3)) : topicName(p as Topic);
/** Every name in full: "Tech, Asia and Science". */
export function choiceList(picks: Choice[]): string {
  const names = picks.map(choiceName);
  return names.length < 2 ? names[0] ?? 'Top stories' : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}
/** The name above the deck, short enough for a small phone. */
export function lookName({ picks, visit, unread }: Look): string {
  const names = (visit ?? picks).map(choiceName).sort((a, b) => a.length - b.length);
  if (!names.length) return unread ? 'To read' : visit ? 'All stories' : 'Top stories';
  if (names.length === 1) return names[0];
  return names.length === 2 && names.join(' and ').length <= 18 ? names.join(' and ') : `${names[0]} and ${names.length - 1} more`;
}

/** Everything a piece can be found under. */
export function tagsOf(o: Opinion): ViewPick[] {
  const r = regionOf(o.country);
  return [o.topic, `by:${o.outlet}`, ...(r ? [`at:${r}` as const] : [])];
}
/** All editorials or all magazine pieces of an edition, without the outlets the reader switched off. */
export const piecesOf = (part: ViewPart, e: Edition | undefined, off: string[]): Opinion[] =>
  (e?.opinions ?? []).filter((o) => (o.kind === 'Magazine') === (part === 'magazines') && !off.includes(o.outlet));
/** How many pieces the page opens with. They come in turns from every country, so the first ones are a fair mix. */
export const VIEWS_FRONT = 30;
/** What the page shows for a choice. A piece is in when it fits one of the picks. */
export function viewsFor(part: ViewPart, picks: ViewPick[], e: Edition | undefined, off: string[]): Opinion[] {
  const all = piecesOf(part, e, off);
  return picks.length ? all.filter((o) => tagsOf(o).some((t) => picks.includes(t))) : all.slice(0, VIEWS_FRONT);
}
export const viewPickName = (p: ViewPick) => (p.startsWith('by:') ? p.slice(3) : p.startsWith('at:') ? regionName(p.slice(3) as Region) : topicName(p as Topic));
/** The name of a choice, short enough for a small phone. */
export function viewName(part: ViewPart, picks: ViewPick[]): string {
  const names = picks.map(viewPickName).sort((a, b) => a.length - b.length);
  if (!names.length) return part === 'magazines' ? 'All magazines' : 'All editorials';
  return names.length === 1 ? names[0] : names.length === 2 && names.join(' and ').length <= 20 ? names.join(' and ') : `${names[0]} and ${names.length - 1} more`;
}

/** The place of the reader, if we know it. */
export const homeOf = (s: { home?: string; places?: Place[] }): Place | undefined => (s.home ? s.places?.find((p) => p.id === s.home) : undefined);

/** The country in the settings of the phone: "en-US" is the United States. */
export function phoneLand(): string | undefined {
  try {
    const nav = (globalThis as { navigator?: { language?: string } }).navigator, name = nav?.language ?? new Intl.DateTimeFormat().resolvedOptions().locale, iso = /[-_]([A-Z]{2})\b/.exec(name)?.[1];
    return iso && COUNTRIES[iso] ? iso : undefined;
  } catch { return undefined; }
}
/** More stories from a country, only what is there in the language of the reader. Under "~hi" stand those that papers wrote in that language. */
export const moreOf = (s: Partial<Pick<State, 'more'>>, iso: string): Story[] => { const l = s.more?.[iso]?.stories ?? NONE; return iso.startsWith('~') ? l : pureList(l); };
const NONE: Story[] = [];
const OWN = 14;
/** The important news from where the language of the reader is spoken: first in the words of the papers there, then what English reports say, translated. */
export function ownFirst(e: Edition | undefined, s: Partial<Pick<State, 'more' | 'outletsOff'>>): Story[] {
  const code = tongue(), home = homeFor(code, phoneLand());
  if (!home) return [];
  const off = (x: Story) => x.sources.length === 1 && !!s.outletsOff?.includes(x.sources[0].outlet), lands = [home, ...HOMES[code].filter((x) => x !== home)].slice(0, 5);
  // For a language of many countries the one of the reader counts a little more.
  const papers = moreOf(s, `~${code}`).map((x, i) => ({ x, at: i - (lands.length > 1 && x.countries[0] === home ? 3.5 : 0) })).sort((a, b) => a.at - b.at).map(({ x }) => x);
  const told = papers.length >= OWN ? [] : lands.flatMap((iso) => [...allOf(e).filter((x) => x.countries[0] === iso && !isSoft(x.topic)), ...moreOf(s, iso)].slice(0, iso === home ? 8 : 3));
  const seen = new Set<string>();
  return [...papers, ...told].filter((x) => !off(x) && !seen.has(x.id) && !!seen.add(x.id)).slice(0, OWN);
}

/** News that only papers from one or two countries tell: one story from each country, the ones with a photo and with more papers first. */
export function fewTell(e: Edition | undefined, front = new Set<string>()): Story[] {
  const lands = new Set<string>();
  return allOf(e).filter((x) => x.nations <= 2 && !isSoft(x.topic) && !front.has(x.id) && !!x.countries[0] && x.summary.length > 80)
    .map((x) => ({ x, n: (x.picture ? 3 : 0) + Math.min(3, x.outlets - 1) + (x.ours ? 1 : 0) - (/^(?:US|GB)$/.test(x.countries[0]) ? 2 : 0) })).sort((a, b) => b.n - a.n).map(({ x }) => x)
    .filter((x) => !lands.has(x.countries[0]) && !!lands.add(x.countries[0])).slice(0, 30);
}

/** The deck for a choice. A story is in when it fits one of the picks. What you follow and have not read comes first. */
export function deckFor({ picks, visit, unread }: Look, e: Edition | undefined, s: Pick<State, 'read' | 'follows' | 'outletsOff' | 'mine'> & Partial<Pick<State, 'home' | 'places' | 'more' | 'breaks' | 'tracks' | 'fond' | 'minutes'>>): Story[] {
  const followed = new Set(s.tracks?.map((t) => t.id)), fond = (x: Story) => !!s.fond?.includes(x.topic);
  const seen = (x: Story) => (markOf(x, s.read) === 'read' ? 1 : 0);
  const want = visit ?? picks;
  const places = want.filter((p) => p.startsWith('at:')).map((p) => p.slice(3) as Region);
  // Films, music and games have their own choice, so a place brings its news only.
  const there = (x: Story) => !isSoft(x.topic) && places.includes(partOf(x)!);
  const land = homeOf(s)?.country;
  const other = (x: Story) => want.some((p) => (p.startsWith('in:') ? !isSoft(x.topic) && x.countries.includes(p.slice(3)) : p === 'following' ? matches(x, s.follows) || followed.has(x.id) : p === 'near' ? !!land && !isSoft(x.topic) && x.countries.includes(land) : p === x.topic));
  const front = !want.length && !visit;
  // The front page takes the big stories. The top story of every other country is there for those who choose or follow something.
  const all = allOf(e).filter((x) => !(x.sources.length === 1 && s.outletsOff.includes(x.sources[0].outlet)));
  // Top stories are the news. Films, music and games are for those who choose them.
  const news = front ? all.filter((x) => !isSoft(x.topic) || fond(x) || matches(x, s.follows)) : all;
  // A country brings what happens there. Where that is little, also what other news says about it.
  const iso = want.length === 1 && want[0].startsWith('in:') ? want[0].slice(3) : undefined, own = iso ? all.filter((x) => !isSoft(x.topic) && x.countries[0] === iso) : [];
  const spoken = iso && HOMES[tongue()]?.includes(iso) ? moreOf(s, `~${tongue()}`).filter((x) => x.countries[0] === iso) : [];
  const home = iso ? [...spoken, ...own, ...moreOf(s, iso).filter((x) => !own.some((y) => y.id === x.id) && !(x.sources.length === 1 && s.outletsOff.includes(x.sources[0].outlet)))] : [];
  // In another language the news from there and the big stories of the world take turns.
  const near = front ? ownFirst(e, s) : [], big = news.slice(0, FRONT).filter((x) => !near.some((y) => y.id === x.id));
  const turns = near.flatMap((x, i) => (big[i] ? [x, big[i]] : [x]));
  const list = home.length >= 8 ? home : near.length ? [...turns, ...big.slice(near.length), ...news.slice(FRONT).filter((x) => matches(x, s.follows) && !near.some((y) => y.id === x.id))] : want.length ? all.filter((x) => other(x) || there(x)) : front ? [...news.slice(0, FRONT), ...news.slice(FRONT).filter((x) => matches(x, s.follows) || followed.has(x.id))] : all;
  const place = new Map<string, number>();
  list.forEach((x, i) => {
    place.set(x.id, i - (!front ? 0 : matches(x, s.follows) || followed.has(x.id) ? 6 : i > 2 && fond(x) ? 5 : 0));
  });
  // Your own sites are mixed in between.
  const mine = want.includes('mine') ? s.mine.filter((x) => !place.has(x.id)) : [];
  mine.forEach((x, i) => place.set(x.id, list.length ? i * 2 + 0.5 : i));
  // Good news has a list of its own. Beside something else the two take turns.
  const good = want.includes('good') ? (e?.good ?? []).filter((x) => !place.has(x.id)) : [];
  good.forEach((x, i) => place.set(x.id, list.length || mine.length ? i * 2 + 0.7 : i));
  // What hardly anybody outside tells.
  const few = want.includes('few') ? fewTell(e, new Set(news.slice(0, FRONT).map((x) => x.id))).filter((x) => !place.has(x.id) && !(x.sources.length === 1 && s.outletsOff.includes(x.sources[0].outlet))) : [];
  few.forEach((x, i) => place.set(x.id, list.length || mine.length || good.length ? i * 2 + 0.8 : i));
  // The edition is without them already. News of a single country and of the reader's own sites comes from elsewhere.
  const rests = restTest(resting(s.breaks, now()), tr);
  const deck = [...list, ...mine, ...good, ...few].filter((x) => (!unread || !seen(x)) && (!rests(x) || isHeld(x.id))).sort((a, b) => seen(a) - seen(b) || place.get(a.id)! - place.get(b.id)!);
  return front && s.minutes ? deck.slice(0, inMinutes(deck, s.minutes)) : deck;
}
