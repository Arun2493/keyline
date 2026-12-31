import places from '../../src/data/places.json';
import { Doc, tokens } from '../../src/lib/cluster';
import { BEFORE, points, whole } from '../../src/lib/explain';
import { countryName, placesIn } from '../../src/lib/geo';
import { isPaid } from '../../src/lib/paid';
import { noPlace, sentences, tidyTitle, withStops, wordCount } from '../../src/lib/text';
import { reports } from '../../src/lib/compose';
import type { Line, Story } from '../../src/types';
import { Pages, readArticles } from './article';
import { alike, meanings } from './meaning';
import { settings } from './settings';
import type { State } from './state';

/**
 * Who, what, when, where, why and how, and then the five whys: why it happened, why that, and so on towards the root.
 * Without a writer all of it comes from the reports themselves. Names, days and places are what most papers agree on; reasons are
 * whole sentences with the name of their paper. What no report says is left open, because a guessed reason would be worse than none.
 */
export interface Piece { s: string; outlet: string; url: string; published: number; at: number; /** It tells what came before. */ old?: boolean }

/** All whole sentences of the reports on a story, each one once. */
export function piecesOf(docs: Pick<Doc, 'title' | 'summary' | 'outlet' | 'url' | 'published'>[], more: Map<string, string[]> = new Map()): Piece[] {
  const seen = new Set<string>(), out: Piece[] = [];
  for (const d of docs) {
    let at = 0;
    for (const text of [d.summary, ...(more.get(d.url) ?? [])]) for (const x of sentences(withStops(noPlace(text)))) {
      const s = noPlace(x).trim(), key = s.toLowerCase().replace(/[^\p{L}\d]/gu, '').slice(0, 90);
      if (!whole(s) || seen.has(key)) { at++; continue; }
      seen.add(key);
      out.push({ s, outlet: d.outlet, url: d.url, published: d.published, at: at++ });
    }
  }
  return out;
}

// ---- Who ----

