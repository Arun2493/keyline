import nlp from 'compromise';
import places from '../../src/data/places.json';
import { Doc, tokens } from '../../src/lib/cluster';
import { BEFORE, clashes, elsewhere, LEANING, ofMine, points, sameThing, SIGNPOST, unlabelled, untied, whole } from '../../src/lib/explain';
import { countryName, placesIn } from '../../src/lib/geo';
import { isPaid } from '../../src/lib/paid';
import { noPlace, readable, sentences, tidyTitle, withStops, wordCount } from '../../src/lib/text';
import { reports } from '../../src/lib/compose';
import type { Line, Story } from '../../src/types';
import { Pages, readArticles } from './article';
import { deeperIn, dropStrangers, fitKey, PAGE, pickDeeper, textsOf, withDeeper } from './deeper';
import { alike, meanings } from './meaning';
import { settings } from './settings';
import type { State } from './state';

/**
 * Who, what, when, where, why and how, and then the five whys: why it happened, why that, and so on towards the root.
 * Without a writer all of it comes from the reports themselves. Names, days and places are what most papers agree on; reasons are
 * whole sentences with the name of their paper. What no report says is left open, because a guessed reason would be worse than none.
 */
export interface Piece { s: string; outlet: string; url: string; published: number; at: number; /** It tells what came before. */ old?: boolean; /** The paper itself put a small headline in front of it that says what it is. */ sign?: 'why' | 'before' | 'facts' }

