import { isParty, tokens } from '../../src/lib/cluster';
import { COUNTRIES } from '../../src/lib/geo';
import { sentences, wordCount } from '../../src/lib/text';
import type { Said, Story } from '../../src/types';
import { alike, meanings } from './meaning';
import { settings } from './settings';
import type { State } from './state';
import { wikimedia } from './wikimedia';

export interface Page { title: string; /** Under which other names it was asked for. */ also?: string[]; index?: number; extract?: string; fullurl?: string; pageprops?: { disambiguation?: string } }

/** Calendars, seasons and lists explain nothing, and a film with the same name is about something else. */
const DULL = /^(\d{4}$|\d{4} in\b|\d{4}[–-]\d{2,4} |lists? of\b|timeline of\b|index of\b|outline of\b|deaths in\b|(january|february|march|april|may|june|july|august|september|october|november|december)\b|(criticism|reforms?|members|leaders|effects|impact|causes|aftermath) of\b|(economy|politics|history|geography|demographics|culture|education|religion|sport|women|human rights|health ?care|government|president|prime minister|parliament|flag|law) (of|in) |new year|christmas|easter$)|\b(controversies|in popular culture|filmography|discography|awards and nominations|named in|season)\b|\bF\.?C\.?$|\bC\.?F\.?$|\((film|\d{4} film|album|song|tv series|novel|video game|band|given name|surname|name|magazine|newspaper)\)/i;
/** Everybody knows these, or they say nothing about the news. */
const KNOWN = new Set('olympic games,summer olympic games,winter olympic games,olympics,grammy awards,academy awards,harry potter,super bowl,premier league,fifa world cup,happy new year,donald trump,joe biden,barack obama,vladimir putin,xi jinping,elon musk,benjamin netanyahu,narendra modi,volodymyr zelenskyy,volodymyr zelensky,king charles iii,white house,washington,washington d.c.,new york,new york city,london,paris,tokyo,beijing,moscow,berlin,rome,madrid,delhi,new delhi,mumbai,cairo,istanbul,dubai,sydney,toronto,los angeles,chicago,united nations,european union,african union,nato,middle east,africa,europe,asia,west asia,south asia,southeast asia,north america,south america,latin america,west africa,east africa,gulf,the gulf,earth,world,west,the west,reuters,associated press,agence france presse,bbc,bbc news,cnn,al jazeera,fox news,the new york times,the guardian,x,twitter,facebook,instagram,whatsapp,telegram,youtube,tiktok,google,apple,microsoft,amazon,supreme court,high court,court of appeal,parliament,congress,senate,national assembly,house of representatives,president,prime minister,foreign minister,ministry of foreign affairs,democrats,republicans,democratic party,republican party,premier league,champions league,world cup,god,islam,christianity,christian,muslim,muslims,christians,english,state,government,police,army,air force,navy,internet,covid 19,artificial intelligence,ai,ceo,gdp,the hague'.split(','));
/** What everybody knows, or what a dictionary says. It explains no news. */
const PLAIN = /\bis (an?|the) ([\w-]+ ){0,6}(country|sovereign state|U\.S\. state|state in the|chemical element|continent|ocean|month|year|day of the week|language|ethnic group|airline|football club|football stadium|stadium|basketball team|hockey team|supermarket|newspaper|news agency|television (channel|network|station))\b|\bare an? (\w+ )?(ethnic group|people)\b|\bare (?:an? )?ethnic\b|\bare (?:the )?(?:native |indigenous |local )?(?:inhabitants|people|citizens|citizen population|peoples|nationals)(?: and (?:inhabitants|people|citizens|nationals|residents))? (?:of|from|in)\b|\bis the (capital|largest|most populous|second[- ]largest|third[- ]largest) (and |city|municipality)/i;
/** Words that tell what kind of event it was. "Attack" in the story and "strikes" in the article are the same kind. */
const KINDS = ['attack war conflict crisis strike siege blockade invasion offensive campaign violence battle insurgency uprising unrest clash raid bombing massacre', 'election referendum vote runoff', 'outbreak epidemic pandemic virus infection', 'protest demonstration unrest riot', 'trial case lawsuit', 'earthquake quake tremor', 'crash accident disaster', 'flood storm cyclone hurricane typhoon rain', 'fire wildfire blaze', 'accord treaty agreement deal pact plan negotiation talk truce ceasefire', 'summit meeting conference'].map((l) => new Set(l.split(' ').flatMap((w) => tokens(w))));
/** The word to look for, one for each kind above. */
const WORD = ['attack', 'election', 'outbreak', 'protests', 'trial', 'earthquake', 'crash', 'floods', 'wildfire', 'agreement', 'summit'];
const EVENT = /\b(19|20)\d\d\b|\b(wars?|conflict|crisis|epidemic|outbreak|pandemic|elections?|referendum|trial|attacks?|strikes?|siege|blockade|invasion|offensives?|campaign|protests?|unrest|insurgency|dispute|accord|treaty|agreement|negotiations|summit|earthquake|crash|floods?|massacre|murders?)\b/i;
/** Words that make no difference between two events. */
const NEUTRAL = new Set(['political', 'armed', 'military', 'naval', 'civil', 'ongoing', 'present', 'national', 'united', 'republic'].flatMap((w) => tokens(w)));