const LAND = '(?:US|U\\.S\\.|UK|U\\.K\\.|UN|U\\.N\\.|EU|\\p{Lu}\\p{Ll}{2,}(?:an|ian|ese|ish|ch|ic|eli|aqi|ani|udi|emi|ati|aiti|ab))';
const RANK = '(?:[Ff]ormer|[Aa]cting|[Dd]eputy|[Vv]ice|[Pp]rime|[Ff]oreign|[Dd]efen[cs]e|[Ii]nterior|[Ff]inance|[Jj]ustice|[Hh]ealth|[Ee]nergy|[Ee]nvironment|[Tt]rade|[Cc]rown|[Ss]upreme|[Oo]pposition|[Mm]ilitary|[Aa]rmy|[Pp]olice|[Cc]oalition|[Rr]ebel|[Pp]arty|[Hh]ouse|[Cc]hief|[Ee]xecutive|[Aa]ttorney|[Ii]nterim|[Oo]utgoing|[Ii]ncoming)';
const POST = '(?:[Pp]resident|[Mm]inister|[Ss]ecretary(?: of (?:State|Defense|War)|[- ][Gg]eneral)?|[Gg]eneral|[Kk]ing|[Qq]ueen|[Pp]rince(?:ss)?|[Ll]eader|[Cc]hief|[Gg]overnor|[Mm]ayor|[Ss]enator|[Cc]hancellor|[Pp]ope|[Jj]udge|[Jj]ustice|[Ss]peaker|[Cc]oach|[Cc]aptain|[Mm]anager|[Ss]triker|[Ss]inger|[Aa]ctor|[Aa]ctress|[Dd]irector|[Ss]pokes(?:man|woman|person)|CEO|[Bb]illionaire|[Cc]ommander|[Aa]mbassador|[Pp]rosecutor|[Oo]fficer|[Aa]yatollah)';
const NAME = "\\p{Lu}[\\p{L}\\p{M}'’.-]+(?:\\s+(?:(?:bin|bint|al|de|da|del|van|von|der|el|ben|ibn|abu)\\s+)*\\p{Lu}[\\p{L}\\p{M}'’.-]+){0,3}";
const TITLED = new RegExp(`((?:${LAND}\\s+)?(?:${RANK}\\s+){0,3}${POST})\\s+(${NAME})`, 'gu'), PERSON = new RegExp(`(?<=(?:^|\\s)[\\p{Ll}\\d][^\\s]*\\s)(${NAME})`, 'gu');
const DAY = '(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)', MONTH = '(?:January|February|March|April|May|June|July|August|September|October|November|December)';
const NO_NAME = new RegExp(`^(${DAY}|${MONTH}|The|This|That|In|On|At|A|An|But|And|God|Christmas|New Year|Boxing Day|Covid|AI|I|North|South|East|West|Middle East|Read|According|Photo|News|Reuters|AFP|AP|Associated Press|Agence France|Bloomberg|Xinhua|Anadolu|Getty)\\b`);
/** Seas, streets, prizes and laws have capitals too. */
const THING = /\b(Sea|Ocean|Gulf|River|Lake|Mountains?|Mount|Islands?|Airport|University|College|School|Hospital|Hotel|Stadium|Street|Road|Avenue|Square|Bay|Valley|Strait|City|Province|State|County|District|Region|Day|Eve|Year|Week|Cup|League|Games|Awards?|Act|Bill|Treaty|Agreement|Tower|Bridge|Palace|Center|Centre|Park|Church|Mosque|Temple|News|Times|Post|Daily|TV|Television|Radio)$|^(Lake|Mount|Port|Fort|Hurricane|Cyclone|Typhoon|Storm|Operation|University|Bank|Ministry|Department)\b/;
const POSTS = new RegExp(`^(?:(?:${LAND}|${RANK}|${POST})\\s+)+(?=\\p{Lu})`, 'u');
/** Our list of places also has the names of those who stand for a country. */
const LEADER = /\b(Trump|Biden|Vance|Rubio|Putin|Lavrov|Zelenskyy?|Xi|Modi|Netanyahu|Erdogan|Erdoğan|Macron|Merz|Starmer|Burnham|Khamenei|Maduro|Milei|Lula|Kim|Assad|Orb[aá]n|Meloni|Carney|Trudeau|Albanese|Ramaphosa|Tinubu|Ruto|Kagame|Museveni|Díaz-Canel|Diaz-Canel|Petro|Sheinbaum|Marcos|Takaichi|Ishiba|Prabowo|Anwar|Hasina|Yunus|Sharif|Munir)\b/;
/** "At least 65 people", when nobody is named. */
const CROWD = /\b((?:at least|more than|about|around|nearly|almost|some|over|up to) )?(\d[\d,.]*|dozens of|hundreds of|thousands of|tens of thousands of|millions of) ((?:\w+ )?(?:people|tourists|passengers|migrants|refugees|workers|children|students|pupils|villagers|soldiers|troops|civilians|fans|miners|residents|families|protesters|prisoners|patients|farmers|customers|voters|women|men|girls|boys))\b/gi;
const flat = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z ]/g, '');
const GROUPS = /\b(UN|EU|NATO|WHO|IMF|ICC|FBI|CIA|ICE|IDF|FIFA|UEFA|NASA|OPEC\+?|G7|G20|BRICS|Hamas|Hezbollah|Houthis?|Taliban|Kremlin|Pentagon|White House|Supreme Court|Security Council|Congress|Senate|Knesset|Federal Reserve|Fed|European Commission|World Bank|Red Cross|Boko Haram|Islamic State|al-Shabaab|RSF|M23)\b/g;

