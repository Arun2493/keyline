import geo from '../data/geo.json';
import gazetteer from '../data/gazetteer.json';
import type { Region } from '../types';

type Country = { name: string; region: Region; lat: number; lng: number; id: string };
/** "constructor" is a word in a text and also a name inside every JavaScript object. These tables have only what we put in. */
const table = <T>(x: unknown) => Object.assign(Object.create(null), x) as Record<string, T>;
export const COUNTRIES = table<Country>(geo.countries);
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

const WORDS = table<string>({ ...gazetteer, korea: 'KR' });
// Some papers write "Crans Montana" and "Emilia Romagna", and Montana alone is somewhere else.
for (const [k, iso] of Object.entries(gazetteer as Record<string, string>)) if (/\p{L}{4,}-\p{L}{4,}/u.test(k)) WORDS[k.replace(/-/g, ' ')] ??= iso;
/** How many words the longest name has that starts with a word: "democratic" 5, for the Democratic Republic of the Congo. */
const LONGEST = new Map<string, number>();
for (const w of Object.keys(WORDS)) { const parts = w.split(' '); LONGEST.set(parts[0], Math.max(LONGEST.get(parts[0]) ?? 0, parts.length)); }

/** Names of countries that are also something else. `next` and `last` are the words beside them, `all` is the whole text. */
const MAYBE: Record<string, (x: { word: string; last: string; next: string; all: string; loud: boolean }) => string | undefined> = {
  birmingham: ({ all }) => (/\b(?:Alabama|Ala\.|UAB)/.test(all) ? 'US' : 'GB'),
  newcastle: ({ all }) => (/\b(?:NSW|New South Wales|Australian?|Newcastle Jets|Newcastle Knights|Queensland)\b/.test(all) ? 'AU' : /\b(?:KwaZulu|South African?)\b/.test(all) ? 'ZA' : 'GB'),
  // "At Cambridge University" says who found it out. "In Cambridge" says where it happened.
  cambridge: ({ all, last, next }) => (!BEFORE_TOWN.test(last) && !/^(?:police|man|woman|residents?|hospital)/i.test(next) ? undefined : /\b(?:Massachusetts|Mass\.|MIT|Harvard)\b/.test(all) ? 'US' : /\bOntario\b/.test(all) ? 'CA' : 'GB'),
  oxford: ({ all, last, next }) => (!BEFORE_TOWN.test(last) && !/^(?:police|man|woman|residents?|hospital)/i.test(next) ? undefined : /\b(?:Mississippi|Ole Miss)\b/.test(all) ? 'US' : 'GB'),
  cleveland: ({ last, next, all }) => (/\bCleveland Police\b|\b(?:Middlesbrough|Hartlepool|Teesside|Redcar)\b/.test(all) ? 'GB' : /\b(?:Ohio|Browns|Cavaliers|Cavs|Guardians)\b/.test(all) || BEFORE_TOWN.test(last) || AFTER_TOWN.test(next) ? 'US' : undefined),
  halifax: ({ all }) => (/\b(?:bank|lender|house prices?|mortgages?|Yorkshire|Calderdale|England)\b/i.test(all) ? 'GB' : 'CA'),
  windsor: ({ all }) => (/\b(?:Ontario|Detroit|Canad\w+)\b/.test(all) ? 'CA' : /\b(?:Castle|Queen|King|Prince|Berkshire|England)\b/.test(all) ? 'GB' : undefined),
  surrey: ({ all }) => (/\bB\.?C\.|\b(?:British Columbia|Vancouver|RCMP|Canad\w+)\b/.test(all) ? 'CA' : 'GB'),
  punjab: ({ all }) => (/\b(?:Pakistan\w*|Lahore|Maryam|Rawalpindi|Multan|Faisalabad|Islamabad|Sheikhupura|Sialkot|Gujranwala|PKR|PML|PTI)\b/.test(all) ? 'PK' : /\b(?:India\w*|Chandigarh|Amritsar|Ludhiana|Jalandhar|Patiala|Bhagwant|AAP|BJP|Delhi|Haryana|Sikhs?|Akali|Punjab Kings)\b/.test(all) ? 'IN' : undefined),
  portland: ({ last, next, all }) => (/\b(?:Jamaica\w*|Port Antonio|Buff Bay)\b/.test(all) ? 'JM' : /^(?:cement|stone)/i.test(next) ? undefined : /\b(?:Oregon|Maine|Trail Blazers|Timbers)\b/.test(all) || BEFORE_TOWN.test(last) || AFTER_TOWN.test(next) ? 'US' : undefined),
  pamplona: ({ all }) => (/\b(?:Colombian?|ELN)\b/.test(all) ? 'CO' : 'ES'),
  chad: ({ next, loud }) => (/^(Kelly|Smith|Johnson|Kroeger|Wolf|Daybell|Reed|Michael|Hurley|Boyd|Mendes|Le|Baker|Brown|White|Lindberg|Ochocinco)\b/.test(next) || (!loud && surname(next)) ? undefined : 'TD'),
  jordan: ({ last, next, loud }) => (/^(Love|Clarkson|Thompson|Davis|Walker|Stolz|Ayew|Brown|Smith|Addison|Mailata|Larmour|Cox|Nobbs|Thomas|Neely)\b/.test(next) || /^(Vernon|Barbara|DeAndre|Eddie|Montell|Neil|Kevin|Alexis)$/.test(last) || (!loud && surname(next)) ? undefined : 'JO'),
  georgia: ({ all }) => (/\b(state of georgia|ocmulgee|national parks?|atlanta|savannah|augusta|macon|fulton county|kemp|ossoff|warnock|peach state|bulldogs|alabama|florida|carolina|tennessee|governor|sheriff|counties|state senat\w+|general assembly|republicans?|democrats?|trump|u\.s\.|gop|georgia (tech|state|power|southern|voters?|election board|secretary of state|supreme court|teen|high school|football|runoff))(?![\w])/i.test(all) && !/\b(tbilisi|georgian|turkey|t[uü]rkiye|turkish|erzurum|trabzon|kutaisi|russian?|ukraine|caucasus|abkhazia|ossetia|batumi|armenia|azerbaijan|black sea|european union)\b/i.test(all) ? 'US' : 'GE'),
  guinea: () => 'GN',
  // In Malay "lima" is the number five, and it stands in the names of many streets.
  lima: ({ word, last, all }) => (!/^L/.test(word) || /^(?:Jalan|Lorong|Paku|Susur|Tanjung|Taman|Kampung|Kampong|Pulau|Batu|Raya|Dua|Tiga|Empat|Puluh|Belas|Seksyen|Bandar|Balai)$/i.test(last) || /\b(?:Butterworth|Penang|Malaysian?s?|Kuala|Johor|Selangor|Perak|Kedah|ringgit|RM\d+|Jakarta|Indonesian?s?|rupiah|Brunei)\b/i.test(all) ? undefined : 'PE'),
  korea: ({ all }) => (/\b(north korean?|pyongyang|kim jong|dprk)\b/i.test(all) && !/\b(seoul|south korean?)\b/i.test(all) ? 'KP' : 'KR'),
  jersey: ({ word, next, loud }) => (!loud && word === 'Jersey' && !/^(City|Shore|Boys|Turnpike|Number|No|Mike|Devils)\b/.test(next) ? 'JE' : undefined),
  // Only with its accent, or it is a class reunion.
  reunion: ({ word }) => (/é/i.test(word) ? 'RE' : undefined),
  turkey: ({ next }) => (/^(dinner|sandwich|sandwiches|breast|recipes?|trot|farm|farms|farmers?|meat|leg|shoot|bacon)\b/i.test(next) ? undefined : 'TR'),
};
/** Towns whose names are also names of people or words: "in Phoenix" and "Phoenix police" are in America, "Princess Charlotte" and "a nice day" are not in Charlotte or Nice. */
const DOUBT: Record<string, string> = table<string>(Object.fromEntries(Object.entries({
  US: 'phoenix austin charlotte orlando columbus buffalo brooklyn queens savannah madison aurora arlington syracuse lansing dayton aspen boulder napa', GB: 'kent devon norfolk suffolk stirling hull derby york lancaster bolton preston blackburn dudley slough torquay',
  FR: 'nice tours angers nancy brest cannes lourdes versailles', DE: 'essen cologne munster', IT: 'florence como', IE: 'cork limerick kerry mayo clare', PT: 'faro', GR: 'rhodes kos', AU: 'darwin', CA: 'regina', JP: 'kobe kawasaki nara', ID: 'java flores', NG: 'jos', BR: 'salvador santos natal', RU: 'samara perm', MX: 'chihuahua guerrero tabasco', EG: 'alexandria', HR: 'split pula', TR: 'van bursa', PS: 'bethlehem jericho', AR: 'patagonia', CO: 'buenaventura', UA: 'chernobyl chornobyl', IL: 'nazareth', RS: 'nis', IN: 'puri', ML: 'gao', PE: 'trujillo', BF: 'djibo', JM: 'clarendon',
}).flatMap(([iso, l]) => l.split(' ').map((w) => [w, iso]))));
const BEFORE_TOWN = /^(?:in|near|outside|around|downtown|central|greater|across)$/i, AFTER_TOWN = /^(?:police|mayor|man|woman|teen|teenager|couple|shooting|stabbing|airport|fire|county|zoo|hospital|university|council|sheriff|residents?|suburb|area|metro)[.,]?$/i;
/** Nathan Lyon, Tom Holland and Mark Cuban are people. The first name in front of them says so. */
const FAMILY = new Set('butterworth bergen leeds sheffield lyon london berlin houston washington holland ireland england france cuban cuba german lima dallas israel paris milan santiago valencia cordoba medina french english irish brazil perth malta'.split(' '));
export const GIVEN = new Set('jez candice candace aaron adam adriana alan albert alessandra alex alexander amanda amy anatole andrea andrew angela anna anthony ashley barbara ben benjamin bill billy bob booker brandon brenda brian bruce carl carol charles chris christian christina christopher cynthia daniel david dawn deborah denis dennis denzel diane domingo donald donna douglas edward elizabeth emily emma eric ethan eugene evelyn frank fred gary george gerald gina greg gregory harold harry heather helen henry irving isaiah jack jacob james janet jason jeff jennifer jeremy jerry jessica jim joan joe john johnny jon jonathan jose joseph joshua joyce judith julie justin kamasi karen katherine kathleen kathy keith kelly kenneth kerry kevin kimberly kyle larry laura lauren lawrence linda lisa luke maria mark martha mary matt matthew megan melissa michael michelle mike nathan nicholas nicole olivia pamela patricia patrick paul peter philip phil rachel ralph randy raymond rebecca richard robert rod roger ronald roy ryan sam samantha samuel sandra sarah scott sean sharon shirley simon stephanie stephen steve steven susan theo thomas tim timothy todd tom tyler vincent walter whitney william zachary'.split(' '));
/** And in "Israel Adesanya" or "Sydney Sweeney" the first name is the place. */
const FIRST: Record<string, RegExp> = Object.assign(Object.create(null), { memphis: /^Depay\b/, bari: /^Weiss\b/, aden: /^(?:Duale|Durde|Ridgeway)\b/, cavan: /^(?:Biggio|Sullivan)\b/, samar: /^\p{Lu}\p{Ll}/u, darlington: /^(?:Nagbe|Raceway)\b/, chelsea: /^(?!)/, israel: /^(Adesanya|Folau|Keyes|Broussard)\b/, sydney: /^(Sweeney|McLaughlin|Pollack|Chandler|Lemmon)/, santiago: /^(Gim[eé]nez|Abascal|Pe[ñn]a|Caputo|Solari|Ca[ñn]izares|Lange|Espinal)\b/, milan: /^(Kundera|Lucic|Momcilovic|[ŠS]kriniar|Baro[sš])\b/, india: /^(Walton|Arie|Royale|Willoughby)\b/, kenya: /^(Moore|Barris)\b/, cairo: /^Santos\b/, ireland: /^Baldwin\b/, dallas: /^(Goedert|Turner|Jenkins)\b/, austin: /^Butler\b/, vienna: /^Teng\b/ });
/** "Jordan Bardella" is a person. "Jordan Valley" and "Chad President" are not. */
const surname = (w: string) => /^[A-Z][a-z]{2,}/.test(w) && !/^(Valley|River|President|King|Queen|Prince|Crown|Prime|Minister|Army|Air|Armed|Government|Parliament|Republic|Basin|National|Foreign|Rebels|Opposition|Football|Museum|Times|News|Border|Police|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|And|Has|Says|Will|Vows|Calls|Condemns)/.test(w);

