import geo from '../data/geo.json';
import gazetteer from '../data/gazetteer.json';
import type { Region } from '../types';

type Country = { name: string; region: Region; lat: number; lng: number; id: string };
export const COUNTRIES = geo.countries as unknown as Record<string, Country>;
export const REGIONS: { key: Region; name: string }[] = [
  { key: 'africa', name: 'Africa' },
  { key: 'asia', name: 'Asia' },
  { key: 'middle-east', name: 'Middle East' },
  { key: 'europe', name: 'Europe' },
  { key: 'north-america', name: 'North America' },
  { key: 'south-america', name: 'South America' },
  { key: 'oceania', name: 'Australia and the Pacific' },
];
export const regionName = (r: Region) => REGIONS.find((x) => x.key === r)?.name ?? '';
/** "the United States", for the middle of a sentence. */
export const inCountry = (iso: string) => { const n = countryName(iso); return /^(United|Netherlands|Philippines|Maldives|Bahamas|Gambia|UAE|UK|US|Dominican|Central African|Comoros|Seychelles|DR Congo|Vatican)|( Islands| Republic| Territories)$/.test(n) ? `the ${n}` : n; };
export const countryName = (iso: string) => (iso === 'UN' ? 'United Nations' : COUNTRIES[iso]?.name ?? iso);
export const regionOf = (iso: string): Region | undefined => COUNTRIES[iso]?.region;
/** Territories and places that not every country recognizes. They are on the maps, but they are not among the 195 countries. */
const PLACES = new Set('AW AI AX AS BL SH BM BQ CC CK CW CX KY EH FK FO GG GI GP GL GF GU HK IM IO JE XK MO MF MP MS MQ YT NC NF NU PN PR PF RE SJ PM SX TC TK TW UM VG VI WF'.split(' '));
/** The 193 members of the United Nations, Vatican City and Palestine. */
export const isCountry = (iso: string): boolean => !!COUNTRIES[iso] && !PLACES.has(iso);
/** The maps of the news show all of them alike. A country in grey looks forgotten, and none is. */
export const EVERYWHERE = Object.keys(COUNTRIES);
/** Every country of a part of the world from A to Z, and apart from them the other places there. */
export function landsOf(r: Region): { countries: string[]; places: string[] } {
  const all = Object.keys(COUNTRIES).filter((iso) => COUNTRIES[iso].region === r).sort((a, b) => countryName(a).localeCompare(countryName(b)));
  return { countries: all.filter(isCountry), places: all.filter((iso) => !isCountry(iso)) };
}
/** The part of the world where a story happens. It has one, so it never shows up twice on a page. */
export const partOf = (s: { countries: string[] }): Region | undefined => regionOf(s.countries[0] ?? '');
export const regionsOf = (isos: string[]): Region[] => [...new Set(isos.map(regionOf).filter(Boolean) as Region[])];

const WORDS = gazetteer as Record<string, string>;
/** How many words the longest name has that starts with a word: "democratic" 5, for the Democratic Republic of the Congo. */
const LONGEST = new Map<string, number>();
for (const w of Object.keys(WORDS)) { const parts = w.split(' '); LONGEST.set(parts[0], Math.max(LONGEST.get(parts[0]) ?? 0, parts.length)); }

/** Names of countries that are also something else. `next` and `last` are the words beside them, `all` is the whole text. */
const MAYBE: Record<string, (x: { word: string; last: string; next: string; all: string; loud: boolean }) => string | undefined> = {
  chad: ({ next, loud }) => (/^(Kelly|Smith|Johnson|Kroeger|Wolf|Daybell|Reed|Michael|Hurley|Boyd|Mendes|Le|Baker|Brown|White|Lindberg|Ochocinco)\b/.test(next) || (!loud && surname(next)) ? undefined : 'TD'),
  jordan: ({ last, next, loud }) => (/^(Love|Clarkson|Thompson|Davis|Walker|Stolz|Ayew|Brown|Smith|Addison|Mailata|Larmour|Cox|Nobbs|Thomas|Neely)\b/.test(next) || /^(Vernon|Barbara|DeAndre|Eddie|Montell|Neil|Kevin|Alexis)$/.test(last) || (!loud && surname(next)) ? undefined : 'JO'),
  georgia: ({ all }) => (/\b(atlanta|savannah|augusta|macon|fulton county|kemp|ossoff|warnock|peach state|bulldogs|alabama|florida|carolina|tennessee|governor|sheriff|counties|state senat\w+|general assembly|republicans?|democrats?|trump|u\.s\.|gop|georgia (tech|state|power|southern|voters?|election board|secretary of state|supreme court|teen|high school|football|runoff))(?![\w])/i.test(all) && !/\b(tbilisi|georgian|caucasus|abkhazia|ossetia|batumi|armenia|azerbaijan|black sea|european union)\b/i.test(all) ? 'US' : 'GE'),
  guinea: () => 'GN',
  jersey: ({ word, next, loud }) => (!loud && word === 'Jersey' && !/^(City|Shore|Boys|Turnpike|Number|No|Mike|Devils)\b/.test(next) ? 'JE' : undefined),
  // Only with its accent, or it is a class reunion.
  reunion: ({ word }) => (/é/i.test(word) ? 'RE' : undefined),
  turkey: ({ next }) => (/^(dinner|sandwich|sandwiches|breast|recipes?|trot|farm|farms|farmers?|meat|leg|shoot|bacon)\b/i.test(next) ? undefined : 'TR'),
};
/** "Jordan Bardella" is a person. "Jordan Valley" and "Chad President" are not. */
const surname = (w: string) => /^[A-Z][a-z]{2,}/.test(w) && !/^(Valley|River|President|King|Queen|Prince|Crown|Prime|Minister|Army|Air|Armed|Government|Parliament|Republic|Basin|National|Foreign|Rebels|Opposition|Football|Museum|Times|News|Border|Police|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|And|Has|Says|Will|Vows|Calls|Condemns)/.test(w);