/** The people and groups that most reports name, with what they are. */
export function whoIn(docs: Pick<Doc, 'title' | 'summary' | 'outlet'>[], media: Set<string>): string | undefined {
  const by = new Map<string, { full: string; docs: Set<number>; roles: Map<string, number>; group: boolean }>();
  const add = (name: string, i: number, role?: string, group = false) => {
    const bare = name.replace(/['’]s?$/, '').replace(/[.,]+$/, '').trim(), full = group ? bare.replace(/^Houthi$/, 'Houthis') : bare.replace(POSTS, '').replace(/\s\p{Lu}\.(?=\s)/u, ''), key = group ? full : flat(full.split(/\s+/).slice(-1)[0]);
    if (full.length < 2 || NO_NAME.test(full) || media.has(flat(full)) || (!group && (THING.test(full) || full.length < 4 || /\d|-$|-(made|led|based|backed|occupied|administered|born)\b/.test(full) || (placesIn(full).length > 0 && !LEADER.test(full))))) return;
    const x = by.get(key) ?? { full, docs: new Set<number>(), roles: new Map<string, number>(), group };
    if (full.split(' ').length > x.full.split(' ').length && full.split(' ').length < 4) x.full = full;
    x.docs.add(i);
    if (role) x.roles.set(role, (x.roles.get(role) ?? 0) + 1);
    by.set(key, x);
  };
  docs.forEach((d, i) => {
    const text = `${d.summary}`.slice(0, 1600);
    for (const m of text.matchAll(TITLED)) add(m[2], i, m[1].replace(/U\.S\./, 'US').replace(/U\.K\./, 'UK').replace(/U\.N\./, 'UN'));
    for (const m of text.matchAll(PERSON)) if (m[1].includes(' ')) add(m[1], i);
    for (const m of `${d.title}. ${text}`.matchAll(GROUPS)) add(m[1], i, undefined, true);
    // A title often has the last name alone.
    for (const w of d.title.match(/\p{Lu}[\p{L}'’-]{3,}/gu) ?? []) { const x = by.get(flat(w.replace(/['’]s$/, ''))); if (x && !x.group) x.docs.add(i); }
  });
  const need = Math.max(1, docs.length * 0.3), list = [...by.values()].filter((x) => x.docs.size >= need && (x.group || x.roles.size || x.full.includes(' '))).sort((a, b) => b.docs.size - a.docs.size || Number(a.group) - Number(b.group)).slice(0, 3);
  if (!list.length) {
    const crowd = new Map<string, number>();
    for (const d of docs) { const m = [...`${d.title}. ${sentences(d.summary)[0] ?? ''}`.matchAll(CROWD)][0]; if (m) { const t = m[0].toLowerCase(); crowd.set(t, (crowd.get(t) ?? 0) + 1); } }
    const most = [...crowd].sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)[0];
    return most && most[1] >= Math.max(1, docs.length * 0.12) ? `${most[0].charAt(0).toUpperCase()}${most[0].slice(1)}` : undefined;
  }
  const say = list.map((x) => { const role = [...x.roles].sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)[0]?.[0]; return role ? `${role.replace(/^\p{Ll}/u, (c) => c.toUpperCase())} ${x.full}` : x.group && /^(UN|EU|Kremlin|Pentagon|White House|Supreme Court|Security Council|Fed|Federal Reserve|European Commission|World Bank|Red Cross|Taliban|Senate|Houthis?)$/.test(x.full) ? `the ${x.full}` : x.full; });
  const line = say.length > 1 ? `${say.slice(0, -1).join(', ')} and ${say[say.length - 1]}` : say[0];
  return line.charAt(0).toUpperCase() + line.slice(1);
}

// ---- When and where ----

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const long = (t: number) => { const d = new Date(t); return `${DAYS[d.getUTCDay()]}, ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`; };
const AHEAD = /\b(will|would|from|next|until|by|before|upcoming|scheduled|due|plans?|to be|expected|starting|begin(s|ning)?|takes? effect|deadline)\b/i;
export { long as dayOf };
/** The day on which it happened, when the reports agree on one. */
export function whenIn(docs: Pick<Doc, 'summary' | 'published'>[]): string | undefined {
  const votes = new Map<number, number>();
  let all = 0;
  for (const d of docs) {
    const first = sentences(d.summary).slice(0, 2);
    first.forEach((s, i) => {
      for (const m of s.matchAll(new RegExp(`\\b(${DAY})\\b`, 'g'))) {
        const near = s.slice(Math.max(0, m.index - 34), m.index);
        if (AHEAD.test(near)) continue;
        const day = new Date(d.published), back = (day.getUTCDay() - DAYS.indexOf(m[1]) + 7) % 7;
        const at = Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate() - back), weight = i ? 0.5 : 1;
        votes.set(at, (votes.get(at) ?? 0) + weight);
        all += weight;
      }
    });
  }
  const best = [...votes].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0];
  return best && best[1] >= Math.max(1, all * 0.5, docs.length * 0.12) ? long(best[0]) : undefined;
}