/** "... rise in energy bills Energy price cap expected to fall" are two headlines without a full stop between them: one word stands in it twice, once with a capital. */
const OFFICE = /^(?:President|Prime|Minister|Party|Government|State|Council|Parliament|Court|Church|Union|City|Police|Army|King|Queen|Prince|Princess|Pope|Chief|Governor|Mayor|Senate|Congress|Ministry|Department|Committee|Commission|Board|Bank|University|School|Federal|North|South|East|West|Northern|Southern|Eastern|Western)$/;
/** "… expert warn At first glance, …": a word that only begins a sentence stands in the middle of this one. */
const STUCK = /\p{Ll}{2,} (?:The|He|She|They|It|But|This|These|Those|There|When|While|After|Before|If|As|We|You|Our|His|Her|Their|Its|According|Meanwhile|However|At|In|On|For|From|With) \p{Ll}{2,}/u;
/** "Trump considers options Mr Trump is considering …": what stands in front of the second name is a small headline. */
const HEADED = /^(?:\S+ ){0,6}?(\p{Lu}[\p{L}'’-]+)(?: \S+){1,7} (?<!\b(?:when|that|as|and|but|because|if|after|before|while|said|says|which|where|of|to|by|for|with|from|than) )(?=(?:Mr|Mrs|Ms|Dr) \1 (?:is|was|has|had|said|told|will|would|also|did|does|could|may|might|can|says|wants|plans|believes|added|\p{Ll}+ed)\b)/u;
const glued = (s: string) => STUCK.test(s) || [...s.matchAll(/(?<=\p{Ll}{3}) (\p{Lu}\p{Ll}{2,}) (?=\p{Ll})/gu)].some((m) => !OFFICE.test(m[1]) && new RegExp(`(?<![\\p{L}'’-])${m[1].toLowerCase()}(?![\\p{L}'’-])`, 'u').test(s));
/** All whole sentences of the reports on a story, each one once. */
export function piecesOf(docs: Pick<Doc, 'title' | 'summary' | 'outlet' | 'url' | 'published'>[], more: Map<string, string[]> = new Map()): Piece[] {
  const seen = new Set<string>(), out: Piece[] = [];
  for (const d of docs) {
    let at = 0;
    for (const text of [d.summary, ...(more.get(d.url) ?? []).map(readable)]) for (const x of sentences(withStops(noPlace(text)))) {
      const raw = noPlace(x).replace(/^[•●▪■►–—*-]+\s*/, '').trim(), post = SIGNPOST.exec(raw)?.[0], sign = !post ? undefined : /matters|big picture|stake|bottom line|what it means/i.test(post) ? 'why' as const : /catch up|flashback|context|background/i.test(post) ? 'before' as const : /numbers|key fact/i.test(post) ? 'facts' as const : undefined;
      const s = untied(unlabelled(post ? raw.slice(post.length) : raw)).replace(HEADED, ''), key = s.toLowerCase().replace(/[^\p{L}\d]/gu, '').slice(0, 90);
      if (!whole(s) || seen.has(key) || PAGE.test(s) || glued(s)) { at++; continue; }
      seen.add(key);
      out.push({ s, outlet: d.outlet, url: d.url, published: d.published, at: at++, ...(sign ? { sign } : {}) });
    }
  }
  return out;
}

// ---- Who ----

const LAND = '(?:US|U\\.S\\.|UK|U\\.K\\.|UN|U\\.N\\.|EU|(?:(?:North|South|Sri|Costa|Puerto|Sierra|Saudi)\\s+)?\\p{Lu}\\p{Ll}{2,}(?:an|ian|ese|ish|ch|ic|eli|aqi|ani|udi|emi|ati|aiti|ab))';
const RANK = '(?:[Ff]ormer|[Aa]cting|[Dd]eputy|[Vv]ice|[Pp]rime|[Ff]oreign|[Dd]efen[cs]e|[Ii]nterior|[Ff]inance|[Jj]ustice|[Hh]ealth|[Ee]nergy|[Ee]nvironment|[Tt]rade|[Cc]rown|[Ss]upreme|[Oo]pposition|[Mm]ilitary|[Aa]rmy|[Pp]olice|[Cc]oalition|[Rr]ebel|[Pp]arty|[Hh]ouse|[Cc]hief|[Ee]xecutive|[Aa]ttorney|[Ii]nterim|[Oo]utgoing|[Ii]ncoming)';
const POST = '(?:[Pp]resident|[Mm]inister|[Ss]ecretary(?: of (?:State|Defense|War)|[- ][Gg]eneral)?|[Gg]eneral|[Kk]ing|[Qq]ueen|[Pp]rince(?:ss)?|[Ll]eader|[Cc]hief|[Gg]overnor|[Mm]ayor|[Ss]enator|[Cc]hancellor|[Pp]ope|[Jj]udge|[Jj]ustice|[Ss]peaker|[Cc]oach|[Cc]aptain|[Mm]anager|[Ss]triker|[Ss]inger|[Aa]ctor|[Aa]ctress|[Dd]irector|[Ss]pokes(?:man|woman|person)|CEO|[Bb]illionaire|[Cc]ommander|[Aa]mbassador|[Pp]rosecutor|[Oo]fficer|[Aa]yatollah)';
const NAME = "\\p{Lu}[\\p{L}\\p{M}'’.-]+(?:\\s+(?:(?:bin|bint|al|de|da|do|dos|das|del|la|las|los|le|di|du|van|von|der|den|ter|el|ben|ibn|abu)\\s+)*\\p{Lu}[\\p{L}\\p{M}'’.-]+){0,3}";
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

/** "Luca de Meo, chief executive of Kering" and "Endrick, 20". */
const APPOSED = new RegExp(`(${NAME}),\\s+(?:the\\s+|a\\s+|an\\s+)?((?:[\\p{L}’'-]+\\s+){0,3}?(?:${POST}|chief executive|co-founder|founder|chair(?:man|woman)?))\\b`, 'gu');
const SPEAKS = '(?:said|says|told|tells|added|wrote|writes|announced|warned|argued|explained|tweeted|insisted|admitted|denied|vowed|urged|died|was born|scored|won|resigned)';
const GROUP_END = /\b(Party|Council|Committee|Commission|Ministry|Department|Authority|Agency|Association|Union|Federation|League|Forces?|Army|Navy|Guard|Police|Court|Parliament|Assembly|Senate|Congress|Bank|Group|Company|Corporation|Corp|Inc|Airlines?|Airways|Foundation|Institute|Organi[sz]ation|Movement|Front|Coalition|Board|Bureau|Administration|Government|Crescent|Cross)$/;
/** Things, plans and laws that no one could call a "who". */
const NOBODY = /\b(Santa Claus|Santa|Fireworks?|System|Programme|Program|Platform|Project|Plan|Law|Code|Gazette|Throne|Place|Conference|Summit|Festival|Cup|Slam|Tour|Show|Series|Film|Album|Awards?|Honou?rs?|Conditions|Extension|Corridor|Development|Affairs|Resources|Benefits?|Tax|Allowance|Wallet|Agenda|Economy|Technology|Transformation|Partnership|Biosphere|Building|Station|Theatre|Museum|Market|Mandarin|English|Greek|War|Crisis|Storm|Hurricane|Typhoon|Cyclone|El Ni[ñn]o|La Ni[ñn]a|Artemis|Virgin|Press|Media|Unit|Act|Bill|Mark|Parade|GDP|CPI|FDI|AI|HBO|Potter|Division|Mounds|Monument|Canyon|Forest|Europe|Africa|Asia|Buddhist|Catholic|Muslim|Christian|Jewish|Islamic|Democratic|Republican|National|Federal|Chairman|MS)\b|^\S*(ism|ness|tion|ment|ity|ics|ance|ence)$/;
/** Whoever does something in a headline without a name: "Al Jazeera cameraman", "Kering CEO", "Rwanda's youth". */
const FOLK = /\b(groups?|organi[sz]ations?|charit(?:y|ies)|regulators?|watchdog|insurers?|airlines?|banks?|compan(?:y|ies)|man|woman|men|women|boys?|girls?|teen(?:ager)?s?|youths?|child(?:ren)?|babies|baby|people|students?|pupils|teachers?|police|officers?|troops|soldiers?|officials?|governments?|ministers?|ministry|presidents?|premier|leaders?|king|queen|princes?|princess|judges?|court|lawmakers?|MPs?|parliament|party|parties|workers?|unions?|farmers?|miners?|migrants?|refugees|residents|villagers|protesters|survivors|families|doctors?|nurses?|patients?|scientists?|researchers?|astronomers|experts?|analysts?|economists|investors|traders|voters?|democrats|republicans|activists?|journalists?|reporters?|cameram[ae]n|photographer|author|writer|poet|singer|rapper|actor|actress|star|coach|captain|striker|midfielder|goalkeeper|players?|team|club|fans|tourists?|travellers?|travelers?|passengers|pilots?|drivers?|captain|crew|sailors?|fishermen|hackers?|gunm[ae]n|attackers?|suspects?|militants?|rebels?|insurgents|jihadists|militia|army|military|navy|coalition|forces|authorities|bishops?|archbishop|priests?|cardinal|pope|imam|monks?|billionaires?|businessman|businesswoman|entrepreneurs?|CEO|boss|chief|director|governor|mayor|senators?|ambassador|envoy|diplomats?|spokesman|spokeswoman|commissioner|prosecutors?|lawyers?|employees|staff|customers|users|shoppers|sellers|millers|parents|mothers?|fathers?|sons?|daughters?|brothers?|sisters?|widow|husband|wife|couple|twins|victims?|campaigners?|critics|minorit(?:y|ies)|Arabs|Christians|Muslims|Jews|Palestinians?|Israelis?|Ukrainians?|Russians?|Koreans?|Americans?|Haitians?|Kenyans?|Nigerians?)$/i;
const FULL: Record<string, string> = Object.assign(Object.create(null), { trump: 'Donald Trump', biden: 'Joe Biden', vance: 'JD Vance', rubio: 'Marco Rubio', putin: 'Vladimir Putin', zelensky: 'Volodymyr Zelensky', zelenskyy: 'Volodymyr Zelensky', xi: 'Xi Jinping', modi: 'Narendra Modi', netanyahu: 'Benjamin Netanyahu', erdogan: 'Recep Tayyip Erdoğan', macron: 'Emmanuel Macron', merz: 'Friedrich Merz', starmer: 'Keir Starmer', milei: 'Javier Milei', lula: 'Luiz Inácio Lula da Silva', musk: 'Elon Musk', messi: 'Lionel Messi', ronaldo: 'Cristiano Ronaldo', hasina: 'Sheikh Hasina' });
/** A name that ran on into the next sentence ends at the full stop, and "Dr" is no part of it. */
const cleanName = (t: string) => t.replace(/[:;,].*$/, '').replace(/^Kim Jong$/, 'Kim Jong Un').replace(/(?<!\b(?:\p{Lu}|Jr|Sr|St|Mt|Dr))\.\s.*$/u, '').replace(/['’]s?$/, '').replace(/[.,-]+$/, '').replace(/^(?:Dr|Mr|Mrs|Ms|Sir|Dame|Lady|Lord|Sheikh|Prof(?:essor)?)\.?\s+(?=\p{Lu}[^\s]*\s)/u, '').replace(/^(?:Mr|Mrs|Ms)\.?\s+/, '').trim();
const isPerson = (full: string, text: string) => full.includes(' ') && !THING.test(full) && !GROUP_END.test(full) && !NOBODY.test(full) && !/\d/.test(full) && (nlp(full).people().found || nlp(full.split(' ')[0]).has('#FirstName') || new RegExp(`${full.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')},? ${SPEAKS}\\b`).test(text));

interface Name { full: string; docs: Set<number>; roles: Map<string, number>; forms: Map<string, number> }
/** Everybody whom the reports name in full, by their last name. */
function namesIn(docs: Pick<Doc, 'title' | 'summary' | 'outlet'>[], media: Set<string>, headline: string): Map<string, Name> {
  const by = new Map<string, Name>(), all = docs.map((d) => d.summary.slice(0, 1600)).join(' '), inHead = new Set((headline.match(/\p{Lu}[\p{L}\p{M}-]+/gu) ?? []).map(flat));
  const add = (raw: string, i: number, role?: string) => {
    const full = cleanName(cleanName(raw).replace(POSTS, '')).replace(/\s\p{Lu}\.(?=\s)/u, ''), parts = full.split(/\s+/), key = flat(/^[IVX]+$|^(Jr|Sr)$/.test(parts[parts.length - 1]) && parts.length > 1 ? parts[parts.length - 2] : parts[parts.length - 1]);
    if (full.length < 4 || key.length < 2 || NO_NAME.test(full) || /^St\.? /.test(full) || media.has(flat(full)) || /-(made|led|based|backed|occupied|administered|controlled|held|ruled|run|born|charged)\b/i.test(full) || /['’]s\s/.test(full) || (placesIn(full).length && !LEADER.test(full))) return;
    const thing = THING.test(full) || GROUP_END.test(full) || NOBODY.test(full);
    if (thing || !(role || isPerson(full, all) || (inHead.has(key) && full.includes(' ')))) return;
    const x = by.get(key) ?? { full, docs: new Set<number>(), roles: new Map<string, number>(), forms: new Map<string, number>() };
    // The way most reports write the name, and a full name before a last name alone.
    if (parts.length > 1 && parts.length < 6) x.forms.set(full, (x.forms.get(full) ?? 0) + (bareText(full) !== full ? 3 : 1));
    x.full = [...x.forms].sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)[0]?.[0] ?? FULL[key] ?? x.full;
    x.docs.add(i);
    if (role) x.roles.set(role, (x.roles.get(role) ?? 0) + 1);
    by.set(key, x);
  };
  docs.forEach((d, i) => {
    const text = d.summary.slice(0, 1600);
    for (const m of text.matchAll(TITLED)) add(m[2], i, m[1].replace(/U\.S\./, 'US').replace(/U\.K\./, 'UK').replace(/U\.N\./, 'UN'));
    for (const m of text.matchAll(APPOSED)) if (m[1].includes(' ') && !/^(with|and|but|as|who|whose|when|while|after|before|to|from|for|in|on|at|by|said|says|told|of|or|then|where)\b/i.test(m[2])) add(m[1], i, m[2].replace(/^\p{Ll}/u, (c) => c.toUpperCase()));
    for (const m of text.matchAll(PERSON)) if (m[1].includes(' ')) add(m[1], i);
    for (const p of nlp(d.title).people().out('array') as string[]) if (/^\p{Lu}[^\s]+\s\p{Lu}/u.test(p)) add(p, i);
  });
  return by;
}
/** "Leader Chuck Schumer" does not say of what. */
const VAGUE = /^(leader|chief|executive|director|secretary|founder|star|general|chair(man|woman)?|party leader|former|minister|spokes(man|woman|person))$/i;
const withRole = (x: Name) => { const role = [...x.roles].filter(([r]) => !VAGUE.test(r)).sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)[0]?.[0]; return role && !flat(x.full).includes(flat(role)) ? `${role.replace(/^\p{Ll}/u, (c) => c.toUpperCase())} ${x.full}` : x.full; };
/** "President Diaz" beside "Cuban President Miguel Díaz-Canel": all of the name stands in the other one. */
const sameOne = (long: string, short: string) => { const office = new RegExp(`^(?:${RANK}|${POST}|${LAND})$`, 'u'), names = short.split(/\s+/).filter((w) => !office.test(w) && flat(w).length > 2).map(flat), all = long.split(/\s+/).map(flat); return names.length > 0 && names.every((w) => all.some((x) => x.startsWith(w))); };
const THE = /^(UN|EU|Kremlin|Pentagon|White House|Supreme Court|Security Council|Fed|Federal Reserve|European Commission|World Bank|Red Cross|Taliban|Senate|Houthis?)$/;

/** "Trump", "Auckland" and "Real Madrid" lead to a country as well, but they are none. */
const isLand = (t: string) => { const iso = placesIn(t)[0], a = flat(t), b = iso ? flat(countryName(iso)) : ''; return !!iso && (b.startsWith(a) || a.startsWith(b) || /^(america|britain|turkey|turkiye|holland|uae|bosnia|burma|congo|drc|dr congo|ivory coast|cape verde|swaziland|vatican|saudi|czech republic|north korea|south korea|east timor)$/.test(a)); };
/** The name of a country and nothing else: "Libya", and not "Libyan Red Crescent". */
const named1 = (t: string) => { const iso = placesIn(t)[0], a = flat(t), b = iso ? flat(countryName(iso)) : ''; return !!iso && !/'s?$/.test(t) && (a === b || (b.startsWith(`${a} `) && a.length > 4 && !/(an|ese|ish)$/.test(a)) || (isLand(t) && !b.startsWith(a) && !a.startsWith(b)) || /^(US|UK|UAE|U\.S\.|U\.K\.|DRC)$/.test(t)); };
/**
 * Who the news is about: those whom the headline names, with their full names and offices from the reports.
 * When it names nobody, whoever acts in it, or how many people the reports speak of. A name from somewhere in the text would only mislead.
 */
export function whoIn(docs: Pick<Doc, 'title' | 'summary' | 'outlet'>[], media: Set<string>, headline = docs[0]?.title ?? ''): string | undefined {
  const names = namesIn(docs, media, headline), all = docs.map((d) => d.summary.slice(0, 1200)).join(' ');
  const has = (w: string, before = '[\\p{Ll}\\d,’\')] ') => new RegExp(`${before}${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\d])`, 'u').test(all);
  let head = headline.replace(/[‘’]/g, "'").replace(/[“”"]/g, '').replace(/\s+/g, ' ');
  const long = head.match(/[\p{L}]{4,}/gu) ?? [];
  // Where every word has a capital, only those keep it that have one in the middle of a sentence as well.
  if (long.length > 2 && long.filter((x) => /^\p{Lu}/u.test(x)).length > long.length * 0.8) head = head.split(' ').map((w, i) => (!i || w.slice(1) !== w.slice(1).toLowerCase() || has(w.replace(/[^\p{L}\p{M}-]+$|'s?$/gu, '')) || names.has(flat(w.replace(/'s?[,:]?$/, ''))) || placesIn(w).length ? w : w.toLowerCase())).join(' ');
  const found: { text: string; at: number }[] = [], told = (t: string) => found.some((x) => flat(x.text).includes(flat(t)) || flat(t).includes(flat(x.text)) || sameOne(x.text, t) || sameOne(t, x.text));
  const put = (text: string, at: number) => { if (text && !told(text)) found.push({ text, at }); };
  // Whoever acts: the words before the first verb, without "In Yemen," or "Nigeria:" in front.
  const lead = /^(?:(?:In|After|As|Amid|With|Despite|Following|At|On|From)\b[^,:]{2,70},\s+|[\p{L} .&-]{2,24}(?::|\s[-–—])\s+)/u.exec(head)?.[0] ?? '', main = head.slice(lead.length), doc = nlp(main);
  const verbs = doc.verbs().eq(0) as unknown as { subjects(): { out(kind: 'array'): string[] } };
  const who = (verbs.subjects().out('array')[0] ?? '').replace(/[,:;–-]+$/, '').replace(/\s'.*$/, '').trim(), starts = !!who && wordCount(who) <= 7 && main.toLowerCase().startsWith(who.toLowerCase().slice(0, 12));
  const bare = who.replace(/^(the|a|an)\s+/i, '').replace(/\s(?:responding|fighting|seeking|trying|working|living|travelling|traveling|accused|charged|held|caught|trapped|killed|injured|wounded|found)\b.*$/, ''), ones = bare.split(' ');
  const named = (word: string) => { const x = names.get(flat(word)); return x && (x.docs.size > 1 || docs.length < 4 || x.roles.size) ? x : undefined; };
  /** The person whom the headline calls by one name. "Xi" is the first part of "Xi Jinping", and not "Li Xi", whom one report names as well. */
  const called = (word: string, raw: string): string | undefined => {
    const x = named(word), full = FULL[word];
    if (full && (!x || (flat(x.full) !== flat(full) && x.docs.size < docs.length / 2))) { const y = names.get(flat(full.split(' ').slice(-1)[0])); return y && flat(y.full) === flat(full) ? withRole(y) : full; }
    if (x) return withRole(x);
    if (names.has(word) || placesIn(raw).length || word.length < 2) return undefined;
    const first = [...names.values()].filter((y) => y.full.includes(' ') && flat(y.full.split(' ')[0]) === word && y.roles.size && y.docs.size > 1);
    return first.length === 1 ? withRole(first[0]) : undefined;
  };
  /** "Dozens arrested across Sydney" and "18 killed in clashes" leave out the word "people". */
  const hit = /^(?:(At least|More than|Nearly|Almost|Up to|About|Some|Over)\s)?(\d[\d,]*|One|Two|Three|Four|Five|Six|Seven|Eight|Nine|Ten|Dozens|Hundreds|Thousands|Scores)\s(?:more\s)?(?:people\s)?(?:are\s|were\s|have been\s)?(?:arrested|detained|killed|dead|die|died|injured|hurt|wounded|missing|evacuated|rescued|feared|charged|stranded|trapped|homeless|hospitali[sz]ed|jailed|poisoned|displaced|buried|protest|march|rally|flee|gather|mourn|strike)\b/i.exec(main);
  let folk = '';
  if (hit) put(`${hit[1] ? `${hit[1]} ${hit[2].toLowerCase()}` : hit[2]}${/s$/i.test(hit[2]) ? ' of' : ''} ${/^(one|1)$/i.test(hit[2]) ? 'person' : 'people'}`, 0);
  if (!hit && starts && FOLK.test(bare) && !/^(his|her|their|its|this|these|those|what|how|why|when|who)\b/i.test(bare) && !ones.some((w) => named(w.replace(/'s?$/, '')) && !/'s?$/.test(w))) {
    // "Kering CEO", whom the reports call "Luca de Meo, chief executive".
    const boss = /\b(ceo|boss|chief executive|chief)$/i, post = new RegExp(`(?:${POST}|boss|chief executive)$`, 'u').test(bare), last = flat(ones[ones.length - 1]);
    const holder = post ? [...names.values()].filter((x) => [...x.roles.keys()].some((r) => (boss.test(bare) ? boss.test(r) : flat(r).split(' ').slice(-1)[0] === last))).sort((a, b) => b.docs.size - a.docs.size)[0] : undefined;
    folk = holder ? `${bare} ${holder.full}` : ones.length === 1 && !/s$|police|people|troops|men$|women$/i.test(bare) ? `${/^(government|parliament|court|party|coalition|military|army|navy|ministry|militia|crew|staff|team|club|king|queen|pope)$/i.test(bare) ? 'the' : /^[aeiou]/i.test(bare) ? 'an' : 'a'} ${bare.toLowerCase()}` : bare.replace(/\bEx-\p{Lu}/u, (c) => c.toLowerCase());
    if (ones.length > 1 || holder || /^(Democrats|Republicans|Palestinians?|Israelis?|Ukrainians?|Russians?|Christians|Muslims|Jews)$/.test(bare)) put(folk, 0);
  } else if (starts && /^(\d+|One|Two|Three|Four|Five|Six|Seven|Eight|Nine|Ten|Eleven|Twelve|Dozens of|Hundreds of|Thousands of)\s+\p{Lu}\p{L}+s$/u.test(bare)) put(bare, 0);
  for (const m of head.matchAll(/\p{Lu}[\p{L}\p{M}'-]+/gu)) {
    const text = called(flat(m[0].replace(/'s?$/, '')), m[0]);
    if (text) put(text, m.index);
  }
  // A full name in the headline itself needs no report to confirm it.
  for (const p of doc.people().out('array') as string[]) { const full = cleanName(p); if (/^\p{Lu}[^\s]+\s(?:\S+\s)?\p{Lu}[^\s]+$/u.test(full) && isPerson(full, all) && !placesIn(full).length && !nlp(full).has('#Place')) put(full, Math.max(0, head.indexOf(full))); }
  if (starts && !folk) {
    const parts = bare.split(/,? and |, /), lands = parts.map((p) => (/^US$|^U\.S\.$/.test(p) ? 'US' : /^UK$|^U\.K\.$/.test(p) ? 'GB' : wordCount(p) <= 3 && !/'s?$/.test(p) && !GROUP_END.test(p) && !/(an|ian|ish|ese|ch|i)$/.test(p) && isLand(p) ? placesIn(p)[0] : undefined));
    if (lands.length < 4 && lands.every((iso) => iso && iso !== 'UN')) lands.forEach((iso, i) => put(countryName(iso!), i));
    // A company or another name: the reports write it with a capital in the middle of a sentence too, and never without.
    else if (/^\p{Lu}/u.test(bare) && ones.length <= 5 && (GROUP_END.test(bare) || (!placesIn(bare).length && !NOBODY.test(bare) && !THING.test(bare))) && !NO_NAME.test(bare) && !media.has(flat(bare)) && ones.every((w) => /^(\p{Lu}|of$|and$|&$|de$|la$|the$)/u.test(w)) && (has(bare) || (has(bare, '') && !all.includes(bare.toLowerCase())))) put(GROUPS.test(bare) && THE.test(bare) ? `the ${bare}` : bare, 0);
  }
  // "Russia and Ukraine swap ...", also where the grammar does not see the verb.
  const front = /^((?:\p{Lu}[\p{L}'.-]+\s?){1,3}?)(?:(?:,\s(\p{Lu}[\p{L}'.-]+))?\s(?:and|&)\s((?:\p{Lu}[\p{L}'.-]+\s?){1,3}?))?\s(?=\p{Ll})/u.exec(`${main} `);
  if (front && !found.length) { const lands = [front[1], front[2], front[3]].filter(Boolean).map((x) => x.trim()); if (lands.every(named1)) lands.forEach((x, i) => put(countryName(placesIn(x)[0]), i)); else if (!front[3] && GROUP_END.test(lands[0]) && lands[0].includes(' ') && !media.has(flat(lands[0]))) put(lands[0], 0); }
  GROUPS.lastIndex = 0;
  for (const m of head.matchAll(GROUPS)) if (!/^\s+(ambassador|chief|envoy|summit|meeting|resolutions?|sanctions?|vote|report|climate|treaty|charter|headquarters|seat|post|job|membership|bid|deal|laws?|rules?|ban|tariffs?|members?|nations?|countr(y|ies)|troops|bases?|aid|agency|experts?|hearing|race|control|recess|elections?|candidates?|list|data|probe|investigation|officials?)\b/i.test(head.slice(m.index + m[0].length))) put(THE.test(m[1]) ? `the ${m[1].replace(/^Houthi$/, 'Houthis')}` : m[1], m.index);
  if (!found.length && folk) put(folk, 0);
  // "'Dune' opens in China despite the row over the Dalai Lama" is not about what he did.
  const aside = head.search(/\s(?:despite|amid)\s/i), list = found.filter((x) => aside < 0 || x.at < aside).sort((a, b) => a.at - b.at).map((x) => x.text).slice(0, 3);
  if (!list.length) {
    const crowd = new Map<string, number>();
    for (const d of docs) { const m = [...`${d.title}. ${sentences(d.summary)[0] ?? ''}`.matchAll(CROWD)][0]; if (m) { const t = m[0].toLowerCase(); crowd.set(t, (crowd.get(t) ?? 0) + 1); } }
    const most = [...crowd].sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)[0];
    const told = most && (new RegExp(`\\b${most[0].split(' ').slice(-1)[0]}\\b`, 'i').test(headline) || /\b(killed|dead|dies?|died|injured|hurt|missing|arrested|evacuat\w+|rescued|stranded|trapped|crash\w*|toll|swap|freed|released?)\b/i.test(headline)) && !/million/.test(most[0]);
    if (told && most[1] >= Math.max(1, docs.length * 0.12)) return `${most[0].charAt(0).toUpperCase()}${most[0].slice(1)}`;
    const main = [...names.values()].filter((x) => x.roles.size && x.docs.size >= Math.max(2, docs.length * 0.4)).sort((a, b) => b.docs.size - a.docs.size)[0];
    return main && withRole(main);
  }
  const line = list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}` : list[0];
  return line.charAt(0).toUpperCase() + line.slice(1);
}

// ---- When and where ----

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const long = (t: number) => { const d = new Date(t); return `${DAYS[d.getUTCDay()]}, ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`; };
const AHEAD = /\b(will|would|from|next|until|by|before|upcoming|scheduled|due|plans?|to be|expected|starting|begin(s|ning)?|takes? effect|deadline)\b/i;
export { long as dayOf };
/**
 * The page with the five Ws is for events: somebody did something somewhere, or something happened to them, and the reports say how or why.
 * Features, tips, previews and thin stories are told without it.
 */
const EVENT = /\b(kill|dead|die[sd]?|death|shot|shoot|attack|strike|bomb|blast|explo|crash|arrest|detain|jail|sentenc|charge|court|trial|sue[sd]?|war|truce|ceasefire|troops|police|protest|riot|coup|elect|vote|resign|sack|fire[sd]?|appoint|name[sd]?|ban(s|ned)?|law|sign(s|ed)?|order|tariff|sanction|deal|agree|talks|summit|earthquake|quake|flood|storm|cyclone|hurricane|wildfire|avalanche|landslide|outbreak|epidemic|rescue|evacuat|hack|cyber|leak|launch|recall|strike|merg|acqui|buys?|bankrupt|layoff|cut[s]?)/i;
const PLAIN = /\?$|\b(how|why|what|guide|tips|review|preview|predictions?|best|top \d+|ranking|in pictures|photos?|quiz|explained|explainer|analysis|history of|look(ing)? back|year in|things to|ways to|recipe|horoscope|celebrat\w*|fireworks|favou?rite)\b/i;
export function relevant(s: Pick<Story, 'topic' | 'headline'>, ws: NonNullable<Story['ws']>): boolean {
  const day = !!ws.when && !/^First reported/.test(ws.when.text), cause = (ws.how ? 1 : 0) + (ws.why ? 1 : 0), n = (ws.who ? 1 : 0) + (ws.where ? 1 : 0) + (day ? 1 : 0) + cause;
  if (!ws.what || !cause || n < 3 || PLAIN.test(s.headline)) return false;
  return /^(entertainment|lifestyle|culture|science)$/.test(s.topic) ? n > 3 && EVENT.test(s.headline) : !!ws.who || EVENT.test(s.headline);
}

const MON = 'Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec', DATE = new RegExp(`\\b(?:(${MON})[a-z]*\\.? (\\d{1,2})(?:st|nd|rd|th)?|(\\d{1,2})(?:st|nd|rd|th)? (?:of )?(${MON})[a-z]*)\\b(?:,? ((?:19|20)\\d\\d))?`, 'g');
/** The days that a sentence names, as the last ones before its paper printed it. */
export function daysIn(t: string, published: number): number[] {
  const day = new Date(published), out: number[] = [];
  for (const m of t.matchAll(new RegExp(`\\b(${DAY})\\b`, 'g'))) out.push(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate() - ((day.getUTCDay() - DAYS.indexOf(m[1]) + 7) % 7)));
  for (const m of t.matchAll(DATE)) { const month = MON.split('|').indexOf(m[1] ?? m[4]), n = +(m[2] ?? m[3]), years = m[5] ? [+m[5]] : [-1, 0, 1].map((x) => day.getUTCFullYear() + x); if (n > 0 && n < 32) out.push(years.map((y) => Date.UTC(y, month, n)).sort((a, b) => Math.abs(a - published) - Math.abs(b - published))[0]); }
  return out;
}
/** It speaks of the very same news and still names the day before or after, so it comes from an older or a wrong report. What happened weeks ago is another matter. */
const strays = (t: string, published: number, near: number, day?: number, close = 0.58) => { if (day === undefined || near < close) return false; const l = daysIn(t, published); return !l.includes(day) && l.some((d) => Math.abs(d - day) < 2.5 * 864e5); };
/** The day on which it happened, when the reports agree on one. */
export const whenIn = (docs: Pick<Doc, 'summary' | 'published'>[], own?: Pick<Doc, 'summary' | 'published'>): string | undefined => { const d = dayIn(docs, own); return d === undefined ? undefined : long(d); };
export function dayIn(docs: Pick<Doc, 'summary' | 'published'>[], own?: Pick<Doc, 'summary' | 'published'>): number | undefined {
  const votes = new Map<number, number>();
  let all = 0;
  // The text of the story stands on the first page of the card. When it names the day, every page says the same one.
  const told = own && dayIn([own]);
  if (told !== undefined) return told;
  for (const d of docs) {
    const first = sentences(d.summary).slice(0, 2);
    first.forEach((s, i) => {
      for (const m of s.matchAll(new RegExp(`\\b(${DAY})\\b`, 'g'))) {
        const near = s.slice(Math.max(0, m.index - 34), m.index);
        if (AHEAD.test(near)) continue;
        const day = new Date(d.published), back = (day.getUTCDay() - DAYS.indexOf(m[1]) + 7) % 7;
        // "Snow is expected on Friday", written on a Thursday, speaks of tomorrow.
        if (back > 4 && !/\b(last|since)\s*$/i.test(near)) continue;
        // "After Monday's air strike" tells when something else happened.
        const at = Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate() - back), weight = (i ? 0.5 : 1) * (/^['’]s\b/.test(s.slice(m.index + m[0].length)) ? 0.6 : 1);
        votes.set(at, (votes.get(at) ?? 0) + weight);
        all += weight;
      }
      // "On December 30", as long as that is not far back and does not lie ahead.
      for (const m of s.matchAll(DATE)) {
        const [at] = daysIn(m[0], d.published), back = (d.published - (at ?? 0)) / 864e5;
        if (at === undefined || back < 0 || back > 6 || AHEAD.test(s.slice(Math.max(0, m.index - 34), m.index))) continue;
        const weight = i ? 0.5 : 1;
        votes.set(at, (votes.get(at) ?? 0) + weight);
        all += weight;
      }
    });
  }
  const best = [...votes].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0];
  return best && best[1] >= Math.max(1, all * 0.5, docs.length * 0.12) ? best[0] : undefined;
}

const TOWNS = new Map<string, Map<string, string>>();
const townsOf = (iso: string) => {
  if (!TOWNS.has(iso)) TOWNS.set(iso, new Map(((places as unknown as { c: Record<string, string> }).c[iso] ?? '').split('\n').filter(Boolean).slice(0, 220).map((l) => l.split('|')[0]).filter((n) => n.length > 3).map((n) => [flat(n), n])));
  return TOWNS.get(iso)!;
};
/** Capitals that papers use for a government, and towns that are also something else. */
const NOT_THERE = /^(trinidad|washington|moscow|beijing|london|paris|brussels|tehran|delhi|new delhi|berlin|tokyo|kyiv|jerusalem|ankara|police|central|victoria|of|santa|san|same|born|male|bath|reading|sale|march|hope|nice|mobile|orange|independence|liberty|union|enterprise|columbia|gary|clinton|kent|lincoln|jackson|hamilton|wellington)$/;
/** Other countries have small towns with these names. */
const STATES = /^(florida|california|texas|georgia|colorado|montana|nevada|virginia|carolina|maryland|indiana|dakota|oregon|alabama|arizona|delaware|louisiana|kansas|iowa|idaho|utah|maine)$/;
const bareText = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '');
/** Vladimir Putin, González Colón, Trinidad and Tobago: there the town is only a part of a name. */
function stands(proper: string, name: string): boolean {
  const t = bareText(proper), n = bareText(name).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  for (const m of t.matchAll(new RegExp(`(?<![\\p{L}-])${n}(?![\\p{L}-])`, 'gu'))) {
    const last = /([\p{L}.'’-]+)["“”‘’'(]?\s+$/u.exec(t.slice(0, m.index))?.[1] ?? '', next = /^\s+([\p{L}'’-]+)/u.exec(t.slice(m.index + m[0].length))?.[1] ?? '';
    const before = /^\p{Lu}/u.test(last) && !/^(In|At|Near|From|To|Of|The|And|Outside|Around|Central|Greater|North|South|East|West|Northern|Southern|Eastern|Western|Downtown|Police|Mayor|Governor|Old|New)$/i.test(last) && !/[.:]$/.test(last) && !placesIn(last).length;
    const after = (/^\p{Lu}/u.test(next) && !/^(Police|Province|State|City|County|District|Region|Governor|Mayor|Court|Airport|Hospital|University|Port|Prison|Stadium|Zoo|Road|Street|Bridge|On|In|And|To|As|After|For|By|With|At|Is|Has|Will|Says|Set|Amid|Over)$/i.test(next)) || (/^and$/.test(next) && /^\s+and\s+Tobago/.test(t.slice(m.index + m[0].length)));
    if (!before && !after) return true;
  }
  return false;
}
/** Places that are no country and no town. */
const WATERS = /\b(Red Sea|Black Sea|Baltic Sea|North Sea|Caspian Sea|South China Sea|East China Sea|Mediterranean(?: Sea)?|Caribbean Sea|Arabian Sea|Persian Gulf|Gulf of (?:Aden|Mexico|Oman|Guinea|Thailand)|Strait of Hormuz|Taiwan Strait|Bab el-Mandeb|English Channel|Suez Canal|Panama Canal|Gaza City|Gaza Strip|Gaza|West Bank|Golan Heights|Crimea|Donbas|Darfur|Kordofan|Tigray|Kashmir|Sinai|Siberia|Greenland|Antarctica|the Arctic|Himalayas?|Balkans|Sahel|Kivu|Amazon rainforest)\b/;
export function whereIn(docs: Pick<Doc, 'title' | 'summary'>[], lands: string[]): string | undefined {
  const n = new Map<string, { name: string; iso: string; docs: number }>();
  for (const d of docs) {
    const text = ` ${flat(`${d.title} . ${d.summary.slice(0, 700)}`)} `, proper = `${d.title} ${d.summary.slice(0, 700)}`;
    for (const iso of lands.slice(0, 3)) for (const [key, name] of townsOf(iso)) {
      if (!text.includes(` ${key} `) || (iso !== 'US' && STATES.test(key)) || !stands(proper, name)) continue;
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
  if (best && best.docs >= Math.max(0.8, Math.min(4, docs.length * 0.22))) return countryName(best.iso) === best.name ? best.name : `${best.name}, ${countryName(best.iso)}`;
  return country || undefined;
}

// ---- Why ----

/** How papers give a reason. What comes before the word is what happened, what comes after it is why, or the other way round. */
const LINKS: { re: RegExp; force: number; turned?: boolean; /** So close to the news has the first half to be. */ least?: number }[] = [
  // "The move comes amid growing tension", "Xi's remarks came as concerns grew", "The decision follows weeks of protests".
  { re: /(?<=^.{3,90})\s+(?:comes?|came|coming)\s+(?:(?:just |only |barely |less than |more than |about |nearly |almost )?(?:an? |\w+ )?(?:minutes?|hours?|days?|weeks?) )?(?:after|as|amid|amidst|following|in the wake of|in response to|against the backdrop of|against a backdrop of|at a time when|on the heels of|on the back of)\s+/i, force: 2.3 },
  { re: /(?<=^.{3,70})\s+(?:follows|followed)\s+(?!(?:by|up|suit|through|them|him|her|it|me|us|in|on|with|the (?:rules|law|example|advice|orders?|instructions?))\b)/i, force: 2.1 },
  { re: /,?\s+(?:largely |mainly |partly |simply |in part |mostly )?because(?: of)?\s+/i, force: 3 },
  // "He is due to arrive on Friday" gives a date and no reason.
  { re: /,?\s+(?:largely |mainly |partly |in part )?(?:due|owing|thanks) to\s+(?!(?:arrive|begin|start|take|be|become|open|close|end|expire|meet|hold|host|visit|return|appear|face|play|launch|leave|travel|speak|give|make|stand|receive|publish|report|sign|vote|come|go|finish|retire|release|join|move|run|land|decide|rule|hear|announce|present|address|attend|resume|testify|deliver|fly|get|have|last)\b)/i, force: 3 },
  { re: /,?\s+as a (?:direct )?(?:result|consequence) of\s+/i, force: 3 },
  { re: /,?\s+(?:in (?:response|reaction|retaliation|revenge|protest|opposition)(?: to| for| against| at| over)?)\s+/i, force: 3 },
  { re: /,?\s+(?:is |was |are |were |being |been )?(?:caused|triggered|sparked|prompted|driven|fuell?ed|blamed|brought) (?:by|on|about by)\s+/i, force: 3 },
  // "Reports on threats" only says what they are about, "held on suspicion of fraud" says why.
  { re: /(?<!\bthrough),?\s+(?:(?:over|amid|citing|due to|out of) (?=(?:\w+ ){0,3}(?:fears?|concerns?|claims?|allegations?|accusations?|suspicions?|worries|charges|anger|shortages?|disputes?|threats?|pressure)\b)|(?<!\b(?:reports?|products?|talks?|briefings?|hearings?|debates?|statements?|questions?|comments?|articles?|stud(?:y|ies)|surveys?|meetings?|focus(?:ed)?|based|information|details?|views?|speech|work(?:s|ed|ing)?|answers?|data|papers?|books?|documents?) )on (?=(?:\w+ ){0,2}(?:fears?|concerns?|allegations?|accusations?|suspicions?|worries|charges)\b))/i, force: 2.6 },
  { re: /,?\s+(?:in (?:a|an) (?:bid|effort|attempt|move|push)|in order|as part of (?:a|an|its|his|her|their) (?:bid|effort|attempt|push|plan|campaign)|so as|aimed at|with the aim of|designed|intended|meant|seeking|hoping|vowing) (?:to |at |of )?/i, force: 2.4 },
  // "Citing officials" only names who said it.
  { re: /(?:,?\s+(?:blaming|citing(?!\s+(?:[\w.'’-]+\s+){0,6}?(?:officials?|sources?|people|persons?|reports?|documents?|data|figures|ministry|police|statements?|witnesses|experts?|analysts?|media|agency|newspapers?|spokes\w+)\b))|,\s+(?:accusing|arguing (?:that)?))\s*/i, force: 2.2, least: 0.64 },
  { re: /,?\s+(?:for|after) (?=(?:\w+ly )?(?:failing|refusing|violating|breaking|ignoring|accusing|allegedly|attacking|killing|blocking|supporting|helping|years of|months of|weeks of|decades of|days of)\b)/i, force: 2.2 },
  { re: /,?\s+(?:has |have |had )?(?:led to|caused|causing|triggered|triggering|sparked|sparking|prompted|prompting|forced(?! (?:displacements?|labou?r|marriages?|entry|landing|evictions?|removals?|returns?|disappearances?|conversions?|recruitment|relocations?|to|out)\b)|forcing|resulted in|resulting in|fuell?ed|fuell?ing|plunged|raised fears of|brought about)\s+/i, force: 2.4, turned: true },
  // "Saying it would not comment" gives no reason, "saying the threat had grown" does.
  { re: /,\s+saying (?:that )?(?=(?:it|he|she|they|the|this|there)\b)/i, force: 1.6 },
  // "Hours after" only tells the time. "After the heaviest snow in decades" tells why.
  { re: /,?(?<!\b(?:minutes?|hours?|days?|weeks?|months?|years?|shortly|soon|immediately|just|moments|long))\s+(?:following(?! through| up| on)|amid)\s+/i, force: 1.4 },
  { re: /,?(?<!\b(?:minutes?|hours?|days?|weeks?|months?|years?|shortly|soon|immediately|just|moments|long))\s+after\s+(?!all\b)/i, force: 1.2 },
];
/** "… to protect its embassy" tells what somebody wants with it. After "plans", "agreed" or "asked him" comes only what they do. */
const NO_AIM = '(?:agree[sd]?|plan(?:s|ned|ning)?|wants?|wanted|hop(?:es|ed|ing)|expect(?:s|ed)?|set|due|likely|unlikely|continu(?:es?|ed|ing)|begins?|began|begun|start(?:s|ed)?|refus(?:es|ed|ing)|fail(?:s|ed|ing)|able|unable|ready|used|needs?|needed|ha[sd]|have|having|is|are|was|were|be|been|vow(?:s|ed)|pledg(?:es|ed|ing)|promis(?:es|ed|ing)|urg(?:es|ed|ing)|ask(?:s|ed|ing)?|told|tells?|order(?:s|ed)?|on|forc(?:es|ed|ing)|allow(?:s|ed|ing)?|decid(?:es|ed|ing)|tr(?:y|ies|ied|ying)|seek(?:s|ing)?|sought|right|ability|power|chance|way|ways|attempts?|efforts?|bid|decision|proposals?|authority|permission|how|what|where|when|whether|going|about|said|says|claim(?:s|ed|ing)?|appear(?:s|ed)?|seem(?:s|ed)?|ought|free|easy|hard|difficult|first|last|next|only|reluctant|willing|unwilling|determined|invited|required|prepar(?:es|ed|ing)|threaten(?:s|ed|ing)?|manag(?:es|ed|ing)|struggl(?:es|ed|ing)|help(?:s|ed|ing)?|rush(?:es|ed|ing)?|according|up|close|similar|back|down|him|her|them|us|me|people|residents|members|leaders|countries|states|party|parties|nations|government|governments|citizens|everyone|others|both|all|calls?|call(?:ed|ing)|measures?|plans?|need|needs|opportunit(?:y|ies)|works?|worked|working|use|involv(?:es|ed|ing)|backed|sued|moves?|moved|steps?|funds?|money|time|something|nothing|anything|one|enough|too|order|so|as|not|never)';
const AIM = new RegExp(`(?<!\\b${NO_AIM}),?\\s+to\\s+(?=(?:\\w+ly )?(?:help|protect|prevent|stop|curb|reduce|cut|boost|support|fund|finance|pay for|fight|tackle|combat|address|avoid|ease|end|save|improve|strengthen|secure|ensure|limit|restrict|defend|counter|deter|attract|raise|make way|make room|make up|give|enable|punish|shield|rescue|free|restore|cover|push|pressure|press|discuss|negotiate|replace)\\b)`, 'i');
/** Nobody makes an accident happen in order to reach something. */
const MISHAP = /\b(avalanches?|earthquakes?|quakes?|floods?|flooding|storms?|cyclone|hurricane|typhoon|wildfires?|blaze|fire|crash(?:es|ed)?|collision|collapse[sd]?|explosions?|accident|derail\w*|capsiz\w*|sinks?|sank|drown\w*|outbreak|epidemic|dies|died|death|landslide|eruption|heatwave|cold)\b/i;
/** That nobody knows why yet is an answer too, as long as a report says it. */
const UNKNOWN = /\b(?:cause|motive|reasons?|circumstances)\b[^.;]{0,70}\b(?:not (?:yet |immediately |been |publicly |officially )*(?:known|clear|determined|established|identified|disclosed|released|announced|given|made public|confirmed|specified)|unknown|unclear|under (?:investigation|review)|being investigated|remains? (?:unclear|unknown|under investigation|a mystery))\b|\b(?:investigat\w+|probe|inquiry|determin\w+|establish\w*|find out|looking into|working to)\b[^.;]{0,60}\b(?:the (?:exact )?(?:cause|motive|reason)|what caused|what led to|what happened|circumstances)\b|\b(?:gave|given|giving|with|there (?:was|is)|offered) no (?:immediate |official |further )?(?:explanation|reasons?|motive|claim of responsibility)\b|\bno (?:group|one) (?:has |had )?(?:immediately )?claimed responsibility\b|\b(?:not (?:immediately |yet )?clear|unclear) (?:why|what (?:caused|led))\b/i;
export interface Reason extends Piece { /** From the word that gives the reason to the end. */ clause: string; effect: string; cause: string; force: number; /** So close to the news has the first half to be. */ least?: number; /** What happened is named by a word like "the move" alone. */ points?: true; /** What somebody wants to reach with it. */ aim?: true; /** The sentence names the reason first: "The storm has closed the schools". */ turned?: true }
/** Nobody wanted to comment, or the sentence only goes on from the one before it: that explains nothing. */
const EMPTY = /\bnot (?:immediately |yet )?(?:respond|repl(?:y|ied)|comment)|\b(?:declined|refused) to (?:comment|speak|talk|answer|elaborate|be (?:named|identified|interviewed)|give (?:his|her|their) (?:full )?names?)\b|\brequests? for (?:a )?comments?\b|\bno comment\b|^(?:At that (?:stage|time|point)|It (?:was|is) (?:the|an?)\b|That (?:was|is)\b|Those\b|Such\b|Then\b|There\b|Here\b)/i;
/** "The move comes after weeks of protests", near the top of a report, speaks of the news itself. */
const NEWS = '(?:latest |new |recent |surprise |sudden |fresh |deadly |joint )?(?:moves?|decisions?|announcements?|attacks?|strikes?|incidents?|visits?|talks?|meeting|order|ruling|verdict|measures?|law|bill|legislation|step|plan|remarks?|comments?|statements?|warnings?|arrests?|deals?|agreements?|appointments?|resignations?|sanctions?|tariffs?|protests?|vote|launch|operation|raid|crash|closure|ban|cuts?|changes?|call|request|charges?|lawsuit|sale|purchase|offer|release|exchange|swap|truce|ceasefire|cease-fire|declaration|crackdown|clashes|violence|unrest|storm|weather|blaze|fire|blast|explosion|news|cases?|deaths?|killings?|shootings?|murders?|outages?|shutdown|strike action|walkout|dispute|row)';
const POINTS = new RegExp(`^(?:The|This|These|His|Her|Their|Its|Today['’]s|(?:Sun|Mon|Tues|Wednes|Thurs|Fri|Satur)day['’]s) ${NEWS}(?: on \\w+day)?(?: (?:comes?|came|follows?|followed|is|was|were|are|has|have|had)\\b.{0,24})?$`, 'i'), ITSELF = new RegExp(`^(?:The|This|That|These|Those) (?:\\w+ )?${NEWS}$`, 'i');
/** Of "They swapped prisoners, but many celebrated amid power cuts" only the second half has to do with the power cuts. */
const lastPart = (t: string) => { const at = Math.max(...[', but ', '; ', ', while ', ', whereas '].map((x) => { const i = t.lastIndexOf(x); return i < 0 ? -1 : i + x.length; })); return at > 0 && wordCount(t.slice(at)) > 2 ? t.slice(at) : t; };
/** "After several months of house arrest" only says how long it took. */
const NO_CAUSE = /^(?:the |a |an |his |her |their |its |more than |about |nearly |almost |over )?(?:[\w-]+ ){0,2}(?:days?|weeks?|months?|years?|decades?) (?:of|in|under|behind) (?:house arrest|detention|custody|prison|jail|bars|hospital|treatment|absence|silence|retirement|exile|negotiations?|talks|waiting|service|marriage)\b/i;
/** "Amid reports of explosions" only says what else is heard. */
const HEARD = /^(?:unconfirmed |multiple |several |media |new |fresh )*(?:reports?|rumou?rs|speculation|suggestions)\b/i;
/** In "despite a ruling that he could not be sent back because he is in danger" the reason belongs to the ruling. */
const CONTRAST = /\b(?:despite|although|even though|in spite of|regardless of|unlike)\b/i;
/** "He once backed a bill to cut the money" is about another time. */
const LONG_AGO = /\b(?:once|previously|formerly|years? ago|last (?:year|month)|in (?:19|20)\d\d)\b/i;
const YEAR = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const DATED = new RegExp(`\\b(?:(${YEAR.join('|')}) )?((?:19|20)\\d\\d)\\b|\\b(?:in|since|last) (?:early |late |mid-)?(${YEAR.join('|')})\\b(?! (?:19|20)\\d\\d)`, 'gi');
/** "The cars were already off the market" and "it lost this in July 2018" are not about today's news. What is still to come is. */
export function earlier(t: string, published: number): boolean {
  if (/\b(?:was|were|had|has|have) (?:\w+ )?already\b|\b(?:previously|formerly)\b|\b(?:years?|decades?|months) (?:ago|earlier)\b|\blast (?:year|month|summer|autumn|winter|spring)\b/i.test(t)) return true;
  const d = new Date(published), now = d.getUTCFullYear() * 12 + d.getUTCMonth();
  for (const m of t.matchAll(DATED)) {
    if (/\b(?:by|until|till|through|before|from|than|for|to)\s*$/i.test(t.slice(0, m.index))) continue;
    const month = YEAR.indexOf((m[1] ?? m[3] ?? '').toLowerCase()), year = m[2] ? Number(m[2]) : undefined;
    const gone = year === undefined ? (/\b(?:will|would|due|set|plan\w*|schedul\w+|expect\w*|next|could|may|might)\b/i.test(t) ? 0 : (now - month + 120) % 12) : month < 0 ? now - (year * 12 + 11) : now - (year * 12 + month);
    if (gone > 1) return true;
  }
  return false;
}
/** "The attack came two days after another one" only tells when. */
const VIOLENT = /\b(?:attacks?|strikes?|bombings?|blasts?|explosions?|crash(?:es)?|fires?|blaze|killings?|shootings?|raids?|deaths?|earthquakes?|quakes?|storms?|avalanches?|floods?|accidents?|collisions?)$/i;
/** "He was found after police described him as dangerous" tells in which order it went. */
const ONLY_THEN = /^(?:the )?(?:\w+ )?(?:police|officers?|officials?|authorities|prosecutors?|investigators?|rescuers?)\b.{0,14}\b(?:described|warned|appealed|urged|asked|launched|issued|released|identified|named)\b/i;
/** What many names have in common. "Caribbean Airlines" is not "American Airlines". */
const KIND_OF_NAME = /\b(?:Airlines?|Airways|Bank|University|College|Police|Ministry|Department|Party|Court|Minister|President|Prime|Foreign|Council|Committee|Association|Union|Company|Group|Hospital|Airport|Island|Islands|City|State|National|International)\b/g;
/** Somebody else did it: the sentence begins with a name that this news does not know, and leaves out everybody whom its headline names. When such a stranger only condemns or praises, the rest does not count. */
export function another(s: Pick<Story, 'headline' | 'summary'>, effect: string): boolean {
  const name = /^(?:The |In [^,]{3,40}, |On \w+, )?((?:\p{Lu}[\p{L}'’.-]+\s+){1,4})(?=\p{Ll})/u.exec(`${effect} `)?.[1].trim();
  // "ASUU" alone is a name as well, "Officials" is none.
  if (!name || (name.split(/\s+/).length < 2 && !/^\p{Lu}{3,}$/u.test(name))) return false;
  const words = (t: string) => flat(t).split(' ').filter((w) => w.length > 2), known = new Set(words(`${s.headline} ${s.summary}`)), here = new Set(words(effect));
  return !words(name.replace(KIND_OF_NAME, '')).some((w) => known.has(w)) && (REACTS.test(effect) || !(s.headline.replace(KIND_OF_NAME, '').match(/\p{Lu}[\p{L}'’-]{2,}/gu) ?? []).some((w) => here.has(flat(w))));
}
/** What somebody did or what was done to somebody, in words that no other news has by chance. */
const DEED = /\b(resign|quit|step(?:ped|s|ping)? down|retir|sack(?:ed|s)?\b|dismiss|arrest|charg(?:ed|es)\b|sue[sd]?\b|fine[sd]\b|suspend|cancel|postpon|divorc|withdr[ae]w|banned|expel|evict|deport|disqualif|extradit)/gi;
/** "The fire chief had resigned due to bad relations" gives a reason for something that this news does not tell. */
export const otherDeed = (s: Pick<Story, 'headline' | 'summary'>, effect: string): boolean => { const all = (effect.match(DEED) ?? []).map((w) => w.toLowerCase().slice(0, 5)), cover = `${s.headline} ${s.summary}`.toLowerCase(); return all.length > 0 && !all.some((w) => cover.includes(w)); };
/** Nearly all of it stands in the headline already. */
const repeats = (headline: string, t: string) => { const h = [...new Set(tokens(headline))], x = new Set(tokens(t)); return h.length > 3 && h.filter((w) => x.has(w)).length >= h.length * 0.85 && x.size <= h.length + 5; };
/** The sentences that give a reason, taken apart into what happened and why. */
export function reasonsIn(list: Piece[]): Reason[] {
  return list.flatMap((p) => {
    if (wordCount(p.s) > SHORT || BIO.test(p.s) || EMPTY.test(p.s) || ofMine(p.s)) return [];
    for (const { re, force, turned, least } of LINKS) {
      const m = re.exec(p.s);
      if (!m) continue;
      let a = p.s.slice(0, m.index), b = p.s.slice(m.index + m[0].length);
      // "Blamed on Saudi Arabia" names who did it. "Blamed on a gas leak" says why.
      if (/\bblamed on\b/i.test(m[0]) && /^(?:the )?\p{Lu}/u.test(b.trim())) return [];
      if ((/\b(?:minutes?|hours?|days?|weeks?)\b/i.test(m[0]) && VIOLENT.test(a.trim())) || (/\bafter\s+$/i.test(m[0]) && ONLY_THEN.test(b.trim()))) return [];
      // "Football has been plunged into mourning following his death": there the news is the reason and not the other way round.
      if (turned && /\b(?:been|is|was|were|are|be|being|gets?|got)$/i.test(a.trim())) continue;
      // "Heavy snow forced schools to close" says why, "The closure forced some of the traffic to turn round" does not.
      if (turned && wordCount(a) < 3 && (!CAUSE.test(a) || /^(?:The|This|That|These|Those|His|Her|Their|Its|It)\b/.test(a.trim()))) continue;
      // "Whether he intended to name somebody" and "Iran is hoping to" tell what somebody wants to do, and not why it was done.
      const before = a.trim().split(/\s+/).pop() ?? '';
      if ((/^\s*(?:intended|meant|designed)\b/i.test(m[0]) && /^(?:he|she|they|it|we|I|who|\p{Lu}\S*)$/u.test(before)) || (/^\s*(?:seeking|hoping|vowing)\b/i.test(m[0]) && /^(?:is|are|was|were|been|be|also|now|still)$/i.test(before))) continue;
      const news = !turned && p.at < 9 && POINTS.test(a.trim());
      // "Because of the drought, farmers sell their cows."
      if (wordCount(a) < 3 && !news && !turned) { const comma = b.indexOf(', '); if (comma < 0) continue; [a, b] = [b.slice(comma + 2), b.slice(0, comma)]; }
      if (turned) [a, b] = [b, a];
      if ((wordCount(a) < 3 && !news) || wordCount(b) < (force > 2.9 ? 1 : 2) || /^(?:it|this|that|him|her|them|us|me)[.,]?$/i.test(b.trim()) || (force < 2 && !CAUSE.test(b))) continue;
      // "The storm has forced many events to close" tells what the news does, not why it came.
      if (turned && ITSELF.test(b.trim().replace(/(?:\s+(?:also|has|have|had|already|now|since|then|later|quickly|immediately|which|that))+$/i, ''))) return [];
      const effect = (turned ? a : lastPart(a)).replace(/[.,]+$/, '');
      if (NO_CAUSE.test(b.trim()) || (/\bamid/i.test(m[0]) && HEARD.test(b.trim())) || CONTRAST.test(effect)) return [];
      return [{ ...p, clause: p.s.slice(m.index), effect, cause: b.replace(/[.,]+$/, ''), force, ...(least ? { least } : {}), ...(news ? { points: true as const } : {}), ...(turned ? { turned: true as const } : {}) }];
    }
    const m = AIM.exec(p.s), a = m ? lastPart(p.s.slice(0, m.index)).replace(/[.,]+$/, '') : '', b = m ? p.s.slice(m.index + m[0].length).replace(/[.,]+$/, '') : '';
    return m && wordCount(a) > 3 && wordCount(b) > 2 && wordCount(b) < 24 && !CONTRAST.test(a) && !LONG_AGO.test(a) ? [{ ...p, clause: p.s.slice(m.index), effect: a, cause: b, force: 2.05, aim: true as const }] : [];
  });
}
/** The sentence of a report that says the cause is not known yet. */
export const openIn = (list: Piece[]): Piece[] => list.filter((p) => UNKNOWN.test(p.s) && !/^(?:Despite|Although|While|Though|Even)\b/.test(p.s) && wordCount(p.s) <= SHORT + 4 && !ofMine(p.s) && !LEANING.test(p.s) && !BIO.test(p.s)).slice(0, 6);
const line = (p: Piece): Line => ({ text: p.s, by: p.outlet, url: p.url, ...(p.old ? { old: true } : {}) });
/** When the cover says the whole sentence already, the row "why" only takes the part with the reason: "In a move aimed at reviving domestic production." */
const reasonOnly = (p: Piece, shown: Set<string>): Line => {
  const r = p as Partial<Reason>, t = shown.has(p.s) && r.clause && !r.turned ? r.clause.replace(/^[\s,;]+/, '') : '';
  const bare = t.replace(/, (?:the )?\p{Lu}[\p{L}' .-]{1,28} (?:reports?|reported|said|says)\.?$/u, '.');
  // "The attack follows days of protest" stands on the cover: "It follows days of protest".
  const own = /^(?:follow(?:s|ed)|comes?|came)\b/i.test(bare) ? `It ${bare.charAt(0).toLowerCase()}${bare.slice(1)}` : bare;
  return wordCount(t) > 3 ? { ...line(p), text: own.charAt(0).toUpperCase() + own.slice(1) } : line(p);
};

/** Everything that has to be compared by meaning, in one list, so that the model starts only once. */
export function toCompare(s: Story, list: Piece[], reasons: Reason[], hows: Piece[]): string[] {
  return [`${s.headline}. ${s.summary.slice(0, 220)}`, ...reasons.flatMap((r) => [r.effect, r.cause, r.s]), ...hows.map((h) => h.s), ...older(list).map((p) => p.s)];
}
/** Who somebody is explains nothing, and neither does what a website adds by itself. */
const BIO = /\b(is|was) (?:an?|the) (?:[\w'’-]+ ){0,6}?(politician|diplomat|businessman|businesswoman|lawyer|engineer|footballer|singer|songwriter|actor|actress|author|journalist|advis[eo]r|economist|officer|academic|activist|player|coach|rapper|producer|executive|entrepreneur|billionaire|cleric|bishop|cardinal|president|minister|ruler|monarch|king|queen|city|town|village|municipality|company|corporation|club|organi[sz]ation)\b(?! (?:was|were|has|had|who (?:was|is) accused))|se publicó primero|appeared first on|est apparu en premier/i;
/** "After a peaceful night" only tells when. "After a deadly attack" tells why. */
const CAUSE = /\b(attack|strike|death|deadly|kill|murder|shoot|bomb|blast|explo|clash|protest|unrest|tension|war\b|fighting|violence|ruling|verdict|decision|threat|warning|storm|flood|quake|rain|snow|drought|fire|collapse|crash|accident|resign|dispute|row\b|scandal|critic|backlash|complain|allegation|accus|claim|investigation|probe|inquiry|arrest|outbreak|outage|shortage|surge|rise|fall|drop|cut|loss|debt|inflation|crisis|sanction|tariff|ban\b|deal|agreement|defeat|injur|fail|refus|violat|breach|hack|leak|vote|election|pressure|demand|fear|concern|risk|lack|removal|removed|pull|withdr|invasion|occupation|coup|conflict|incident|illness|disease|cancer|heart|pandemic|closure|delay|mistake|error|fault|negligen|heaviest|worst|record)/i;
/** What came before, for the last steps towards the root. */
const LONG = /\b(?:since|decades?|years|centur\w+|history|historic\w*)\b/i, CLAIMS = /\b(?:claimed|further (?:said|claimed|added)|went on to|also said)\b/i;
const older = (list: Piece[]) => list.filter((p) => points(p.s, BEFORE) >= 3 && (earlier(p.s, p.published) || LONG.test(p.s)) && !CLAIMS.test(p.s) && !EMPTY.test(p.s) && !LEANING.test(p.s) && !ofMine(p.s) &&  wordCount(p.s) <= SHORT && !BIO.test(p.s)).slice(0, 24);
/** Five steps have to fit on one page. */
const SHORT = 30;
const said = /^["“‘']|\b(said|says|told)\b.{0,40}["“]/;

/** To deny or reject something is an answer to the news and no reason for it. */
const DENIES = /\b(?:den(?:y|ies|ied)|reject(?:s|ed)?|dismiss(?:es|ed)?|refut(?:es|ed))\b/i;
/** What others say to it is an answer as well. The root lies before the news and not behind it. */
const REACTS = /\b(?:slam(?:s|med)?|condemn(?:s|ed)?|critici[sz]e[sd]?|denounce[sd]?|vow(?:s|ed)?|welcom(?:es|ed)|prais(?:es|ed)|hail(?:s|ed)?|urge[sd]?|call(?:s|ed) (?:on|for|the)|respond(?:s|ed)?|react(?:s|ed)?|expressed|warn(?:s|ed)?)\b/i;
/** The same reason once more, in a longer sentence. */
const holds = (t: string, reason: string) => { const R = [...new Set(tokens(reason))], T = new Set(tokens(t)); return R.length > 2 && R.filter((w) => T.has(w)).length >= R.length * 0.7; };
/** Why it happened, why that, and so on. Each step has to speak of what the step before gave as its reason. */
export function chain(s: Story, list: Piece[], reasons: Reason[], v: Float32Array[], shown: Set<string> = new Set(), gone: Set<string> = new Set(), head?: Float32Array): Piece[] {
  const event = v[0], out: { p: Piece; whole: Float32Array; cause: Float32Array }[] = [], vec = reasons.map((_, i) => ({ effect: v[1 + i * 3], cause: v[2 + i * 3], whole: v[3 + i * 3] }));
  const old = older(list), from = v.length - old.length, paper = (o: string) => out.filter((x) => x.p.outlet === o).length;
  const fresh = (x: Float32Array) => alike(x, event) < 0.9 && out.every((y) => alike(x, y.whole) < 0.7);
  const mishap = MISHAP.test(s.headline);
  // When no report gives a clear reason, the second look takes one that is less close, as long as it speaks of this news.
  for (let wide = false; out.length < 5;) {
    const last = out[out.length - 1], open = wide && !last;
    let best = -1, top = -Infinity;
    reasons.forEach((r, i) => {
      // The cover may say the clear reason already. Then the row "why" says it too, instead of "the reports do not say why".
      if (gone.has(r.s) || out.some((x) => x.p === r || x.p.s === r.s) || !(fresh(vec[i].whole) || (!last && r.force > 2))) return;
      const weak = r.force < 2, again = alike(vec[i].cause, event);
      if (last && REACTS.test(r.effect)) return;
      const link = last ? alike(vec[i].effect, last.cause) : Math.max(r.points ? 0.56 : 0, alike(vec[i].effect, event) * 0.85 + alike(vec[i].whole, event) * 0.15);
      // The first step has to be about this very news, and each further one about the reason before it. A reason that only says the news again explains nothing.
      const whole = alike(vec[i].whole, event);
      if (link < (last ? (weak ? 0.6 : 0.52) : open ? 0.4 : 0.5) || again > (weak ? 0.66 : open ? 0.83 : 0.78) || whole < (last ? 0.34 : r.points ? 0.4 : open ? (weak ? 0.55 : 0.53) : 0.48)) return;
      // "Soldiers were hurt after a grenade attack during the protests": there the news is the reason, and not the other way round.
      if (!last && (weak || (r.force < 2.35 && !r.aim && !r.points)) && !mishap && again > link) return;
      if (!last && (link < (r.least ?? 0) || (!r.points && another(s, r.effect)) || otherDeed(s, r.effect) || repeats(s.headline, r.s))) return;
      if (!last && head && !r.points) {
        // How near the first half of the sentence is to our headline. Of a sentence on the cover only the reason is shown, so there the rest has to be the very news:
        // "Due to the civil war" under a coach's new job speaks of where his club plays.
        const near = alike(vec[i].effect, head), part = shown.has(r.s) && !r.turned;
        if (near < (part ? 0.55 : weak ? 0.36 : 0) || (part && weak && alike(vec[i].cause, head) > 0.5) || (near < 0.7 && earlier(r.effect, r.published) && !earlier(s.headline, r.published))) return;
      }
      // What only may come, and what somebody wants to reach, is no step towards the root.
      if (last && (/\b(?:could|might|may)\b/i.test(r.s) || (r.aim && link < 0.62))) return;
      // "The killing has led to protests" says why people protest, and not why it happened.
      if (r.turned && !last && again > link + 0.05) return;
      // An aim is the reason of an act, never of an accident, and only for this very act. Nobody's own words lead on to the next step.
      if ((r.aim && (mishap || (!last && (link < 0.62 || whole < 0.69)))) || (last && said.test(r.s))) return;
      if (out.some((x) => alike(vec[i].cause, x.cause) > 0.76 || alike(vec[i].whole, x.cause) > 0.76)) return;
      const points = link + r.force * 0.09 - Math.max(0, again - 0.6) * 0.5 - paper(r.outlet) * 0.05 - (said.test(r.s) ? 0.08 : 0) - (shown.has(r.s) ? 0.06 : 0) - (/\balso\b/i.test(r.effect) ? 0.1 : 0) - (DENIES.test(r.effect) && !DENIES.test(`${s.headline} ${s.summary}`) ? 0.12 : 0) - (/^(?:He|She|They|His|Her|Their|It|Its)\b/.test(r.s) ? 0.05 : 0) - wordCount(r.s) * 0.002;
      if (points > top) { top = points; best = i; }
    });
    if (best < 0) { if (wide || last) break; wide = true; continue; }
    out.push({ p: reasons[best], whole: vec[best].whole, cause: vec[best].cause });
  }
  // What came long before is the root that the reports know. It stands last.
  for (let n = 0; n < 2 && out.length && out.length < 5; n++) {
    const last = out[out.length - 1];
    let best = -1, top = 0.42;
    old.forEach((p, i) => { const x = v[from + i]; if (!x || gone.has(p.s) || !fresh(x) || out.some((y) => y.p.s === p.s || alike(x, y.whole) > 0.62 || holds(p.s, (y.p as Partial<Reason>).cause ?? ''))) return; const near = Math.max(alike(x, last.cause), alike(x, event) * 0.92) - paper(p.outlet) * 0.05; if (near > top) { top = near; best = i; } });
    if (best < 0) break;
    out.push({ p: { ...old[best], old: true }, whole: v[from + best], cause: v[from + best] });
  }
  return out.map((x) => x.p);
}

// ---- How ----

const HOW: [RegExp, number][] = [
  [/\bby (?!(the|a|an|his|her|its|their) (end|time|way)\b)(\w+ly )?\w{3,}ing\b|\b(using|with the help of|by means of|armed with)\b/i, 3],
  [/\b(?:through|via) (?:a|an|the|its|their|his|her) (?!(?:\w+ )?(?:weekend|week|night|day|month|year|end|evening|morning|season|winter|summer|spring|autumn|fall|holidays?|festive|period|decades?|century|years|months|weeks|days|first|second|streets?|city|town|country|region)\b)|\bwith (a |an |the )?(\w+ ){0,2}(missiles?|drones?|explosives?|guns?|knife|knives|decree|order|proclamation|votes?|majority|loan|grant|fine|ceremony|operation|raid|troops|soldiers|bombs?|rockets?)\b/i, 2.4],
  [/\b(veered|plunged|overturned|derailed|collided|collapsed|ploughed|plowed|skidded|swept (away|through)|spread (to|through|from)|leaked|ignited|caught fire|broke into|stormed|smuggled|hacked|disguised|hid(den)?|lured|dug|tunnel|gunmen|rammed|opened fire|on foot|by (car|boat|sea|air|night|text|phone|email|letter|video)|step by step|in stages|in exchange for|in return for)\b/i, 1.8],
  // What was signed and how they voted is how a law came about. "Launched a manhunt" and "carried out an exchange" say nothing about the way.
  [/\b(vote of \d|voted \d+|(?:in )?an? \d+[- ](?:to[- ])?\d+ vote|\d+ (votes )?to \d+|signed (an?|the) (\w+ ){0,3}(order|proclamation|decree|bill|law|directive|memo\w*|deal|agreement)|crashed (into|when|after)|broke (out|in) when|struck when|happened when|began when|started when)\b/i, 1.8],
];
/** A sentence that leans on the one before it, or that tells who somebody is, does not say how it happened. */
const LEANS = /^(Although|Our|We|For the past|In the past|Compared|According to the data|Its|His|Her|Their|It|He|She|They|This|That|These|Those|Meanwhile|However|But|And|Also|Instead|Still|Yet|Later|Earlier|Since|Then|There)\b|\bis an? (\w+ ){0,4}(politician|actor|actress|singer|footballer|player|businessman|lawyer|city|town|village|country|company|organi[sz]ation)\b/;
/** "Jeopardised by growing anger" and "by Beijing" name who or what, and no way in which it was done. */
const NO_WAY = /\bby (?=(?:\w+ly )?(?:growing|rising|mounting|increasing|declining|falling|soaring|surging|existing|remaining|ongoing|leading|warring|surrounding|neighbou?ring|escalating|worsening|deteriorating|opposing|competing|visiting|sitting|outgoing|incoming|following|morning|evening|spring|wing|building|king|nothing|something|anything|everything)\b)/gi;
/** How something began that was there long before is no answer to how the news came about. */
const ADVICE = /\b(?:warn(?:s|ed|ing)?|urg(?:es|ed|ing)|advis(?:es|ed|ing)|ask(?:s|ed|ing)|told|tells?|recommend(?:s|ed)?) (?:[\p{L}'’-]+ ){1,5}?(?:not )?to \p{Ll}/u;
const BEGAN = /\b(?:was|were) (?:first |originally )?(?:established|founded|created|set up|introduced|designed|built) (?:in|to|by|as|under|after)\b/i;
/** "Via the Middle East" and "through Europe" tell where, and not how. */
const way = (s: string) => points(s.replace(/\b(?:via|through) (?:the |a |an )?(?=\p{Lu})/gu, 'in ').replace(/\bby (?=\p{Lu})/gu, 'of ').replace(NO_WAY, 'of ').replace(/\b(clash\w*|fight\w*|fought|battl\w*|met|meet\w*|talks?|spoke|war) with\b/gi, '$1 and'), HOW);
export const howsIn = (list: Piece[]) => list.filter((p) => p.outlet !== 'Wikipedia' && !LEANS.test(p.s) && !BEGAN.test(p.s) && !ADVICE.test(p.s) && wordCount(p.s) <= 34).map((p) => ({ p, n: way(p.s) })).filter((x) => x.n > 1.5).sort((a, b) => b.n - a.n).slice(0, 14).map((x) => x.p);

// ---- All of it ----

/** "Bills fall in spring" does not say what happened when our headline says that they rise. */
const UP = /\b(?:ris(?:es?|ing)|rose|higher|increas\w+|soar\w*|surg\w+|jump\w*|climb\w*|gains?|grow(?:s|th)?)\b/i, DOWN = /\b(?:falls?|fell|falling|drop\w*|lower\w*|decreas\w+|plung\w+|slump\w*|declin\w+|shrink\w*|sinks?)\b/i;
const opposite = (a: string, b: string) => (UP.test(a) && !DOWN.test(a) && DOWN.test(b) && !UP.test(b)) || (DOWN.test(a) && !UP.test(a) && UP.test(b) && !DOWN.test(b));
/** How close in meaning the sentence "what" has to be to the story or to its headline. Below it, it tells of something else. */
const WHAT = 0.55;
/** The shortest ways to say what happened: the headlines of other papers that have most of the words of all the others. The best ones come first, our own words last. */
export function whatsIn(s: Story, docs: Pick<Doc, 'title' | 'outlet' | 'url' | 'summary'>[]): Line[] {
  const n = new Map<string, number>();
  for (const d of docs) for (const t of new Set(tokens(d.title))) n.set(t, (n.get(t) ?? 0) + 1);
  const mine = new Set(tokens(s.headline));
  // Most of its words have to be about the same as ours: a story of a missile that was shot down is not one of mines in the sea.
  const near = (t: string[]) => t.filter((x) => mine.has(x)).length / Math.max(1, Math.min(t.length, mine.size));
  const others = docs.filter((d) => d.url !== s.sources[0]?.url).map((d) => {
    const title = tidyTitle(d.title, d.outlet), t = [...new Set(tokens(title))], w = wordCount(title);
    return { title, d, points: w < 6 || w > 17 || /[?"“”:|]|\b(live|video|watch|opinion|analysis|explained?|what we know)\b/i.test(title) ? -1 : t.reduce((x, y) => x + (n.get(y) ?? 0), 0) / Math.sqrt(t.length || 1) / docs.length - (t.filter((x) => mine.has(x)).length > t.length * 0.8 ? 0.6 : 0) - (near(t) < 0.3 ? 0.8 : 0) };
  }).filter((x) => x.points > 0 && !opposite(x.title, s.headline)).sort((a, b) => b.points - a.points).slice(0, docs.length > 2 ? 6 : 0);
  const first = sentences(s.summary)[0] ?? s.headline;
  return [...others.map(({ title, d }) => ({ text: /[.!]$/.test(title) ? title : `${title}.`, by: d.outlet, url: d.url })), { text: wordCount(first) <= 30 ? first : `${s.headline}.`, by: s.sources[0]?.outlet, url: s.sources[0]?.url }];
}
/** The first of them that means the same as the story. Without the model the words alone decide. */
export const pickWhat = (list: Line[], v?: Float32Array[], event?: Float32Array, headline?: Float32Array): Line => list.find((_, i) => i === list.length - 1 || !v || !event || !headline || Math.max(alike(v[i], event), alike(v[i], headline)) >= WHAT)!;
/** The best answer to "how": it speaks of this very news, and it is not what we already said. */
export function pickHow(hows: Piece[], v: Float32Array[], event: Float32Array, used: string[], shown = '', also: (Float32Array | undefined)[] = []): Piece | undefined {
  // The second look takes one that is less close, when its words say clearly in what way it happened.
  for (const least of [0.52, 0.44]) {
    let best: Piece | undefined, top = least - 0.02;
    hows.forEach((p, i) => { const clear = way(p.s); if (!v[i] || used.includes(p.s) || said.test(p.s) || clashes(p.s, shown) || (least < 0.5 && clear < 3)) return; const x = alike(v[i], event); if (x > 0.745 || x < least || also.some((y) => y && alike(v[i], y) > 0.78) || earlier(p.s, p.published)) return; const n = x + clear * 0.035 - wordCount(p.s) * 0.003; if (n > top) { top = n; best = p; } });
    if (best) return best;
  }
  return undefined;
}

/** A sentence that stands on the cover already, in nearly the same words, tells nothing new about how it happened. */
const onFront = (s: Story, t: string) => { const T = new Set(tokens(t)); return sentences(s.summary).some((c) => { const C = new Set(tokens(c)); let n = 0; for (const x of T) if (C.has(x)) n++; return n >= T.size * 0.7; }); };

// ---- For every story of the edition ----

const REASONS = 40, RULE = 15;
/** How many articles are read behind one story. */
const PER_STORY = (outlets: number) => (outlets > 4 ? 4 : outlets > 1 ? 2 : 1);
export interface KeptWs { at: number; n: number; rule: number; head: string; /** The day on which it happened. */ day?: number; ws: Story['ws']; whys?: Line[]; /** Why it matters, what came before and facts from the full text. */ more?: ReturnType<typeof pickDeeper>; /** An article did not answer in time, so it gets another try. */ again?: true }

/** Adds the five Ws, the H and the five whys. What was found is remembered until many more papers report the story. */
export async function addWs(stories: Story[], state: State, at: number, log: (s: string) => void, reader: (urls: string[], seconds: number) => Promise<Pages> = readArticles): Promise<void> {
  await dropStrangers(stories, state, at, log);
  const kept = (state.ws ??= {}), media = new Set<string>();
  for (const list of reports.values()) for (const d of list) media.add(flat(d.outlet));
  const need = stories.map((s) => ({ s, docs: (reports.get(s.id) ?? []).slice(0, 40) })).filter(({ s, docs }) => { const k = kept[s.id]; return docs.length > 0 && !(k && !k.again && k.rule === RULE && k.head === s.headline && docs.length <= k.n * 1.5 + 1); });
  const urls = need.flatMap(({ docs }) => { const seen = new Set<string>(); return docs.filter((d) => !isPaid(d.outlet) && !seen.has(d.outlet) && !!seen.add(d.outlet)).slice(0, PER_STORY(docs.length)).map((d) => d.url); });
  const pages = await reader(urls, 120);
  const work = need.map(({ s, docs }) => {
    const wiki = s.known?.context?.find((x) => x.by === 'Wikipedia');
    const pieces = piecesOf([...docs, ...(wiki ? [{ title: '', summary: wiki.text, outlet: 'Wikipedia', url: wiki.url, published: at }] : [])], pages.read);
    // What a report says about "the city" belongs to its own city.
    const its = new Map(docs.map((d) => [d.url, placesIn(d.title)]));
    for (let i = pieces.length - 1; i >= 0; i--) if (elsewhere(pieces[i].s, its.get(pieces[i].url) ?? [], s.countries)) pieces.splice(i, 1);
    const reasons = reasonsIn(pieces).sort((a, b) => b.force - a.force || a.at - b.at).slice(0, REASONS), hows = howsIn(pieces);
    const deeper = deeperIn(s, pieces), open = openIn(pieces), whats = whatsIn(s, docs), texts = toCompare(s, pieces, reasons, hows);
    return { s, docs, pieces, reasons, hows, deeper, open, whats, own: texts.length, texts: [...texts, ...open.map((p) => p.s), ...textsOf(deeper), s.headline, ...whats.map((x) => x.text)] };
  });
  const v = await meanings(work.flatMap((w) => w.texts), log), n = { how: 0, why: 0, steps: [0, 0, 0, 0, 0, 0], matters: 0, before: 0, facts: 0, days: 0 };
  let i = 0;
  for (const w of work) {
    const { s, docs } = w, mine = v?.slice(i, i + w.own), unknown = v?.slice(i + w.own, i + w.own + w.open.length), from = i + w.texts.length - w.whats.length, deep = v?.slice(i + w.own + w.open.length, from - 1), after = 1 + w.reasons.length * 3, head = v?.[from - 1], whatV = v?.slice(from, from + w.whats.length);
    i += w.texts.length;
    // Words of the cover get second place here, and what stands on another page of the card does not come again.
    const shown = new Set(sentences(s.summary)), gone = new Set([...(s.known?.context ?? []), ...(s.known?.facts ?? []), ...(s.known?.why ? [s.known.why] : [])].flatMap((x) => sentences(x.text)));
    // The same thing did not happen on two days. What speaks of this very news and names another day is from an older or a wrong report.
    // The day of the report that the text comes from, and not of the first one: "on Thursday" in a text from Friday is yesterday.
    const day = dayIn(docs, { summary: s.summary, published: Date.parse(s.toldAt ?? s.updatedAt ?? s.publishedAt) }), otherDay = (t: string, published: number, near: number) => strays(t, published, near, day);
    if (mine) {
      w.reasons.forEach((r, k) => { if (otherDay(r.s, r.published, alike(mine[3 + k * 3], mine[0]))) gone.add(r.s); });
      w.hows.forEach((h, k) => { if (otherDay(h.s, h.published, alike(mine[after + k], mine[0]))) gone.add(h.s); });
    }
    const whys = mine ? chain(s, w.pieces, w.reasons, [...mine.slice(0, after), ...mine.slice(after + w.hows.length)], shown, gone, head) : [];
    // Nobody knows why yet, and a report says so.
    if (!whys.length && mine && unknown) { let best = -1, top = 0.36; w.open.forEach((p, k) => { const near = unknown[k] ? alike(unknown[k], mine[0]) : 0; if (near > top && !gone.has(p.s)) { top = near; best = k; } }); if (best >= 0) whys.push(w.open[best]); }
    const said1 = pickWhat(w.whats, whatV, mine?.[0], head), what = whys[0]?.s === said1.text ? { ...said1, text: `${s.headline.replace(/[.!]$/, '')}.` } : said1, how = mine ? pickHow(w.hows, mine.slice(after, after + w.hows.length), mine[0], [...whys.map((x) => x.s), what.text, ...gone, ...w.hows.filter((h) => onFront(s, h.s)).map((h) => h.s)], `${s.headline}. ${s.summary}`, [head, ...whys.slice(0, 1).map((y) => { const k = w.reasons.findIndex((r) => r.s === y.s); return k < 0 ? undefined : mine[3 + k * 3]; })]) : undefined;
    const who = whoIn(docs, media, s.headline), where = whereIn(docs, s.countries), when = day !== undefined ? long(day) : `First reported on ${long(Date.parse(s.publishedAt))}`;
    kept[s.id] = { at, n: docs.length, rule: RULE, head: s.headline, ...(day !== undefined ? { day } : {}), ws: { ...(who ? { who: { text: who } } : {}), what, when: { text: when }, ...(where ? { where: { text: where } } : {}), ...(whys[0] ? { why: reasonOnly(whys[0], shown) } : {}), ...(how ? { how: line(how) } : {}) }, ...(whys.length ? { whys: whys.map(line) } : {}), ...(docs.some((d) => pages.late.has(d.url)) && !kept[s.id]?.again ? { again: true as const } : {}) };
    const now = kept[s.id], more = mine && deep ? pickDeeper(s, w.deeper, deep, mine[0], [...(relevant(s, now.ws!) ? [...whys.map((x) => x.s), what.text, ...(how ? [how.s] : [])] : []), ...w.deeper.why.concat(w.deeper.before, w.deeper.facts).filter((p, k) => deep[k] && otherDay(p.s, p.published, alike(deep[k], mine[0]))).map((p) => p.s)]) : {};
    if (Object.keys(more).length) now.more = more;
    if (how) n.how++; if (whys.length) n.why++; n.steps[whys.length]++; if (more.why) n.matters++; if (more.context) n.before++; if (more.facts) n.facts++;
    if (settings.show && Object.keys(more).length) log(`More | ${s.headline} | MATTERS ${more.why ? `${more.why.text} (${more.why.by})` : '-'} | BEFORE ${more.context?.map((x) => `${x.text} (${x.by})`).join(' ') ?? '-'} | FACTS ${more.facts?.map((x) => `${x.text} (${x.by})`).join(' ') ?? '-'}`);
    if (settings.show && mine && !whys.length) log(`Near | ${s.headline} | ${w.reasons.map((r, k) => ({ r, near: alike(mine[1 + k * 3], mine[0]) * 0.85 + alike(mine[3 + k * 3], mine[0]) * 0.15, again: alike(mine[2 + k * 3], mine[0]) })).sort((a, b) => b.near - a.near).slice(0, 3).map(({ r, near, again }) => `${near.toFixed(2)} ${again.toFixed(2)} ${r.force} ${r.s}`).join(' || ')}`);
    if (settings.show) log(`Whys | ${s.headline} | WHO ${who ?? '-'} | WHEN ${when} | WHERE ${where ?? '-'} | HOW ${how ? `${how.s} (${how.outlet})` : '-'} | ${whys.map((x, k) => `${k + 1}. ${x.s} (${x.outlet})`).join(' ')}`);
  }
  let given = 0;
  for (const s of stories) {
    const k = kept[s.id];
    if (!k?.ws) continue;
    k.at = at;
    if (s.known && k.day !== undefined) {
      const when = new Map((reports.get(s.id) ?? []).map((d) => [d.url, d.published])), ok = (x: { text: string; url: string }, close?: number) => !strays(x.text, when.get(x.url) ?? at, state.fits?.[fitKey(s, x)]?.near ?? 0, k.day, close), { why, facts } = s.known, context = s.known.context?.filter((x) => ok(x, 0.7));
      const now = { ...(why && ok(why) ? { why } : {}), ...(context?.length ? { context } : {}), ...(facts?.some((x) => ok(x)) ? { facts: facts.filter((x) => ok(x)) } : {}) };
      n.days += [why, ...(facts ?? [])].filter((x) => x && !ok(x)).length + (s.known.context?.length ?? 0) - (context?.length ?? 0);
      if (Object.keys(now).length) s.known = now; else delete s.known;
    }
    if (k.more) s.known = withDeeper(s.known, k.more);
    if (relevant(s, k.ws)) {
      s.ws = k.ws;
      given++;
      // What the page with the five Ws says does not stand under "what others add" as well.
      const told = [k.ws.why, k.ws.how, ...(k.whys ?? [])].flatMap((x) => (x ? [x.text] : []));
      s.points = s.points.filter((p) => { const t = p.replace(/^[^:]{2,40}: /, ''); return !told.some((x) => x === t || t.includes(x) || sameThing(x, t)); });
    }
    if ((k.whys?.filter((x) => !x.old).length ?? 0) > 1) s.whys = k.whys;
  }
  for (const [id, k] of Object.entries(kept)) if (at - k.at > 4 * 24 * 3.6e6) delete kept[id];
  log(`Five Ws for ${given} of ${stories.length} stories, ${work.length} new. Read ${pages.read.size} free articles for them, ${pages.no.size} may not be read or show little, ${pages.late.size} did not answer. How: ${n.how}, why: ${n.why}, by number of steps: ${n.steps.join(' ')}. From the full text: why it matters ${n.matters}, what came before ${n.before}, facts ${n.facts}. Left out because they name another day: ${n.days}`);
}