/** In these countries so much happens, and so many papers write about the rest of the world, that a text without a place can be about anything. */
const LARGE = new Set('US GB CA AU NZ IE IN PK BD CN HK TW JP KR SG MY ID PH TH VN DE FR IT ES PT NL BE CH AT SE NO DK FI PL CZ GR TR RU UA IL IR SA AE QA EG ZA NG KE GH ET MA BR MX AR CO CL VA'.split(' '));
export const isLarge = (iso: string) => LARGE.has(iso);
const HOME = /\b(minister|ministry|government|parliament\w*|lawmakers?|mps?|police|court|president|prime|council\w*|mayor|residents?|villag\w+|national|nationwide|the country|cabinet|senat\w+|districts?|provinc\w+|islands?|commissioner|magistrate|opposition|elector\w+|elections?|central bank|hospitals?|schools?|teachers?|farmers?|fishermen|citizens?|governor|customs|airport|ferry|cyclone|floods?|road|capital)\b/i;
/** The countries of a story. A small country's own paper rarely names it: "Prime minister opens new school" is about home. */
const AT_HOME = /\b(?:in|across|around|throughout|into|of) the country\b|\bthe country['’]s\b|\bnationwide\b/i, WORLDWIDE = new Set('US GB QA DE FR AE SG HK CH'.split(' '));
/** Papers from here write about the whole world, and do not always say where. */
export const isWorldwide = (iso: string | undefined) => !iso || WORLDWIDE.has(iso);
export const placesOf = (title: string, body: string, paper?: string, sure = false): string[] => {
  const found = placesIn(title, body);
  // When two papers of a large country report something and nobody abroad does, it is about home as well.
  // "There were almost no cases in the country": a paper from Dhaka means its own. Those that write for the whole world say which one.
  const own = sure || (AT_HOME.test(`${title} ${body}`) && !WORLDWIDE.has(paper ?? ''));
  return found.length || !paper || (LARGE.has(paper) && !own) || !COUNTRIES[paper] || !HOME.test(`${title} ${body}`) ? found : [paper];
};

const bare = (x: string) => x.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
/** "The Ukraine-Russia ceasefire" and "a Santo Domingo-Havana flight" name two places. "Guinea-Bissau" is one. */
const untie = (x: string): string[] => { if (!/\p{L}-\p{Lu}/u.test(x) || WORDS[bare(x)] !== undefined) return [x]; const p = x.split('-'); return p.every((y) => /^\p{Lu}/u.test(y)) && p.some((y) => WORDS[bare(y)] || y === 'US') ? p : [x]; };

/** Countries a text talks about, most mentioned first. */
export function placesIn(title: string, body = ''): string[] {
  // The office that measures an earthquake or a storm is not where it happens.
  [title, body] = [title, body].map((t) => t.replace(/\b(?:the )?(?:U\.?S\.?|United States|American) (?:Geological Survey|National Hurricane Cent(?:er|re))\b|\bUSGS\b/gi, ' '));
  const score = new Map<string, number>(), all = `${title} ${body}`;
  // Who is named in full once is meant by the last name alone as well: "Lyon has 562 wickets". The town of Lyon has none.
  const people = new Set<string>(), words = all.normalize('NFD').replace(/\p{M}/gu, '').match(/[\p{L}'-]+/gu) ?? [];
  words.forEach((x, i) => { const w = x.toLowerCase().replace(/'s$/, ''); if (FAMILY.has(w) && (GIVEN.has((words[i - 1] ?? '').toLowerCase()) || (w === 'lyon' && /\b(spinner|wickets?|Ashes|Test (series|squad|match))\b/.test(all)))) people.add(w); });
  const scan = (s: string, weight: number) => {
    const text = (s.replace(/[’ʻ]/g, "'").replace(/'s\b/gi, '').match(/[\p{L}\p{M}.'-]+/gu) ?? []).flatMap(untie);
    const w = text.map((x) => x.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase());
    // In "Jordan Strikes Drug Smugglers In Syria" every word has a capital, so capitals say nothing. In "WHAT US DID" they say even less.
    const long = text.filter((x) => x.length > 3), loud = long.length > 2 && long.filter((x) => /^\p{Lu}/u.test(x)).length > long.length * 0.8, shout = long.length > 2 && long.every((x) => x === x.toUpperCase());
    for (let i = 0; i < w.length; i++) {
      let iso: string | undefined, part = 1, n = Math.min(LONGEST.get(w[i]) ?? 1, w.length - i);
      for (; n > 0; n--) {
        const name = w.slice(i, i + n).join(' ');
        // "Namibians" and "Israelis" are from there as well.
        iso = WORDS[name] ?? WORDS[name.replace(/[.,'-]+$/, '')] ?? (n === 1 && /(?:ans|is)[.,'-]*$/.test(name) ? WORDS[name.replace(/s[.,'-]*$/, '')] : undefined);
        if (iso) break;
      }
      // Not a place but somebody with its name. Then the word counts for nothing.
      const one = w[i].replace(/[.,'-]+$/, '');
      if (iso && n === 1 && ((FAMILY.has(one) && /^\p{Lu}/u.test(text[i]) && (GIVEN.has(w[i - 1] ?? '') || people.has(one))) || (one === w[i] && FIRST[one]?.test(text[i + 1] ?? '')))) continue;
      // "Two South Koreans released from detention in Cambodia": there it happened. "In Washington" mostly means a government.
      const there = /^(?:in|near|inside|across)$/i.test(text[i - 1] ?? '') && !/^(?:washington|beijing|moscow|brussels|geneva|new|trump)\b/.test(w[i]) ? 1.6 : 1;
      if (iso) i += n - 1;
      else {
        const word = w[i].replace(/[.,'-]+$/, '');
        // "US strikes on Cuba" happen in Cuba, so the other country comes first.
        if (word === 'us' && /^US\b/.test(text[i]) && !shout) { iso = 'US'; part = 0.2; }
        else if (word === 'nz' && /^NZ\b/.test(text[i])) iso = 'NZ';
        else iso = Object.prototype.hasOwnProperty.call(MAYBE, word) ? MAYBE[word]({ word: text[i], last: text[i - 1] ?? '', next: /[.,]$/.test(text[i]) ? '' : text[i + 1] ?? '', all, loud }) : DOUBT[word] && /^\p{Lu}/u.test(text[i]) && !shout && (BEFORE_TOWN.test(text[i - 1] ?? '') || (!/[.,]$/.test(text[i]) && AFTER_TOWN.test(text[i + 1] ?? ''))) ? DOUBT[word] : undefined;
      }
      if (iso && iso !== '-') score.set(iso, (score.get(iso) ?? 0) + (weight * part * there) / (1 + i / 30));
    }
  };
  scan(title, 3);
  scan(body, 1);
  return [...score].sort((a, b) => b[1] - a[1]).map(([k]) => k).slice(0, 4);
}