const TOWNS = new Map<string, Map<string, string>>();
const townsOf = (iso: string) => {
  if (!TOWNS.has(iso)) TOWNS.set(iso, new Map(((places as unknown as { c: Record<string, string> }).c[iso] ?? '').split('\n').filter(Boolean).slice(0, 220).map((l) => l.split('|')[0]).filter((n) => n.length > 3).map((n) => [flat(n), n])));
  return TOWNS.get(iso)!;
};
/** Capitals that papers use for a government, and towns that are also something else. */
const NOT_THERE = /^(washington|moscow|beijing|london|paris|brussels|tehran|delhi|new delhi|berlin|tokyo|kyiv|jerusalem|ankara|police|central|victoria|of|santa|san|same|born|male|bath|reading|sale|march|hope|nice|mobile|orange|independence|liberty|union|enterprise|columbia|gary|clinton|kent|lincoln|jackson|hamilton|wellington)$/;
/** Places that are no country and no town. */
const WATERS = /\b(Red Sea|Black Sea|Baltic Sea|North Sea|Caspian Sea|South China Sea|East China Sea|Mediterranean(?: Sea)?|Caribbean Sea|Arabian Sea|Persian Gulf|Gulf of (?:Aden|Mexico|Oman|Guinea|Thailand)|Strait of Hormuz|Taiwan Strait|Bab el-Mandeb|English Channel|Suez Canal|Panama Canal|Gaza City|Gaza Strip|Gaza|West Bank|Golan Heights|Crimea|Donbas|Darfur|Kordofan|Tigray|Kashmir|Sinai|Siberia|Greenland|Antarctica|the Arctic|Himalayas?|Balkans|Sahel|Kivu|Amazon rainforest)\b/;
export function whereIn(docs: Pick<Doc, 'title' | 'summary'>[], lands: string[]): string | undefined {
  const n = new Map<string, { name: string; iso: string; docs: number }>();
  for (const d of docs) {
    const text = ` ${flat(`${d.title} . ${d.summary.slice(0, 700)}`)} `, proper = `${d.title} ${d.summary.slice(0, 700)}`;
    for (const iso of lands.slice(0, 3)) for (const [key, name] of townsOf(iso)) {
      if (!text.includes(` ${key} `) || !proper.normalize('NFD').replace(/\p{M}/gu, '').includes(name.normalize('NFD').replace(/\p{M}/gu, ''))) continue;
      const x = n.get(`${iso} ${key}`) ?? { name, iso, docs: 0 };
      // "In London" is a place. "London says" is a government.
      x.docs += NOT_THERE.test(key) ? (new RegExp(`\\b(in|near|outside|around|central|across|from) (central |southern |northern |eastern |western |downtown )?${name}\\b`).test(proper) ? 0.8 : 0) : 1;
      n.set(`${iso} ${key}`, x);
    }
  }
  const best = [...n.values()].sort((a, b) => b.docs - a.docs)[0], country = lands.slice(0, 2).map(countryName).join(' and ');
  const named = new Map<string, number>();
  for (const d of docs) { const m = WATERS.exec(d.title)?.[1]; if (m) named.set(m, (named.get(m) ?? 0) + 1); }
  const water = [...named].sort((a, b) => b[1] - a[1])[0];
  if (water && water[1] >= docs.length * 0.3 && water[1] > (best?.docs ?? 0) * 0.8 && water[0] !== country) return country && !country.includes(water[0]) ? `${water[0]}, ${countryName(lands[0])}` : water[0];
  if (best && best.docs >= Math.max(0.8, docs.length * 0.22)) return countryName(best.iso) === best.name ? best.name : `${best.name}, ${countryName(best.iso)}`;
  return country || undefined;
}