const flat = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').replace(/[’ʻ‘`]/g, "'").replace(/[–—-]/g, ' ').replace(/\s+/g, ' ').toLowerCase().trim();
const named = (name: string, text: string) => new RegExp(`(^|[^\\p{L}\\p{N}])${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'u').test(text);
const nameOf = (title: string) => title.replace(/\s*\([^)]*\)/g, '').trim();
/** "Cuba" and "Cuban", "Lebanon" and "Lebanese". */
const kin = (a: string, b: string) => { if (a === b) return true; let n = 0; while (n < a.length && a[n] === b[n]) n++; return n >= 4 && n >= Math.max(a.length, b.length) * 0.6; };
/** A name, and not a word like "interest rate": every word has a capital, except the little ones. */
const isName = (t: string) => t.split(' ').every((w) => /^[\p{Lu}\p{N}'‘(]/u.test(w) || /^(of|the|and|for|in|on|de|del|la|le|al|bin|van|von|da|dos|di|du|el|et|y)$/.test(w) || /^(al|el|as|ad|ar|an|at)-\p{Lu}/u.test(w));
const COUNTRY = new Set(Object.values(COUNTRIES).map((c) => flat(c.name)));

/** The first lines without names in other scripts and without how to say them. */
export function firstLines(extract: string): string {
  let s = extract.replace(/\s+/g, ' ').trim();
  for (let before = ''; before !== s; ) { before = s; s = s.replace(/\s*\(([^()]*)\)/g, (all, x: string) => (/[^\u0000-\u024f\u2010-\u2026]|[A-Z]{2,}-[a-z]|[a-z]-[A-Z]{2,}|pronounc|listen|\bborn\b|:|;|lit\.|^\s*[,;]?\s*$/i.test(x) ? '' : all.replace('(', '\u0001').replace(')', '\u0002'))); }
  s = s.replace(/\u0001/g, '(').replace(/\u0002/g, ')').replace(/\s+([,.;])/g, '$1');
  const [one = '', two = ''] = sentences(s);
  const both = `${one} ${two}`.trim();
  return wordCount(one) < 32 && two && wordCount(both) <= 56 ? both : one;
}

/** What to look for: the words that most outlets use in their headlines, names first. */
export function searchFor(s: Story, most: number): string {
  const n = new Map<string, { word: string; count: number; name: number; first: number }>();
  const titles = [s.headline, ...s.sources.map((x) => x.title).filter((t) => t !== s.headline)];
  let i = 0;
  for (const title of titles) {
    const here = new Set<string>(), words = title.replace(/[’']s\b/g, '').match(/[\p{L}\p{N}-]+/gu) ?? [];
    // Where Every Word Has A Capital, a capital does not show a name.
    const long = words.filter((w) => w.length > 3), loud = long.filter((w) => /^\p{Lu}/u.test(w)).length > long.length * 0.7;
    words.forEach((word, at) => {
      const [t] = tokens(word);
      if (!t || here.has(t) || /^\d+$/.test(t)) return;
      here.add(t);
      const had = n.get(t) ?? { word, count: 0, name: 0, first: i++ };
      had.count++;
      if (!loud && at && /^\p{Lu}/u.test(word)) had.name++;
      n.set(t, had);
    });
  }
  const worth = (x: { count: number; name: number }) => x.count + (x.name ? 0.35 * titles.length + 0.4 : 0);
  return [...n.values()].sort((a, b) => worth(b) - worth(a) || a.first - b.first).slice(0, most).map((x) => x.word).join(' ');
}

/** Names in the text that may have an article of their own: people, places, laws and groups. The longest first. */
export function namesIn(s: Story, most = 8): string[] {
  const out = new Map<string, number>(), media = new Set(s.sources.map((x) => flat(x.outlet)));
  const add = (text: string, title: boolean) => {
    const long = (text.match(/[\p{L}'-]{4,}/gu) ?? []), loud = title && long.filter((w) => /^\p{Lu}/u.test(w)).length > long.length * 0.7;
    if (loud) return;
    for (const m of text.matchAll(/\p{Lu}[\p{L}\p{M}'’-]*(?:\s+(?:(?:of|the|and|for|de|del|la|bin|van|von|da|dos|di|du|al)\s+){0,2}\p{Lu}[\p{L}\p{M}'’-]*)*/gu)) {
      const start = m.index === 0 || /[.!?:]["”’)]?\s+["“‘(]?$/.test(text.slice(0, m.index));
      const name = m[0].replace(/['’]s?$/, '').replace(/^(The|A|An|In|On|At|But|And|When|After|As|For|From|His|Her|Its|Their|This|That|President|Prime Minister|Minister|Foreign Minister|Mr|Mrs|Ms|Dr|Sir|General|Gen|Colonel|King|Queen|Sheikh|Pope|Governor|Senator|Judge|Justice|Captain)\s+/, '').trim();
      const words = name.split(/\s+/).length, f = flat(name);
      if (name.length < 4 || words > 7 || (words === 1 && (start || name.length < 5)) || KNOWN.has(f) || COUNTRY.has(f) || media.has(f) || /^(january|february|march|april|may|june|july|august|september|october|november|december|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/.test(f)) continue;
      out.set(name, (out.get(name) ?? 0) + (words > 1 ? 2 : 1) + (title ? 1 : 0));
    }
  };
  add(s.headline, true);
  add(s.summary, false);
  return [...out].sort((a, b) => b[1] - a[1] || b[0].length - a[0].length).slice(0, most).map(([n]) => n);
}

/** Sports with the words that only they use. The first one that fits the first lines of an article is the one meant: a "rugby league footballer" plays rugby. */
const SPORTS: [string, RegExp][] = [
  ['rugby', /\brugby\b|\bNRL\b|\bspringboks?\b|\ball blacks\b|\bwallab(?:y|ies)\b/i], ['cricket', /\bcricket\w*|\bwickets?\b|\bodis?\b|\bt20\w*|\bbig bash\b|\btest (?:match|series|squad|captain)\b|\bbats(?:man|men)\b|\bbatters?\b|\bbowlers?\b/i],
  ['american football', /\bNFL\b|\bamerican football\b|\bquarterback\b|\bsuper bowl\b|\btouchdowns?\b|\bcollege football\b/i], ['australian rules', /\bAFL\b|\baustralian rules\b/i], ['basketball', /\bbasketball\b|\bW?NBA\b|\bNBL\b/i], ['baseball', /\bbaseball\b|\bMLB\b|\bhome runs?\b/i],
  ['hockey', /\b(?:ice |field )?hockey\b|\bNHL\b/i], ['tennis', /\btennis\b|\bwimbledon\b|\bATP\b|\bWTA\b/i], ['golf', /\bgolf\w*|\bPGA\b/i], ['boxing', /\bbox(?:er|ing)\b|\bheavyweight\b|\bUFC\b|\bmixed martial\b/i], ['racing', /\bformula (?:one|1)\b|\bF1\b|\bgrand prix\b|\bracing driver\b|\bmotogp\b/i],
  ['athletics', /\b(?:sprinter|marathon|athletics|long-distance runner|track and field)\b/i], ['football', /\bfootball\w*|\bsoccer\b|\bstriker\b|\bmidfielder\b|\bgoalkeeper\b|\bpremier league\b|\bla liga\b|\bfifa\b|\buefa\b/i],
];
/** Two people can have one name. Somebody who "dies aged 82" was not born in 1962, and a footballer of the sixties is no rugby player of the eighties. */
export function otherOne(extract: string, shown: string, words: string, year: number): boolean {
  const first = extract.slice(0, 420), born = Number(/\bborn\b[^).]{0,60}?\b((?:18|19|20)\d\d)\b/.exec(first)?.[1] ?? /\(([^()]{0,40}?)\b((?:18|19|20)\d\d)\s*[–-]\s*[^()]{0,30}?\b(?:19|20)\d\d\)/.exec(first)?.[2] ?? 0);
  const age = Number(/\b(?:dies|died|dead|death|passed away|passes away)\b[^.]{0,50}?\b(?:aged?|at(?: the age of)?) (\d{2,3})\b/i.exec(shown)?.[1] ?? 0);
  if (born && age && Math.abs(year - born - age) > 1 && Math.abs(year - 1 - born - age) > 1) return true;
  const lead = sentences(first)[0] ?? '', its = /\bis an?\b|\bwas an?\b/.test(lead) ? SPORTS.find(([, re]) => re.test(lead)) : undefined;
  return !!its && !its[1].test(words) && SPORTS.some(([, re]) => re.test(words));
}

export interface About { title: string; text: string; url: string }
/**
 * The articles that fit a story, the best one first. An article counts when the story itself names it, or when it is about
 * the very event: then all of its words are in the story and its year is right. Something that only sounds alike explains nothing.
 */
export function fitting(s: Story, pages: Page[], year = new Date().getFullYear()): About[] {
  const titles = s.sources.map((x) => x.title ?? '').filter(Boolean), head = flat(s.headline), body = flat(s.summary), others = titles.map(flat).filter((t) => t !== head);
  const words = [s.headline, s.summary, s.place, ...s.points.map((x) => x.replace(/^[^:]{2,40}: /, '')), ...titles, ...[s.known?.why, ...(s.known?.context ?? []), ...(s.known?.facts ?? [])].map((x) => x?.text ?? '')].join(' ');
  const about = [...new Set(tokens(words + (/\bU\.?N\.?\b/.test(words) ? ' United Nations' : '') + (/\bU\.?S\.?\b/.test(words) ? ' United States American' : '')))];
  const has = (t: string) => about.some((x) => kin(x, t)), shown = new Set(tokens(`${s.headline} ${s.summary} ${s.place}`)), media = new Set(s.sources.map((x) => flat(x.outlet)));
  // Names in the story: words with a capital that do not begin a sentence.
  const capitals = [...new Set(tokens([...`${s.summary} ${s.place}`.matchAll(/(?<![.!?]\s|^)\b\p{Lu}[\p{L}\p{M}'’-]+/gu)].map((m) => m[0]).join(' ') + ` ${s.place}`))];
  const good: { page: About; score: number }[] = [];
  for (const p of pages) {
    const text = firstLines(p.extract ?? ''), name = nameOf(p.title), f = flat(name);
    if (wordCount(text) < 9 || wordCount(text) > 62 || DULL.test(p.title) || PLAIN.test(sentences(text)[0] ?? '') || KNOWN.has(f) || COUNTRY.has(f) || media.has(f) || p.pageprops?.disambiguation !== undefined || /\bmay (also )?refer to\b/.test(text)) continue;
    const t = [...new Set(tokens(name))].filter((x) => !/^\d+(st|nd|rd|th)?$/.test(x)), own = new Set(t);
    const inText = [...new Set(tokens(text))], beyond = inText.filter((x) => !own.has(x) && has(x)).length, news = inText.filter((x) => !shown.has(x)).length;
    // It has to tell something that the story does not say.
    if (news < 4) continue;
    const years = (p.title.match(/\b(1[89]|20)\d\d\b/g) ?? []).map(Number), inTime = /\bpresent\b/i.test(p.title) || years.every((y) => words.includes(String(y)) || y === year || y === year - 1);
    const names = [f, f.replace(/ [ivx]+$/, ''), ...(p.also ?? []).map(flat)].filter((x) => x.length > 3), short = (p.extract ?? '').slice(0, 260).match(/\b[A-Z]{3,8}\b/g)?.find((x) => !KNOWN.has(x.toLowerCase()) && !/^(US|UK|USA|UAE|EU|UN)$/.test(x) && new RegExp(`\\b${x}\\b`).test(`${s.headline} ${s.summary}`));
    if (otherOne(p.extract ?? '', `${s.headline} ${s.summary}`, words, year)) continue;
    let score = 0;
    if ((isName(name) || p.also?.length) && inTime) {
      const capital = (n: string) => t.length > 1 || new RegExp(`[\\p{Ll},] ${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'iu').test(s.summary.replace(/[’ʻ‘]/g, "'")) || names.some((x) => named(x, head));
      const where = names.some((n) => named(n, head)) ? 2.4 : names.some((n) => named(n, body)) ? 1.8 : others.filter((o) => names.some((n) => named(n, o))).length > 1 ? 1.6 : short ? 1.7 : 0;
      if (where && beyond >= (t.length < 2 ? 3 : where > 2 ? 1 : 2) && capital(name)) score = where + Math.min(0.5, t.length * 0.12) + Math.min(0.6, beyond * 0.1);
      // Not named, but nearly all of its long name is there: the mission of the United Nations in Lebanon. Or it is new this year and speaks of the same things.
      const part = t.filter(has).length / t.length;
      if (!score && !EVENT.test(p.title) && isName(name) && ((t.length > 3 && part >= 0.75 && beyond >= 4) || (part >= 0.5 && beyond >= 6 && t.length > 2 && new RegExp(`\\b${year}\\b`).test(p.extract ?? '')))) score = 1.5;
    }
    if (EVENT.test(p.title) && inTime && t.length > 1) {
      const missing = t.filter((x) => !NEUTRAL.has(x) && !has(x) && !KINDS.some((k) => k.has(x) && about.some((y) => k.has(y))));
      const real = t.filter((x) => !NEUTRAL.has(x)), sure = real.filter((x) => !KINDS.some((k) => k.has(x)));
      const proper = new Set((name.match(/\p{Lu}[\p{L}\p{M}'’]*/gu) ?? []).flatMap((w) => tokens(w)));
      const loose = missing.length === 1 && real.length > 3 && !proper.has(missing[0]);
      // The names of the event have to be in the story, and at least one of them has to be a real name.
      if ((!missing.length || loose) && sure.some((x) => capitals.some((y) => kin(x, y))) && beyond >= 1) score = Math.max(score, 2.6 + Math.min(0.6, beyond * 0.08) + Math.min(0.75, sure.length * 0.25) + (years.includes(year) ? 0.3 : 0) - missing.length * 0.5);
    }
    if (!score) continue;
    good.push({ score: score + (p.index ? 0.3 / p.index : 0), page: { title: p.title, text, url: p.fullurl ?? `https://en.wikipedia.org/wiki/${encodeURIComponent(p.title.replace(/ /g, '_'))}` } });
  }
  const seen = new Set<string>();
  return good.sort((a, b) => b.score - a.score).map((x) => x.page).filter((x) => !seen.has(x.title) && seen.add(x.title));
}
export const fits = (s: Story, pages: Page[], year?: number): About | undefined => fitting(s, pages, year)[0];

const WHAT = { prop: 'extracts|info|pageprops', ppprop: 'disambiguation', inprop: 'url', exintro: '1', explaintext: '1', exsentences: '3' };
const search = async (words: string): Promise<Page[]> => (await wikimedia(settings.wikipedia, { ...WHAT, generator: 'search', gsrsearch: words, gsrlimit: '5', gsrnamespace: '0', exlimit: '5' })).query?.pages ?? [];
/** The articles with exactly these names. A name that leads on to another article is remembered. */
const byName = async (names: string[]): Promise<Page[]> => {
  const q = (await wikimedia(settings.wikipedia, { ...WHAT, titles: names.join('|'), redirects: '1', exlimit: '20' })).query ?? {};
  const from = [...(q.normalized ?? []), ...(q.redirects ?? [])] as { from: string; to: string }[];
  return ((q.pages ?? []) as (Page & { missing?: boolean })[]).filter((p) => !p.missing && p.extract).map((p) => ({ ...p, also: from.filter((r) => r.to === p.title).map((r) => r.from) }));
};

/** So many questions in one hour are fair. What is left gets its turn in the next hour. */
const MOST = 560;
/** The rules above have a number. When they change, every story is looked up again. */
const RULE = 3;
/** The articles that explain each of these stories, the best one first. Every story is asked for once and then remembered. */
export async function lookUp(stories: Story[], state: State, at: number, log: (s: string) => void): Promise<Map<string, About[]>> {
  const known = (state.about ??= {}), year = new Date(at).getFullYear(), out = new Map<string, About[]>();
  let asked = 0, failed = 0;
  for (const s of stories) {
    const key = `${RULE} ${s.id}`;
    if (!known[key]) {
      if (asked >= MOST) continue;
      try {
        const pages: Page[] = [], words = searchFor(s, 5), names = namesIn(s);
        if (words) { asked++; pages.push(...(await search(words))); }
        if (names.length) { asked++; pages.push(...(await byName(names))); }
        let good = fitting(s, pages, year);
        // Nothing yet: ask for the event itself, such as "2026 Cuba attack".
        const about = new Set(tokens(`${s.headline} ${s.summary}`)), kind = KINDS.findIndex((k) => [...about].some((t) => k.has(t)));
        if (!good.length && kind >= 0 && s.countries.length) { asked++; good = fitting(s, await search(`${year} ${s.place.replace(/,/g, '')} ${WORD[kind]}`), year); }
        known[key] = { at, pages: good.slice(0, 3) };
        failed = 0;
      } catch (e) {
        // One slow answer costs one story. After three in a row the others wait for the next hour.
        if (++failed >= 3) { asked = Infinity; log(`Background: Wikipedia does not answer (${(e as Error).message}). The rest gets it next hour.`); }
        continue;
      }
    }
    out.set(s.id, known[key].pages);
  }
  if (asked) log(`Wikipedia: ${Number.isFinite(asked) ? asked : 'some'} questions for ${stories.length} pieces`);
  return onSubject(stories, out);
}
/** An article can share a name with a story and still be about something else, such as the first name of a photographer. The meaning tells. */
async function onSubject(stories: Story[], pages: Map<string, About[]>): Promise<Map<string, About[]>> {
  const rows = stories.flatMap((s) => (pages.get(s.id) ?? []).map((p) => ({ s, p })));
  const v = await meanings([...rows.map(({ s }) => `${s.headline}. ${s.summary.slice(0, 260)}`), ...rows.map(({ p }) => p.text)], () => {});
  if (!v) return pages;
  const out = new Map<string, About[]>([...pages.keys()].map((id) => [id, []]));
  // A war explains the news from it, also when its article has other words. A town, a sea or a ministry has to be close to the story itself.
  rows.forEach(({ s, p }, i) => { const near = alike(v[i], v[rows.length + i]); if (near >= 0.37 || (near >= 0.3 && EVENT.test(p.title))) out.get(s.id)!.push(p); });
  return out;
}

/** Without a writer, what came before is taken from Wikipedia: the first lines of the article that fits, with a link. */
export async function addBackground(stories: Story[], state: State, at: number, log: (s: string) => void): Promise<void> {
  const pages = await lookUp(stories, state, at, log), told = new Set<string>();
  let found = 0;
  for (const s of stories) {
    const mine = pages.get(s.id);
    // How long the bridge is from which the fireworks rise explains nothing about a party.
    if (!mine || isParty(s.headline)) continue;
    // The same lines under two stories would be one of them too many.
    const p = mine.find((x) => !told.has(x.title)), rest = (s.known?.context ?? []).filter((x) => x.by !== 'Wikipedia');
    if (!p) { if (s.known?.context) s.known = { ...s.known, context: rest }; s.more = undefined; continue; }
    told.add(p.title);
    const said: Said = { text: p.text, by: 'Wikipedia', url: p.url };
    s.known = { ...s.known, context: [said, ...rest].slice(0, 2) };
    s.more = [{ title: p.title, url: p.url }];
    found++;
  }
  log(`Background from Wikipedia for ${found} of ${stories.length} stories`);
}