/** In these countries so much happens, and so many papers write about the rest of the world, that a text without a place can be about anything. */
const LARGE = new Set('US GB CA AU NZ IE IN PK BD CN HK TW JP KR SG MY ID PH TH VN DE FR IT ES PT NL BE CH AT SE NO DK FI PL CZ GR TR RU UA IL IR SA AE QA EG ZA NG KE GH ET MA BR MX AR CO CL VA'.split(' '));
export const isLarge = (iso: string) => LARGE.has(iso);
const HOME = /\b(minister|ministry|government|parliament\w*|lawmakers?|mps?|police|court|president|prime|council\w*|mayor|residents?|villag\w+|national|nationwide|the country|cabinet|senat\w+|districts?|provinc\w+|islands?|commissioner|magistrate|opposition|elector\w+|elections?|central bank|hospitals?|schools?|teachers?|farmers?|fishermen|citizens?|governor|customs|airport|ferry|cyclone|floods?|road|capital)\b/i;
/** The countries of a story. A small country's own paper rarely names it: "Prime minister opens new school" is about home. */
export const placesOf = (title: string, body: string, paper?: string, sure = false): string[] => {
  const found = placesIn(title, body);
  // When two papers of a large country report something and nobody abroad does, it is about home as well.
  return found.length || !paper || (LARGE.has(paper) && !sure) || !COUNTRIES[paper] || !HOME.test(`${title} ${body}`) ? found : [paper];
};

/** Countries a text talks about, most mentioned first. */
export function placesIn(title: string, body = ''): string[] {
  const score = new Map<string, number>(), all = `${title} ${body}`;
  const scan = (s: string, weight: number) => {
    const text = s.replace(/[’ʻ]/g, "'").replace(/'s\b/gi, '').match(/[\p{L}\p{M}.'-]+/gu) ?? [];
    const w = text.map((x) => x.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase());
    // In "Jordan Strikes Drug Smugglers In Syria" every word has a capital, so capitals say nothing. In "WHAT US DID" they say even less.
    const long = text.filter((x) => x.length > 3), loud = long.length > 2 && long.filter((x) => /^\p{Lu}/u.test(x)).length > long.length * 0.8, shout = long.length > 2 && long.every((x) => x === x.toUpperCase());
    for (let i = 0; i < w.length; i++) {
      let iso: string | undefined, part = 1, n = Math.min(LONGEST.get(w[i]) ?? 1, w.length - i);
      for (; n > 0; n--) {
        const name = w.slice(i, i + n).join(' ');
        iso = WORDS[name] ?? WORDS[name.replace(/[.,'-]+$/, '')];
        if (iso) break;
      }
      if (iso) i += n - 1;
      else {
        const word = w[i].replace(/[.,'-]+$/, '');
        // "US strikes on Cuba" happen in Cuba, so the other country comes first.
        if (word === 'us' && /^US\b/.test(text[i]) && !shout) { iso = 'US'; part = 0.2; }
        else iso = Object.prototype.hasOwnProperty.call(MAYBE, word) ? MAYBE[word]({ word: text[i], last: text[i - 1] ?? '', next: /[.,]$/.test(text[i]) ? '' : text[i + 1] ?? '', all, loud }) : undefined;
      }
      if (iso && iso !== '-') score.set(iso, (score.get(iso) ?? 0) + (weight * part) / (1 + i / 30));
    }
  };
  scan(title, 3);
  scan(body, 1);
  return [...score].sort((a, b) => b[1] - a[1]).map(([k]) => k).slice(0, 4);
}