// ---- Why ----

/** How papers give a reason. What comes before the word is what happened, what comes after it is why, or the other way round. */
const LINKS: { re: RegExp; force: number; turned?: boolean }[] = [
  { re: /,?\s+(?:largely |mainly |partly |simply |in part |mostly )?because(?: of)?\s+/i, force: 3 },
  { re: /,?\s+(?:largely |mainly |partly |in part )?(?:due|owing|thanks) to\s+/i, force: 3 },
  { re: /,?\s+as a (?:direct )?(?:result|consequence) of\s+/i, force: 3 },
  { re: /,?\s+(?:in (?:response|reaction|retaliation|revenge|protest|opposition)(?: to| for| against| at| over)?)\s+/i, force: 3 },
  { re: /,?\s+(?:is |was |are |were |being |been )?(?:caused|triggered|sparked|prompted|driven|fuell?ed|blamed|brought) (?:by|on|about by)\s+/i, force: 3 },
  { re: /,?\s+(?:over|on|amid|citing|due to|out of) (?=(?:\w+ ){0,3}(?:fears?|concerns?|claims?|allegations?|accusations?|suspicions?|worries|charges|anger|shortages?|disputes?|threats?|pressure)\b)/i, force: 2.6 },
  { re: /,?\s+(?:in (?:a|an) (?:bid|effort|attempt|move|push)|in order|as part of (?:a|an|its|his|her|their) (?:bid|effort|attempt|push|plan|campaign)|so as|aimed at|with the aim of|designed|intended|meant|seeking|hoping|vowing) (?:to |at |of )?/i, force: 2.4 },
  { re: /,?\s+(?:accusing|blaming|citing|arguing (?:that)?|saying (?:that )?(?=(?:it|he|she|they|the|this|there)\b))\s*/i, force: 2.2 },
  { re: /,?\s+(?:for|after) (?=(?:\w+ly )?(?:failing|refusing|violating|breaking|ignoring|accusing|allegedly|attacking|killing|blocking|supporting|helping|years of|months of|weeks of|decades of|days of)\b)/i, force: 2.2 },
  { re: /,?\s+(?:has |have |had )?(?:led to|caused|causing|triggered|triggering|sparked|sparking|prompted|prompting|forced|forcing|resulted in|resulting in|fuell?ed|fuell?ing|plunged|raised fears of|brought about)\s+/i, force: 2.4, turned: true },
  // "Hours after" only tells the time. "After the heaviest snow in decades" tells why.
  { re: /,?(?<!\b(?:minutes?|hours?|days?|weeks?|months?|years?|shortly|soon|immediately|just|moments|long))\s+(?:following|amid)\s+/i, force: 1.4 },
  { re: /,?(?<!\b(?:minutes?|hours?|days?|weeks?|months?|years?|shortly|soon|immediately|just|moments|long))\s+after\s+(?!all\b)/i, force: 1.2 },
];
export interface Reason extends Piece { effect: string; cause: string; force: number }
/** The sentences that give a reason, taken apart into what happened and why. */
export function reasonsIn(list: Piece[]): Reason[] {
  return list.flatMap((p) => {
    if (wordCount(p.s) > SHORT) return [];
    for (const { re, force, turned } of LINKS) {
      const m = re.exec(p.s);
      if (!m) continue;
      let a = p.s.slice(0, m.index), b = p.s.slice(m.index + m[0].length);
      // "Because of the drought, farmers sell their cows."
      if (wordCount(a) < 3) { const comma = b.indexOf(', '); if (comma < 0) continue; [a, b] = [b.slice(comma + 2), b.slice(0, comma)]; }
      if (turned) [a, b] = [b, a];
      if (wordCount(a) < 3 || wordCount(b) < 2) continue;
      return [{ ...p, effect: a.replace(/[.,]+$/, ''), cause: b.replace(/[.,]+$/, ''), force }];
    }
    return [];
  });
}
const line = (p: Piece): Line => ({ text: p.s, by: p.outlet, url: p.url, ...(p.old ? { old: true } : {}) });

/** Everything that has to be compared by meaning, in one list, so that the model starts only once. */
export function toCompare(s: Story, list: Piece[], reasons: Reason[], hows: Piece[]): string[] {
  return [`${s.headline}. ${s.summary.slice(0, 220)}`, ...reasons.flatMap((r) => [r.effect, r.cause, r.s]), ...hows.map((h) => h.s), ...older(list).map((p) => p.s)];
}
/** What came before, for the last steps towards the root. */
const older = (list: Piece[]) => list.filter((p) => points(p.s, BEFORE) >= 3 && wordCount(p.s) <= SHORT).slice(0, 24);
/** Five steps have to fit on one page. */
const SHORT = 30;
const said = /^["“‘']|\b(said|says|told)\b.{0,40}["“]/;

/** Why it happened, why that, and so on. Each step has to speak of what the step before gave as its reason. */
export function chain(s: Story, list: Piece[], reasons: Reason[], v: Float32Array[], shown: Set<string> = new Set()): Piece[] {
  const event = v[0], out: { p: Piece; whole: Float32Array; cause: Float32Array }[] = [], vec = reasons.map((_, i) => ({ effect: v[1 + i * 3], cause: v[2 + i * 3], whole: v[3 + i * 3] }));
  const old = older(list), from = v.length - old.length, paper = (o: string) => out.filter((x) => x.p.outlet === o).length;
  const fresh = (x: Float32Array) => alike(x, event) < 0.9 && out.every((y) => alike(x, y.whole) < 0.8);
  while (out.length < 5) {
    const last = out[out.length - 1];
    let best = -1, top = -Infinity;
    reasons.forEach((r, i) => {
      if (out.some((x) => x.p === r || x.p.s === r.s) || !fresh(vec[i].whole)) return;
      const weak = r.force < 2, again = alike(vec[i].cause, event);
      const link = last ? alike(vec[i].effect, last.cause) : alike(vec[i].effect, event) * 0.85 + alike(vec[i].whole, event) * 0.15;
      // The first step has to be about this very news, and each further one about the reason before it. A reason that only says the news again explains nothing.
      if (link < (last ? (weak ? 0.6 : 0.47) : 0.5) || again > (weak ? 0.66 : 0.78) || alike(vec[i].whole, event) < 0.3) return;
      if (out.some((x) => alike(vec[i].cause, x.cause) > 0.76)) return;
      const points = link + r.force * 0.09 - Math.max(0, again - 0.6) * 0.5 - paper(r.outlet) * 0.05 - (said.test(r.s) ? 0.08 : 0) - (shown.has(r.s) ? 0.06 : 0) - wordCount(r.s) * 0.002;
      if (points > top) { top = points; best = i; }
    });
    if (best < 0) break;
    out.push({ p: reasons[best], whole: vec[best].whole, cause: vec[best].cause });
  }
  // What came long before is the root that the reports know. It stands last.
  for (let n = 0; n < 2 && out.length && out.length < 5; n++) {
    const last = out[out.length - 1];
    let best = -1, top = 0.42;
    old.forEach((p, i) => { const x = v[from + i]; if (!x || !fresh(x) || out.some((y) => y.p.s === p.s)) return; const near = Math.max(alike(x, last.cause), alike(x, event) * 0.92) - paper(p.outlet) * 0.05; if (near > top) { top = near; best = i; } });
    if (best < 0) break;
    out.push({ p: { ...old[best], old: true }, whole: v[from + best], cause: v[from + best] });
  }
  return out.map((x) => x.p);
}

// ---- How ----

const HOW: [RegExp, number][] = [
  [/\bby (?!(the|a|an|his|her|its|their) (end|time|way)\b)(\w+ly )?\w{3,}ing\b|\b(using|with the help of|by means of|armed with)\b/i, 3],
  [/\b(through|via) (a|an|the|its|their|his|her)\b|\bwith (a |an |the )?(\w+ ){0,2}(missiles?|drones?|explosives?|guns?|knife|knives|decree|order|proclamation|votes?|majority|loan|grant|fine|ceremony|operation|raid|troops|soldiers|bombs?|rockets?)\b/i, 2.4],
  [/\b(veered|plunged|overturned|derailed|collided|collapsed|ploughed|plowed|skidded|swept (away|through)|spread (to|through|from)|leaked|ignited|caught fire|broke into|stormed|smuggled|hacked|disguised|hid(den)?|lured|dug|tunnel|gunmen|on foot|by (car|boat|sea|air|night|text|phone|email|letter|video)|step by step|in stages|in exchange for|in return for)\b/i, 1.8],
  [/\b(carried out|took place when|began when|happened when|started when|broke (out|in) when|opened fire|vote of \d|voted \d+|\d+ (votes )?to \d+|signed (a|an|the)|issued (a|an)|launched (a|an)|fired (a|\w+)|rammed|struck when|crashed (into|when|after)|used (a|an|the))\b/i, 1.8],
];
export const howsIn = (list: Piece[]) => list.map((p) => ({ p, n: points(p.s, HOW) })).filter((x) => x.n > 1.5).sort((a, b) => b.n - a.n).slice(0, 14).map((x) => x.p);

// ---- All of it ----

/** The shortest way to say what happened: the headline of another paper that has most of the words of all the others. */
export function whatIn(s: Story, docs: Pick<Doc, 'title' | 'outlet' | 'url' | 'summary'>[]): Line {
  const n = new Map<string, number>();
  for (const d of docs) for (const t of new Set(tokens(d.title))) n.set(t, (n.get(t) ?? 0) + 1);
  const mine = new Set(tokens(s.headline));
  const best = docs.filter((d) => d.url !== s.sources[0]?.url).map((d) => {
    const title = tidyTitle(d.title, d.outlet), t = [...new Set(tokens(title))], w = wordCount(title);
    return { title, d, points: w < 6 || w > 17 || /[?"“”:|]|\b(live|video|watch|opinion|analysis|explained?|what we know)\b/i.test(title) ? -1 : t.reduce((x, y) => x + (n.get(y) ?? 0), 0) / Math.sqrt(t.length || 1) / docs.length - (t.filter((x) => mine.has(x)).length > t.length * 0.8 ? 0.6 : 0) };
  }).sort((a, b) => b.points - a.points)[0];
  if (best && best.points > 0 && docs.length > 2) return { text: /[.!]$/.test(best.title) ? best.title : `${best.title}.`, by: best.d.outlet, url: best.d.url };
  const first = sentences(s.summary)[0] ?? s.headline;
  return { text: wordCount(first) <= 30 ? first : `${s.headline}.`, by: s.sources[0]?.outlet, url: s.sources[0]?.url };
}
/** The best answer to "how": it speaks of this very news, and it is not what we already said. */
export function pickHow(hows: Piece[], v: Float32Array[], event: Float32Array, used: string[]): Piece | undefined {
  let best: Piece | undefined, top = 0.5;
  hows.forEach((p, i) => { if (!v[i] || used.includes(p.s) || said.test(p.s)) return; const x = alike(v[i], event); if (x > 0.93) return; const n = x + points(p.s, HOW) * 0.035 - wordCount(p.s) * 0.003; if (n > top) { top = n; best = p; } });
  return best;
}

// ---- For every story of the edition ----

const REASONS = 40, RULE = 1;
/** How many articles are read behind one story. */
const PER_STORY = (outlets: number) => (outlets > 4 ? 4 : outlets > 1 ? 2 : 1);
export interface KeptWs { at: number; n: number; rule: number; head: string; ws: Story['ws']; whys?: Line[]; /** An article did not answer in time, so it gets another try. */ again?: true }

/** Adds the five Ws, the H and the five whys. What was found is remembered until many more papers report the story. */
export async function addWs(stories: Story[], state: State, at: number, log: (s: string) => void, reader: (urls: string[], seconds: number) => Promise<Pages> = readArticles): Promise<void> {
  const kept = (state.ws ??= {}), media = new Set<string>();
  for (const list of reports.values()) for (const d of list) media.add(flat(d.outlet));
  const need = stories.map((s) => ({ s, docs: (reports.get(s.id) ?? []).slice(0, 40) })).filter(({ s, docs }) => { const k = kept[s.id]; return docs.length > 0 && !(k && !k.again && k.rule === RULE && k.head === s.headline && docs.length <= k.n * 1.5 + 1); });
  const urls = need.flatMap(({ docs }) => { const seen = new Set<string>(); return docs.filter((d) => !isPaid(d.outlet) && !seen.has(d.outlet) && !!seen.add(d.outlet)).slice(0, PER_STORY(docs.length)).map((d) => d.url); });
  const pages = await reader(urls, 120);
  const work = need.map(({ s, docs }) => {
    const wiki = s.known?.context?.find((x) => x.by === 'Wikipedia');
    const pieces = piecesOf([...docs, ...(wiki ? [{ title: '', summary: wiki.text, outlet: 'Wikipedia', url: wiki.url, published: at }] : [])], pages.read);
    const reasons = reasonsIn(pieces).sort((a, b) => b.force - a.force || a.at - b.at).slice(0, REASONS), hows = howsIn(pieces);
    return { s, docs, pieces, reasons, hows, texts: toCompare(s, pieces, reasons, hows) };
  });
  const v = await meanings(work.flatMap((w) => w.texts), log), n = { how: 0, why: 0, steps: [0, 0, 0, 0, 0, 0] };
  let i = 0;
  for (const w of work) {
    const { s, docs } = w, mine = v?.slice(i, i + w.texts.length), after = 1 + w.reasons.length * 3;
    i += w.texts.length;
    // Words that already stand on the other pages of the card get second place here.
    const shown = new Set([s.summary, ...(s.known?.context ?? []).map((x) => x.text), ...(s.known?.facts ?? []).map((x) => x.text), s.known?.why?.text ?? ''].flatMap((t) => sentences(t)));
    const whys = mine ? chain(s, w.pieces, w.reasons, [...mine.slice(0, after), ...mine.slice(after + w.hows.length)], shown) : [];
    const what = whatIn(s, docs), how = mine ? pickHow(w.hows, mine.slice(after, after + w.hows.length), mine[0], [...whys.map((x) => x.s), what.text]) : undefined;
    const who = whoIn(docs, media), where = whereIn(docs, s.countries), when = whenIn(docs) ?? `First reported on ${long(Date.parse(s.publishedAt))}`;
    kept[s.id] = { at, n: docs.length, rule: RULE, head: s.headline, ws: { ...(who ? { who: { text: who } } : {}), what, when: { text: when }, ...(where ? { where: { text: where } } : {}), ...(whys[0] ? { why: line(whys[0]) } : {}), ...(how ? { how: line(how) } : {}) }, ...(whys.length ? { whys: whys.map(line) } : {}), ...(docs.some((d) => pages.late.has(d.url)) && !kept[s.id]?.again ? { again: true as const } : {}) };
    if (how) n.how++; if (whys.length) n.why++; n.steps[whys.length]++;
    if (settings.show) log(`Whys | ${s.headline} | WHO ${who ?? '-'} | WHEN ${when} | WHERE ${where ?? '-'} | HOW ${how ? `${how.s} (${how.outlet})` : '-'} | ${whys.map((x, k) => `${k + 1}. ${x.s} (${x.outlet})`).join(' ')}`);
  }
  let given = 0;
  for (const s of stories) { const k = kept[s.id]; if (!k?.ws) continue; k.at = at; s.ws = k.ws; if (k.whys) s.whys = k.whys; given++; }
  for (const [id, k] of Object.entries(kept)) if (at - k.at > 4 * 24 * 3.6e6) delete kept[id];
  log(`Five Ws for ${given} of ${stories.length} stories, ${work.length} new. Read ${pages.read.size} free articles for them, ${pages.no.size} may not be read or show little, ${pages.late.size} did not answer. How: ${n.how}, why: ${n.why}, by number of steps: ${n.steps.join(' ')}`);
}
