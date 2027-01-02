import type { Edition, FactCheck, Opinion, Story, Topic } from '../types';
import { Cluster, Doc, group, isParty, landsOf, rank, sameNews, teller, tokens } from './cluster';
import { COUNTRIES, countryName, isCountry, isWorldwide, placesIn, placesOf, regionOf } from './geo';
import { hardWords } from './glossary';
import { guessShow, guessTopic, isSoft, viewTopic } from './topics';
import { closed, even, hash, hasMenu, sentences, shorten, tidyText, tidyTitle, viewText, viewTitle, wordCount } from './text';
import { explain, oneSided } from './explain';
import { coverWorld, factFrom, spreadOut, takeTurns } from './world';

/** A clause that hangs on another one, or that speaks of "it" and "them", does not say much alone. */
const HANGS = /^(including|which|who|whose|whom|but|and|or|nor|so|yet|as|while|whilst|after|before|with|without|where|when|whether|because|since|although|though|even|despite|amid|following|that|than|if|unless|until|a move|a decision|a step|according|especially|particularly|such|like|citing|adding|saying|noting|leaving|making|raising|bringing|among|from|in|on|at|by|for|of|to)\b/i;
const POINTS = /^(it|its|it[’']s|he|she|they|their|his|her|this|that|these|those|there|here|we|our|i|you|some|others|one|another|both|such|what)\b/i;
const TELLS = /\b(said|says|told|tells|added|wrote|reported|reports|announced|according to|confirmed)\b/i;
/** Words that make a sentence out of a name: "the landmark law" alone tells nothing. */
const ACTS = /\b(is|are|was|were|be|been|has|have|had|will|would|can|could|may|might|must|should|do|does|did|said|says|told|took|take|takes|taken|began|begun|begins?|became|becomes?|came|comes?|went|goes|gone|gave|gives?|given|made|makes?|won|wins?|lost|loses?|left|leaves?|hit|hits|struck|strikes|fell|falls|rose|rises?|sank|sinks|shot|stole|found|finds?|held|holds?|met|meets?|sent|sends?|set|sets|put|puts|saw|sees?|ran|runs?|led|leads?|broke|breaks?|kept|keeps?|brought|brings?|drew|draws?|grew|grows?|knew|knows?|spoke|speaks?|stood|stands?|threw|wore|wrote|writes?|fled|flees?|sought|seeks?|paid|pays?|sold|sells?|bought|buys?|built|builds?|cut|cuts|shut|quit|spent|swept|lit|fought|chose|flew|froze|hid|rode|sang|slid|spread|burst|cost|laid|lay|launche?s|calls?|signs|plans|wants?|faces|warns|urges|rejects|joins|remains?|means|shows?|gets?|got|needs?|dies|kills|names|taps|bans|backs|blocks|vows|denies|claims|hopes?|expects?|opens|closes|ends|starts|returns|moves|imposes|announces|approves|defends|condemns|threatens|celebrates?|marks|sues|wins)\b|\b[a-z]{3,}(?:ed|ied)\b/;
/** "Chinese President Xi Jinping said Thursday": who said it, but not what. */
const ONLY_SAID = /^(?:\S+ ){1,9}(?:said|says|told|added|announced|reported|wrote)(?: \S+){0,4}$/i;
/** "the guitarist who founded ..." and "billed as a major step" stand between a name and what it did. */
const ASIDE = /^(?:who|which|whose|where|(?:\p{Lu}\S*['’]s|the|an?|his|her|its|their|our|one|once|then|now|also|both|part|home)\s(?!.*\b(?:has|have|had|is|are|was|were|will|said|says)\b)|(?:the|an?|his|her|its|their)\s.*\b(?:who|which|that|whose|where)\b|(?:\p{Ll}+ed|known|led|made|built|seen|held|born|set|run)\s(?:as|by|in|at|for|to|with|on)\b)/u;
/** Here the text was cut in the middle. */
const BREAKS = /\b(the|an?|of|in|on|at|to|for|by|with|from|and|or|but|as|that|which|who|is|are|was|were|be|been|has|have|had|will|would|its|his|her|their|our|your|this|these|those|than|into|over|about|even|against|between|through|under|during|without|within|including|according|using|making|becoming|being|having|seeking|due|such|not|also|very|more|when|while|where|after|before|since|until|because|if|so|what|how|why|whose|whom|where|am|known|billed|called|dubbed|accused|based|described|named)$/i;
/** "has raised concerns about ..." without the one who did it. */
const HEADLESS = /^(?:has|have|had|is|are|was|were|will|would|said|says|saying|and|but|or|also|then|who|which|that)\b/i;
/** The places in a long sentence where a reader could stop. */
const STOPS = /\s(?=(?:as|after|because|while|when|amid|following|despite|although|though|before|since|until|where|who|which|whose|but|in what|in a move|as part of|in order to|ahead of|aimed at)\s)/g;

/** Finds the clause that carries the most of the story. Returns an exact piece of `text`. */
export function pickKeyline(text: string, weights: Map<string, number>, title = ''): string {
  // `ends`: the piece goes to the end of its sentence, so nothing is cut off there.
  const pieces: { t: string; worth: number; ends: boolean }[] = [], head = new Set(tokens(title));
  const bare = (raw: string) => { const t = raw.trim().replace(/[.!?…]+["”’]?$/, '').replace(/^["“‘']\s*(?=[^"”’']*$)/, '').trim(); return even(t) || !even(raw) ? t : raw.trim(); };
  sentences(text).forEach((s, at) => {
    const place = at === 0 ? 1.3 : at === 1 ? 1 : 0.9, whole = bare(s), clauses = s.split(/(?:[,;:]\s|\s[–—-]\s)/);
    pieces.push({ t: whole, worth: place * 1.05, ends: true });
    clauses.forEach((clause, i) => {
      const t = bare(clause), hangs = HANGS.test(clause.trim()) && clauses.length > 1;
      pieces.push({ t, ends: i === clauses.length - 1, worth: place * (hangs ? 0.3 : i === 0 ? 1 : 0.85) * (ACTS.test(t) ? 1 : 0.3) * (i && HEADLESS.test(t) ? 0.3 : 1) * (ONLY_SAID.test(t) && !/\b(?:that|to|it|he|she|they|his|her|the|an?)\b/i.test(t.split(/\b(?:said|says|told|added|announced|reported|wrote)\b/i)[1] ?? '') ? 0.1 : 1) });
    });
    // "The Emir of Jiwa, Dr Musa, has raised concerns over water, adding ...": the name alone tells nothing, so the line goes on to what he did.
    if (clauses.length > 2 && !ACTS.test(clauses[0]) && !HANGS.test(clauses[0])) for (let i = 1, end = s.indexOf(clauses[1], clauses[0].length); i < clauses.length; i++) {
      end = s.indexOf(clauses[i], end) + clauses[i].length;
      if (ACTS.test(clauses[i]) && (i === clauses.length - 1 || !ASIDE.test(clauses[i].trim()))) { pieces.push({ t: bare(s.slice(0, end)), worth: place, ends: i === clauses.length - 1 }); break; }
    }
    // The main part of a long sentence, up to a word where a new part begins.
    const main = clauses.length > 1 && HANGS.test(whole) ? whole.slice(clauses[0].length + 1).trim() : whole;
    for (const part of main === whole ? [whole] : [whole, main]) for (const m of part.matchAll(STOPS)) { const t = bare(part.slice(0, m.index)).replace(/,$/, ''); if (wordCount(t) >= 7) pieces.push({ t, ends: false, worth: place * (part === whole ? 0.97 : 0.9) * (ACTS.test(t) ? 1 : 0.3) }); }
  });
  const pick = (most: number, acts = true) => {
    let best = '', top = -1;
    for (const { t, worth, ends } of pieces) {
      const n = wordCount(t);
      if (n < 4 || n > most || (acts && !ACTS.test(t)) || BREAKS.test(t) || (!ends && /,\s\S+$/.test(t)) || !text.includes(t) || !even(t)) continue;
      let sum = 0;
      for (const x of new Set(tokens(t))) sum += (weights.get(x) ?? 0.05) * (head.has(x) ? 1.6 : 1);
      // A line that covers the whole text marks nothing any more.
      const score = (worth * sum * (POINTS.test(t) || /^\p{Ll}+ing\b/u.test(t) ? 0.6 : 1) * (TELLS.test(t) && n < 9 ? 0.45 : 1) * (n > 22 ? (22 / n) ** 0.8 : 1)) / Math.pow(n + 2, 0.62);
      if (score > top) { top = score; best = t; }
    }
    return best;
  };
  return pick(33) || pick(48) || pick(48, false);
}

/** Some sites begin the text with the headline. It stands above the text already. */
const notTwice = (text: string, title: string) => {
  const t = title.replace(/[.!?…]+$/, '');
  if (!text.toLowerCase().startsWith(t.toLowerCase())) return text;
  const rest = text.slice(t.length).replace(/^[\s.:;,!?…–—-]+/, '');
  return wordCount(rest) >= 9 && /^["“‘']?[\p{Lu}\d]/u.test(rest) ? rest : text;
};

/** Lists, advice, quizzes, live pages and notices stand among the news, but they do not tell any. */
export const NO_NEWS = /\bquiz$|^quiz\b|\b(?:take|try) (?:our|the|this) .{0,40}\bquiz\b|\btest your .{0,30}\bknowledge\b|\?.*\?|^(?:jan|feb|mar|apr|may|june?|july?|aug|sept?|oct|nov|dec)[a-z]*\.? \d{1,2}, (?:1\d|20)\d\d: |^we (?:must|should|need to|cannot|can(?:’|')?t)\b(?!.*(?:\bsa(?:ys?|id)\b| [–—-] |: ))|^(?:imagine|remember|beware|let(?:’|')?s|let us|don(?:’|')?t|do not) (?!.*(?:\bsa(?:ys?|id)\b|\b(?:warns?|tells?|urges?)\b| [–—-] |: ))|\bcannot pretend\b|\bpredictions? for (?:19|20)\d\d\b|\b(?:daily|weekly) (?:guide|planner|horoscope)\b|\bthe year that (?:might|could|was|will)\b|\b(?:legal|public|official|government|govt\.?) (?:(?:&|and) \w+ )?notices?\b|^(predictions? (for|of|about)\b|(?:(?:\d+|two|three|four|five|six|seven|eight|nine|ten|twelve|our|my|the|bold|big) ){1,3}(?:\w+ ){0,2}predictions\b|what (?:to expect|will happen|lies ahead) (?:in|for) 20\d\d\b|how (much|many|to|do|does|can|should|i)\b|why (you|your|i)\b|what (to|you)\b|where to\b|when is\b|here(’|')?s (how|what|why)\b|the best\b(?!-known)|best \d|top \d+|(the )?\d+ ([a-z-]+ ){0,2}(things|ways|reasons|tips|best|takeaways|facts|questions|photos|pictures|quotes|predictions|moments|stories|lessons|trends|charts|books|films|movies|songs|albums|players|resolutions|challenges|habits|mistakes|signs|ideas|gadgets|products|celebrities)\b|today in\b|[\p{L} ]{3,40} \d{1,2} (january|february|march|april|may|june|july|august|september|october|november|december) 20\d\d\b|(person|man|woman|player|team|word|book|film|song|photo) of the year\b|flight watcher|(watch|live|video|photos?|pictures?|gallery|quiz|podcast|opinion|editorial|comment|commentary|analysis|column|review|interview|letters?( to the editor)?|obituar(y|ies)|sponsored|(the )?20\d\d|advertorial|press release|notice|classifieds?)( live)?\s?[:|–-]|(morning|evening|daily|weekly|nightly) (briefing|digest|brief|guide|update|bulletin|wrap|roundup)|news (in brief|bulletin|wrap|summary)|today(’|')?s (headlines|papers?|front pages?|weather|horoscope)|front page|weather (forecast|report|today)|(public|tender|death|funeral) notice|invitation (to|for) (bid|tender)|request for (proposals?|quotation|tender)|vacanc(y|ies)|job (vacancy|opening)|happy new year|.{2,30} wishes (everyone|you|all|its|our)\b|.{2,60} wish(es)? .{2,60} (happy|merry|prosperous|blessed) (new|christmas|20\d\d)\b|the (most|biggest|best|worst|top) .{3,60} (of|for|in) (20\d\d|the year)[.!]?$|20\d\d was (a|the) year\b|merry christmas|new year(’|')?s? (message|greetings?|resolutions?)|if (you|i|we)\b|i('m| am| was|(’|')ve)\b|dear\b)|\b(crossword|sudoku|horoscopes?|player ratings?|(lottery|lotto|ez2|swertres|powerball|mega millions|euromillions|jackpot) (results?|numbers|draw)|winning numbers|exchange rates? (today|for)|gold rates? (today|in)|live (updates?|blog)|in (pictures|photos)|photo gallery|(year|week|20\d\d) in (review|pictures|photos)|a round-?up of|(?:the )?sky (?:today|tonight|this week)|(?:planets|stars) and night sky|night[- ]sky guide|apod|\d+ most[- ](?:read|viewed|watched|popular|shared)|feel-good moments of 20\d\d|news digest|what to expect|stock markets? predictions?|forecast by experts|top \d+ (?:[\p{L}-]+ ){0,2}(?:stories|moments|photos|images)|(?:quirkiest|weirdest|strangest|biggest|best|top) (?:[\p{L}-]+ ){0,3}stories (?:from|of|in)|(?:and|plus|in) other news|other (?:[\p{L}'’-]+ ){0,3}(?:news|headlines)(?=\.?$)|(?:and|plus|&) more(?: (?:top )?(?:headlines|stories|news))?(?=\.?$)|round[- ]trip (from|for|fares?)|resolution for\b|front pages?|(launches|introducing) .{0,30}(rewind|podcast|newsletter)|things to do|recipes?|gift guide|(new year(’|')?s?|your) resolutions)\b|\b(stocks? to (buy|own|sell|watch)|(buy|sell) (these|this) stocks?|should you buy|is it time to buy|price target|dividend stocks?|(best|top) .{0,30}\b(stocks|etfs|credit cards|savings accounts|mattress(es)?|vpns?|deals|gifts)|promo codes?|coupons?|gift guide|black friday|cyber monday|prime day)\b|\((many|all|some) [a-z]+\)/iu;
/** A headline that asks or argues instead of telling what happened. */
const TALKS = /(\?|…|\.\.\.)["”’)]?$|: (how|why|what|when|where|is|are|can)\b|\b(urgent need|the case for|lessons (from|for|of)|a call (for|to)|the year that|time to)\b|^((dramatic|shocking|new) )?(video|footage|photos?|images?)\b|^(why|what|how|who|when|where|is|are|can|could|should|will|would|does|do|if|afterthought|behind the scenes|the (year|day|week|case|trouble|problem|art|curse|myth|real|quiet|long) )\b/i;

/** "President Xi's New Year Message" names a text. What he says in it is the news. */
const SPEECH = /\b(?:message|speech|address|full text|transcript|statement|remarks|greetings)["”’)]?$|^[^:]{3,40}: ["“‘']?(?:let us|let[’']s|we (?:must|will|shall|need)|i |my |our )/i;
/** "Xi Jinping: Happiness is a cherished dream of all of us" is a sentence of his and not what happened. */
const QUOTES = /^(?:\p{Lu}[\p{L}’'-]+ )?\p{Lu}[\p{L}’'-]+ \p{Lu}[\p{L}’'-]+: ["“‘']?\p{Lu}/u;
/** "Bild: Kim Jong Un ..." only passes on what another paper wrote. */
const CITES = /^(?:Bild|Reuters|CNN|AP|AFP|NYT|New York Times|WSJ|Wall Street Journal|FT|Financial Times|BBC|Bloomberg|Axios|Politico|Washington Post|NBC|CBS|ABC|Fox News|Al Jazeera|Kyodo|Yonhap|TASS|Xinhua|DPA|Le Monde|El Pa[ií]s|Haaretz|The Guardian|The Times|Media|Reports?|Sources?)\s?: /;

/** The headline without "TRADE POLICY:" in front of it. "NORTH KOREA:" stays, because it says where. */
const headOf = (d: Doc) => {
  const t = tidyTitle(d.title, d.outlet), m = /^([A-Z][A-Z0-9 &’'/-]{4,34}):\s+(?=\S+\s+\S+\s+\S)/.exec(t);
  return m && /[a-z]/.test(t) && !placesIn(m[1].toLowerCase()).length ? t.slice(m[0].length) : t;
};
/** One odd article must never take the whole edition down. It is left out, and `odd` counts them for the log. */
export const odd = { n: 0 };
const careful = <A extends unknown[], T>(make: (...a: A) => T | null) => (...a: A): T | null => { try { return make(...a); } catch { odd.n++; return null; } };

/** Days, offices and what else has a capital in every report. They are no names that two reports could share. */
const COMMON = new Set('new year years day days eve happy january february march april may june july august september october november december monday tuesday wednesday thursday friday saturday sunday christmas easter ramadan president prime minister ministers ministry ministries government governor mayor cabinet police army navy force forces national international federal central regional local state states world global united nations first second third last health education finance energy transport interior foreign defence defense justice agriculture environment labour labor commerce trade industry department office agency authority authorities commission committee council board chamber association union federation society organisation organization foundation institute centre center university college school hospital church bank banks court courts supreme high constitutional parliament congress senate house assembly party government council north south east west northern southern eastern western city town village district province region county river lake island islands mount street road airport port station club league cup company companies group limited ltd inc service services official officials officer officers chief director general secretary chairman chairperson commissioner spokesperson spokesman spokeswoman professor doctor dr mr mrs ms internet english black white the and but for with from this that these those his her its their our your who what when where why how there here they she you one two three four five six seven eight nine ten covid reuters afp associated press news agency oil gas petroleum marketing electricity water road roads traffic weather meteorological met revenue tax customs immigration elections electoral olympic olympics games storm act bill'.split(' '));
/** The names in a report: "Quadrantid", "Kering", "S-400". The first word of a sentence always has a capital, and in some headlines every word does, so those show none. */
export function namesOf(title: string, body: string): Set<string> {
  const out = new Set<string>(), long = title.match(/\p{L}{4,}/gu) ?? [], loud = long.length > 2 && long.filter((x) => /^\p{Lu}/u.test(x)).length > long.length * 0.7;
  const scan = (t: string, all: boolean) => { for (const m of t.matchAll(/(?<before>^|[.!?:;–—|]["”’)]?\s+|["“‘(]|[^\p{L}\p{N}])(?<word>\p{Lu}[\p{L}\p{M}\p{N}-]*[\p{L}\p{N}])/gu)) { const { before, word } = m.groups!, first = before === '' || /[.!?:;–—|"“‘(]/.test(before), odd = /\d|^.+\p{Lu}/u.test(word); if ((first || !all) && !odd) continue; if (!COMMON.has(word.toLowerCase()) && !placesIn(word).length) out.add(word); } };
  scan(title, !loud);
  scan(body, true);
  return out;
}
/**
 * Petrol gets cheaper in Ghana and in Namibia on one day, and fireworks are banned in the Netherlands while Germany still argues.
 * The words are the same, but it is not the same news. A paper that names no place writes about its own country, unless it writes for
 * the whole world. Such a report only belongs to a story from another country when it has one of its names.
 */
export const abroadOut: string[] = [];
export function abroadFrom(lead: Doc, all: Doc[] = []): (d: Doc) => boolean {
  let at = placesIn(lead.title, lead.summary.slice(0, 400));
  // "Police arrest man after attack on girl" names no place. Then it is where most of the others say.
  if (!at.length && all.length > 2) {
    const n = new Map<string, number>(), seats = all.filter((d) => d !== lead).map((d) => { const x = placesIn(d.title, d.summary.slice(0, 400)); return x.length ? x[0] : isWorldwide(d.country) ? undefined : d.country; }).filter((x): x is string => !!x);
    for (const x of seats) n.set(x, (n.get(x) ?? 0) + 1);
    const top = [...n].sort((a, b) => b[1] - a[1])[0];
    if (top && top[1] > 1 && top[1] >= seats.length * 0.6) at = [top[0]];
  }
  if (!at.length || isParty(lead.title)) return () => false;
  const names = [...namesOf(lead.title, lead.summary)].map((n) => new RegExp(`(?:^|[^\\p{L}\\p{N}])${n.replace(/-/g, '[- ]?')}(?![\\p{L}\\p{N}])`, 'u'));
  return (d) => {
    if (d === lead) return false;
    const named = placesIn(d.title, d.summary.slice(0, 400)), seat = named.length || isWorldwide(d.country) ? named : [d.country], text = `${d.title} ${d.summary}`;
    return seat.length > 0 && !seat.some((x) => at.includes(x)) && !names.some((n) => n.test(text));
  };
}

/** "Manhunt under way" was true this morning. When a later report says that he was found, the earlier one is over. */
const SEEKS = /\b(?:manhunt|on the run|at large|search(?:es|ing)? (?:for|under ?way|continues?)|hunt(?:s|ed|ing)? for|missing|trapped|stand-?off|under siege|hostages?)\b/i, ENDS = /\b(?:found|located|arrest(?:s|ed)?|captured|caught|in custody|detain(?:s|ed)|rescued|surrender(?:s|ed)?|freed|released|ends?|ended|charged)\b/i;
const isOver = (d: Doc, all: Doc[]) => SEEKS.test(d.title) && !ENDS.test(d.title) && all.some((x) => x.published > d.published + 1.8e6 && ENDS.test(x.title));
const COUNT: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12 };
const HOW_MANY = `(\\d[\\d,]*|${Object.keys(COUNT).join('|')})`, ABOUT = '(?:at least |more than |over |nearly |about |around |up to |some )?';
const DEAD = [`\\bkill(?:s|ed|ing)? ${ABOUT}${HOW_MANY}\\b`, `\\b${HOW_MANY} (?:[\\p{L}-]+ ){0,4}?(?:are |were )?(?:killed|dead|die|dies|died)\\b`, `\\b(?:death )?toll (?:[\\p{L}-]+ ){0,3}?(?:to |at |past |above )?${HOW_MANY}\\b`, `\\bclaims? ${ABOUT}${HOW_MANY} lives\\b`].map((x) => new RegExp(x, 'iu'));
/** How many died, as the headline says it. */
export const tollIn = (t: string): number | undefined => { for (const re of DEAD) { const m = re.exec(t)?.[1]; if (m) return COUNT[m.toLowerCase()] ?? Number(m.replace(/,/g, '')); } return undefined; };
/** "Kills 28" when two later papers say 65. */
const isLow = (d: Doc, all: Doc[]) => { const n = tollIn(d.title); return n !== undefined && new Set(all.filter((x) => { const m = x.published > d.published + 1.8e6 ? tollIn(x.title) : undefined; return m !== undefined && m > n && m < n * 40; }).map((x) => x.outlet)).size > (all.length < 5 ? 0 : 1); };
/** The papers to name under a story, twelve at most: the best ones, one from every country where it happens, one from each other country, and then the rest. */
function spread(docs: Doc[], places: string[]): Doc[] {
  const seen = new Set<string>(), all = docs.filter((d) => !seen.has(d.outlet) && seen.add(d.outlet)), out = all.slice(0, 4), lands = new Set(out.map((d) => d.country));
  const add = (d?: Doc) => { if (d && !out.includes(d)) { out.push(d); lands.add(d.country); } };
  for (const iso of places) if (!lands.has(iso)) add(all.find((d) => d.country === iso));
  for (const d of all) if (d.country && !lands.has(d.country)) add(d);
  for (const d of all) add(d);
  return out.slice(0, 12);
}
/** The reports behind each story that was made, the best one first. The newsroom looks into them once more for the five Ws. */
export const reports = new Map<string, Doc[]>();
/** Builds a story straight from what the outlets say, with no AI. `used` counts how often each outlet already told a story, so others get their turn. */
export const storyFrom = careful((c: Cluster, used: Map<string, number> = new Map()): Story | null => {
  // The article that has most of the words of all the others tells the story itself, and not something on its edge.
  const core = new Map(c.docs.map((d) => { const t = [...new Set(tokens(d.title))]; return [d, t.reduce((n, x) => n + (c.weights.get(x) ?? 0), 0) / Math.sqrt(t.length || 1)] as const; }));
  const most = Math.max(...core.values()) || 1;
  // The text has to tell the news that the headlines tell. Some begin with the background of it.
  const tell = new Map(c.docs.map((d) => { const t = new Set(tokens(sentences(tidyText(d.summary)).slice(0, 2).join(' '))); return [d, [...t].reduce((n, x) => n + (c.weights.get(x) ?? 0), 0) / Math.sqrt(Math.max(8, t.size))] as const; }));
  const told1 = Math.max(...tell.values()) || 1;
  // A text that its site cut off comes after a whole one.
  const quality = (d: Doc) => Math.min(wordCount(d.summary), 45) / 45 + (d.picture ? 0.35 : 0) + (1 - d.depth) * 0.3 + (c.docs.length > 2 ? (0.7 * core.get(d)!) / most + (0.6 * tell.get(d)!) / told1 : 0)
    // "Cameraman Eltayib Hassan, who was killed in a drone strike." stands below a photo and has no end.
    - (/^[^,.]{4,90}, (?:who|which|whose|where|seen|pictured)\b[^,.]*\.?$/.test(tidyText(d.summary).trim()) ? 0.8 : 0)
    // "Launched by the terrorist Houthi militia": other papers tell the same without taking a side.
    - (oneSided(d.summary) ? 0.6 : 0) - (isOver(d, c.docs) ? 0.7 : 0) - (isLow(d, c.docs) ? 0.5 : 0) - (used.get(d.outlet) ?? 0) * 0.25 - (/(…|\.\.\.)["”’)]?$/.test(d.summary) ? 0.3 : 0) - (NO_NEWS.test(d.title) ? 0.9 : TALKS.test(d.title) ? 0.45 : SPEECH.test(d.title) ? 0.6 : CITES.test(d.title) ? 0.5 : QUOTES.test(d.title) ? 0.4 : 0);
  const best = [...c.docs].sort((a, b) => quality(b) - quality(a));
  const lead = best.find((d) => wordCount(d.summary) >= 9 && !hasMenu(d.summary)) ?? best[0];
  if (wordCount(lead.summary) < 9 || hasMenu(lead.summary)) return null;
  // The same words about another country are another story: an appeal for blood donors in the Cayman Islands is not the one in South Africa.
  const where = (d: Doc) => placesIn(d.title, d.summary.slice(0, 400)), at = where(lead), others = best.length < 5 || isParty(lead.title) ? [] : best.filter((d) => d !== lead).map(where).filter((w) => w.length);
  // Petrol gets cheaper in five countries on one day, and each of them has its own honours list: one pile of papers, and no story of all of them.
  const mixed = others.length > 3 && others.filter((w) => w.some((x) => at.includes(x))).length < others.length * 0.5, here = best.length < 5 || mixed ? at : [];
  const far = abroadFrom(lead, best);
  const docs = (here.length ? best.filter((d) => { const w = d === lead ? [] : where(d); return mixed ? w.some((x) => here.includes(x)) || d === lead : !w.length || w.some((x) => here.includes(x)); }) : best).filter((d) => { const out = far(d); if (out && abroadOut.length < 400) abroadOut.push(`"${d.title}" (${d.outlet}) is not about "${lead.title}"`); return !out; });
  const [outlets, nations] = docs.length === best.length ? [c.outlets, c.countries] : [new Set(docs.map((d) => d.outlet)).size, landsOf(docs)];
  const summary = closed(shorten(notTwice(tidyText(lead.summary), lead.title), 60));
  // "Pakistan fuel prices, 2026. Official prices (PKR/litre)" stands above a table. Nothing happens in it.
  if (/^[\p{L} ]{5,60}, 20\d\d\. /u.test(summary) && !ACTS.test(summary)) return null;
  const text = `${lead.title}. ${summary}`;
  // An article on the edge of a story knows little about it, so what it says is no fact about this one. And a party needs no reason.
  const near = docs.length > 3 ? docs.filter((d) => d === lead || core.get(d)! >= most * 0.42) : docs;
  const { why, before, facts, points } = isParty(lead.title) ? { why: undefined, before: undefined, facts: [], points: [] } : explain(near, lead, text);
  const known = { ...(why ? { why } : {}), ...(before ? { context: [before] } : {}), ...(facts.length ? { facts } : {}) };
  // A place that one paper on the edge of the story names, and no other, is not where it happened.
  const own = placesIn(lead.title, summary), told = docs.slice(0, 5).map((d) => ({ title: d.title, at: placesIn(d.title) }));
  const titles = told.filter((x, i) => !x.at.length || !i || x.at.some((iso) => own.includes(iso) || told.some((y, k) => k !== i && y.at.includes(iso)))).map((x) => x.title);
  const places = placesOf(lead.title, `${summary} ${titles.join(' ')}`, nations === 1 ? lead.country : undefined, outlets > 1 || !!lead.home);
  const votes = new Map<string, number>();
  for (const d of docs) if (d.topic && d.topic !== 'world') votes.set(d.topic, (votes.get(d.topic) ?? 0) + 1);
  const hint = [...votes].sort((a, b) => b[1] - a[1])[0];
  // More than half of the outlets have to put it under a topic. One of two is not enough.
  const topic = guessTopic(lead.title, summary, hint && hint[1] * 2 > docs.length ? hint[0] : undefined);
  const sources = spread([lead, ...docs.filter((d) => d !== lead)], places).map((d) => ({ outlet: d.outlet, country: d.country, title: d.title, url: d.url }));
  const withPicture = lead.picture ? lead : docs.find((d) => d.picture);
  const oldest = Math.min(...docs.map((d) => d.published)), id = storyId({ ...c, docs });
  reports.set(id, docs);
  return {
    id,
    topic,
    ...(topic === 'entertainment' ? { show: guessShow(lead.title, summary) } : {}),
    countries: places,
    place: places.slice(0, 2).map(countryName).join(', '),
    headline: headOf(lead),
    summary,
    keyline: pickKeyline(summary, c.weights, lead.title),
    points,
    why: '',
    ...(Object.keys(known).length ? { known } : {}),
    words: hardWords([lead.title, summary, why?.text, before?.text, ...facts.map((f) => f.text), ...points].filter(Boolean).join(' ')),
    picture: withPicture?.picture ? { url: withPicture.picture, credit: withPicture.outlet, link: withPicture.url } : undefined,
    sources,
    outlets,
    nations,
    publishedAt: new Date(oldest).toISOString(),
    updatedAt: new Date(c.newest).toISOString(),
    toldAt: new Date(lead.published).toISOString(),
  };
});

/** Stays the same from hour to hour as more outlets join, because the oldest article names the story. */
export function storyId(c: Cluster): string {
  const first = [...c.docs].sort((a, b) => a.published - b.published || (a.url < b.url ? -1 : 1))[0];
  return hash(first.url);
}

/** Editorials and magazine pieces in one edition. The page opens with the first ones, and the reader finds the rest by topic, place and publication. */
export const MOST_VIEWS = { editorials: 60, magazines: 64 };
/** Readers asked for the main articles of this one. It writes one short line under every title. */
const BRIEF = 'The Economist';
/** Its leaders open every issue and the briefing is its big subject, so they come first. Then its sections take turns, the newest piece of each. */
export function mainPieces(list: Opinion[], most = 18): Opinion[] {
  const by = new Map<string, Opinion[]>(), part = (o: Opinion) => /economist\.com\/([\w-]+)\//.exec(o.url)?.[1] ?? '';
  for (const o of [...list].sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))) by.set(part(o), [...(by.get(part(o)) ?? []), o]);
  const first = [...(by.get('leaders') ?? []).slice(0, 5), ...(by.get('briefing') ?? []).slice(0, 2)], others = [...by].filter(([k]) => k !== 'leaders' && k !== 'briefing').map(([, l]) => l);
  const turns = Array.from({ length: Math.max(0, ...others.map((l) => l.length)) }, (_, n) => others.flatMap((l) => l[n] ?? [])).flat();
  return [...first, ...turns].slice(0, most);
}

const bareTitle = (t: string) => t.toLowerCase().replace(/[^\p{L}\d]/gu, '');
/** Not a view of today, although it stands among them. */
const NO_VIEW = /^from the past pages\b|^out now\b|\b(crossword|sudoku|horoscopes?|promo codes?|coupons?|discount codes?|gift guides?|cyber monday|black friday|prime day)\b|\b\d+% off\b|^(?:(?:the |our )?\d+ )?best .{3,60} deals\b/i;
/** "Aeon Video" and "Our World in Data team" name the paper once more, and no person. */
const itself = (author: string | undefined, outlet: string) => { const bare = (x: string) => x.toLowerCase().replace(/^the\s+|[^\p{L}\d]/gu, ''); return author && bare(author).startsWith(bare(outlet)) ? undefined : author; };

/** Researchers who explain, and institutes that publish a few pieces a week. */
const SLOW = /\b(brookings\.edu|cfr\.org|cepr\.org|fpri\.org|fpriinsights|imf\.org)\b/, ANALYSIS = new RegExp(`theconversation|${SLOW.source}`);

export const opinionFrom = careful((d: Doc): Opinion | null => {
  const enough = d.outlet === BRIEF ? wordCount(d.summary) >= 3 && wordCount(`${d.title} ${d.summary}`) >= 7 : wordCount(d.summary) >= 10;
  if (!enough || NO_VIEW.test(d.title)) return null;
  const { title, author } = viewTitle(d.title, d.author && !/http|@/.test(d.author) && d.author.length < 60 ? d.author.replace(/,.*$/, '') : undefined, d.outlet === 'Fox News');
  const summary = shorten(notTwice(viewText(tidyText(d.summary)), title), 60);
  // Some feeds only send the headline once more. Then there is nothing to read.
  const head = new Set(tokens(title)), more = tokens(summary).filter((t) => !head.has(t)).length;
  if (more < 3 && more < tokens(summary).length * 0.34) return null;
  const w = new Map(tokens(`${d.title} ${summary}`).map((t) => [t, 1] as const));
  return {
    id: hash(d.url),
    kind: d.magazine ? 'Magazine' : /editorial/i.test(`${d.url} ${d.title}`) ? 'Editorial' : ANALYSIS.test(d.url) ? 'Analysis' : 'Opinion',
    // A science magazine writes about science, also when the words do not say so.
    topic: d.topic && d.topic !== 'world' ? (d.topic as Topic) : viewTopic(d.title, summary),
    outlet: d.outlet,
    country: d.country,
    author: itself(author, d.outlet),
    headline: title,
    summary,
    keyline: pickKeyline(summary, w, title),
    points: [],
    words: hardWords(`${d.title} ${summary}`),
    url: d.url,
    publishedAt: new Date(d.published).toISOString(),
  };
});

/** Takes the strongest stories but keeps the edition mixed: no topic or country can fill it. */
export function choose(ranked: Cluster[], want: number, topicOf: (c: Cluster) => Topic, countryOf: (c: Cluster) => string | undefined): Cluster[] {
  const topics = new Map<string, number>(), places = new Map<string, number>();
  const picked: Cluster[] = [], rest: Cluster[] = [];
  for (const c of ranked) {
    if (picked.length >= want) break;
    const t = topicOf(c), p = countryOf(c) ?? '-';
    const okTopic = (topics.get(t) ?? 0) < Math.ceil(want * (t === 'world' ? 0.45 : 0.16));
    const okPlace = p === '-' || (places.get(p) ?? 0) < Math.max(2, Math.ceil(want * 0.14));
    if (okTopic && okPlace) {
      picked.push(c);
      topics.set(t, (topics.get(t) ?? 0) + 1);
      places.set(p, (places.get(p) ?? 0) + 1);
    } else rest.push(c);
  }
  for (const c of rest) if (picked.length < want) picked.push(c);
  return picked.sort((a, b) => b.score - a.score);
}

/** At least this many stories from every part of the world, as long as that much was reported there. */
export const LEAST_PER_REGION = 8;
/** Films, series, music and games in each edition, from as many countries as possible. */
export const LEAST_SHOW = 10;
/** Food, travel, home and family, for readers who choose it. */
export const LEAST_LIFE = 12;
/** Every section has something to read, also on a day with one big subject. */
export const LEAST_PER_TOPIC: Partial<Record<Topic, number>> = { politics: 12, business: 12, tech: 12, sport: 12, health: 10, science: 10, climate: 8, culture: 8 };
/** Shops, stars and things that are over tomorrow. */
const NO_LIFE = /\b(horoscopes?|zodiac|star signs?|deals?|sale|% off|discount|coupon|black friday|gift guide|shop(ping)? (guide|now)|buy now|review:|sponsored|giveaway|crossword|quiz|sex|porn|naked|nude)\b/i;

/** So much happens in these countries that one story is not enough. */
const BIG = new Set('US CA MX BR AR GB FR DE IT ES PL UA RU TR IL IR SA EG NG ZA KE ET CN IN PK BD JP KR ID AU'.split(' '));
/** News that matters to a whole country, and news that is nice to have. */
const HARD = /\b(presidents?|prime minister|pm|premier|chancellor|king|queen|ministers?|ministry|governments?|govt|cabinet|parliament\w*|lawmakers?|mps|congress|senat\w+|courts?|judges?|trial|jail\w*|sentenced?|police|arrest\w*|charged|killed|dead|dies|deaths?|attack\w*|strikes?|protest\w*|election\w*|votes?|voted|bills?|laws?|ban(s|ned)?|budget|tax(es)?|inflation|econom\w+|prices?|central bank|interest rates?|trade|agreements?|pact|treaty|borders?|army|military|troops|soldiers|security|refugees?|migrants?|deport\w*|outbreak|cases|hospitals?|floods?|flooding|storm|cyclone|earthquake|fire|crash\w*|blast|explosion|power (cuts?|outage|grid)|electricity|fuel|unions?|workers|corruption|sanctions|talks|opposition|coalition|constitution\w*|human rights|crisis|emergency|warns?|drought|famine|debt|loan|imf|billion)\b/i;
const SOFT = /\b(celebrat\w+|greetings?|wishes|awards?|awarded|honou?r(s|ed|ee)?|unveils?|luxury|resorts?|hotels?|spa|villas?|recipes?|flavours?|sweets|snacks?|tournament|titles?|matche?s?|league|clubs?|football\w*|cricket\w*|basketball|darts|tennis|marathon|fans?|surfers?|cruise|yachts?|beauty|pageant|fashion|influencer|viral|holidays|long weekends?|travel\w*|touris\w+|guide|predictions?|rewind|highlights|festival|concert|film|music|theatre|broadcasting rights|perspectives|resilience|dies aged|passes away|obituary|personalities|remember(s|ing|ed)?|tribute|anniversary|christmas|new year(’|')?s?|visitors?|lottery|beach(es)?|surf\w*|all-inclusive|you can visit|reflects? on|looks? back|singles?|albums?|tour|academy|nonstop|airfares?|wellness|bucket list|real estate|giveaway|baby names|volcanoes|spacewalks?|astronauts?|darts|horses)\b/i;
/**
 * The rule that no country is left out. Every country without a story of its own in the edition gets its strongest one, and the
 * big countries get two. News about the state, the people and the economy comes before sport, and a paper from the country itself
 * before one that looks at it from afar. `ranked` may hold everything that was read. Some countries are rarely in the news in
 * English. Then the last thing that was reported from there stands in, from `older`, and the app shows its age.
 */
export function landsFrom(ranked: Cluster[], stories: Story[], now: number, older: Doc[] = [], most?: number): Story[] {
  const has = new Map<string, number>(), one = (iso: string) => has.set(iso, (has.get(iso) ?? 0) + 1);
  for (const s of stories) if (s.countries[0] && !isSoft(s.topic)) one(s.countries[0]);
  // Also a country that fills half of the edition has something to tell about its towns and its people.
  const before = new Map(has), full = (iso: string) => Math.max(most ?? 0, (before.get(iso) ?? 0) + AT_HOME);
  const told = new Map<string, number>(), papers = new Map<string, number>(), isNew = teller(), out: { s: Story; points: number }[] = [];
  stories.forEach(isNew);
  // `pace` is how many hours of age cost one point.
  const fill = (list: Cluster[], hours: number, pace: number, least: (iso: string) => number, perPaper = 0) => {
    const by = new Map<string, { c: Cluster; points: number }[]>();
    for (const c of list) {
      const d = c.docs[0];
      if (now - c.newest > hours * 3.6e6 || wordCount(d.summary) < 12) continue;
      const land = placesOf(d.title, d.summary, c.countries === 1 ? d.country : undefined, c.outlets > 1 || !!d.home)[0];
      if (!land || !COUNTRIES[land] || (has.get(land) ?? 0) >= least(land)) continue;
      const topic = guessTopic(d.title, d.summary, d.topic), named = placesIn(d.title)[0];
      if (isSoft(topic) || isParty(d.title) || c.docs.every((x) => NO_NEWS.test(x.title))) continue;
      const words = new Set(tokens(d.summary)), fits = tokens(d.title).some((t) => words.has(t));
      const points = 2.4 * Math.log2(1 + c.outlets) + 0.8 * (1 - d.depth) - (now - c.newest) / 3.6e6 / pace + (topic === 'sport' ? -2.5 : topic === 'culture' ? -1 : 0) + (HARD.test(d.title) ? 2.2 : HARD.test(d.summary) ? 0.6 : 0) - (SOFT.test(d.title) ? 2.4 : 0)
        + (d.country === land ? 0.8 : 0) + (named === land ? 1 : named ? -2 : 0) + (d.picture ? 0.3 : 0) - (TALKS.test(d.title) ? 1.5 : 0) - (fits ? 0 : 1.2);
      by.set(land, [...(by.get(land) ?? []), { c, points }]);
    }
    for (const [land, l] of by) for (const { c, points } of l.sort((a, b) => b.points - a.points).slice(0, 12 + (most ?? 0) * 3)) {
      if ((has.get(land) ?? 0) >= least(land)) break;
      // One paper that writes a lot may not speak for the whole country.
      const paper = `${land} ${c.docs[0].outlet}`;
      if (perPaper && (papers.get(paper) ?? 0) >= perPaper) continue;
      const s = storyFrom(c, told);
      if (!s || s.countries[0] !== land || isSoft(s.topic) || NO_NEWS.test(s.headline) || !isNew(s)) continue;
      told.set(s.sources[0].outlet, (told.get(s.sources[0].outlet) ?? 0) + 1);
      papers.set(paper, (papers.get(paper) ?? 0) + 1);
      one(land);
      out.push({ s: { ...s, sources: s.sources.slice(0, 6) }, points });
    }
  };
  // First two from every paper. Only a country with few papers hears more from each of them.
  if (most) for (const n of [2, 5]) fill(ranked, 120, 18, full, n); else fill(ranked, 120, 18, (iso) => (BIG.has(iso) ? 2 : 1));
  fill(older.map((d) => ({ docs: [d], weights: new Map(), outlets: 1, countries: 1, newest: d.published, score: 0 })), (most ? 7 : 21) * 24, 48, (iso) => (isCountry(iso) ? (most ? 8 : 1) : 0), most ? 4 : 0);
  return out.sort((a, b) => b.points - a.points).map((x) => x.s);
}

/** This many more than the edition has, also from a country that already fills half of it. */
const AT_HOME = 22;
/** Up to this many stories from one country, with those of the edition. */
export const LAND_FULL = 24;
/** More from every country, for readers who made one a section of their own. It has a file of its own, so nobody else has to load it. */
/** Articles that do not belong to the story their words lead to only come together among themselves. */
const grouped = (news: Doc[], apart?: Set<string>): Cluster[] => (apart?.size ? [...group(news.filter((d) => !apart.has(d.id))), ...group(news.filter((d) => apart.has(d.id)))] : group(news));
export function moreFrom(news: Doc[], e: Pick<Edition, 'stories' | 'lands'>, now: number, older: Doc[] = [], apart?: Set<string>): Map<string, Story[]> {
  const out = new Map<string, Story[]>();
  for (const s of landsFrom(rank(grouped(news, apart), now), [...e.stories, ...(e.lands ?? [])], now, older, LAND_FULL)) out.set(s.countries[0], [...(out.get(s.countries[0]) ?? []), s]);
  return out;
}

export function editionFrom(news: Doc[], opinion: Doc[], now: number, want = 45, checks: Doc[] = [], older: Doc[] = [], apart?: Set<string>): Edition {
  const ranked = rank(grouped(news, apart), now);
  const memo = new Map<Cluster, Story | null>();
  const story = (c: Cluster) => {
    if (!memo.has(c)) memo.set(c, storyFrom(c));
    return memo.get(c) ?? null;
  };
  // One paper alone with a title that asks or argues is a comment that stands among the news.
  const tells = (c: Cluster) => !c.docs.every((d) => NO_NEWS.test(d.title) || (c.outlets === 1 && TALKS.test(d.title)));
  const usable = ranked.slice(0, want * 5).filter((c) => tells(c) && story(c) && !NO_NEWS.test(story(c)!.headline));
  const chosen = choose(usable, want, (c) => story(c)!.topic, (c) => story(c)!.countries[0]);
  // Quiet parts of the world rarely reach the top on their own, so look further down the list for them.
  const near = new Map<Cluster, ReturnType<typeof regionOf>>();
  const isShow = (c: Cluster) => c.docs.filter((d) => d.topic === 'entertainment').length * 2 > c.docs.length;
  // The World page leaves films, music and games out, so they do not count for a part of the world here either.
  const partOf = (c: Cluster) => {
    if (!near.has(c)) near.set(c, (memo.has(c) ? story(c)?.topic === 'entertainment' : isShow(c)) ? undefined : regionOf((memo.has(c) ? story(c)?.countries : placesIn(c.docs[0].title, c.docs[0].summary))?.[0] ?? ''));
    return near.get(c);
  };
  const further = ranked.filter((c) => tells(c) && (memo.has(c) ? !!story(c) : wordCount(c.docs[0].summary) >= 12));
  const whole = coverWorld(chosen, further, partOf, LEAST_PER_REGION, want);
  const spread = spreadOut(whole, further, (c) => ({ outlets: c.outlets, outlet: c.docs[0].outlet, part: partOf(c) }), LEAST_PER_REGION);
  const shows = takeTurns(further.filter((c) => isShow(c) && !spread.includes(c)).map((c) => ({ c, outlet: c.docs[0].outlet, country: c.docs[0].country, publishedAt: new Date(c.newest).toISOString() })), 2, 60, 6).map((x) => x.c);
  // Then what the sections still need. An outlet may bring two of them, so no section sounds like one paper.
  const inside = new Set(spread), have = new Map<Topic, number>(), from = new Map<string, number>(), extra: Cluster[] = [];
  for (const c of spread) { const t = story(c)?.topic; if (t) have.set(t, (have.get(t) ?? 0) + 1); }
  for (const c of further) {
    const d = c.docs[0], t = guessTopic(d.title, d.summary, d.topic), least = LEAST_PER_TOPIC[t], key = `${t} ${d.outlet}`;
    if (!least || (have.get(t) ?? 0) >= least || inside.has(c) || (from.get(key) ?? 0) >= 2 || isParty(d.title) || story(c)?.topic !== t) continue;
    extra.push(c);
    have.set(t, (have.get(t) ?? 0) + 1);
    from.set(key, (from.get(key) ?? 0) + 1);
  }
  const life = takeTurns(ranked.filter((c) => c.docs[0].topic === 'lifestyle' && !inside.has(c) && now - c.newest < 72 * 3.6e6 && wordCount(c.docs[0].summary) >= 12 && !NO_LIFE.test(`${c.docs[0].title} ${c.docs[0].url}`) && story(c)?.topic === 'lifestyle')
    .map((c) => ({ c, outlet: c.docs[0].outlet, country: c.docs[0].country, publishedAt: new Date(c.newest).toISOString() })), 2, LEAST_LIFE, 6).map((x) => x.c);
  // Two clusters can still tell the same news. Then the first one stays.
  const mixed = [...spread, ...extra, ...life, ...shows.slice(0, Math.max(0, LEAST_SHOW - spread.filter(isShow).length))].reduce<Cluster[]>((out, x) => (out.some((y) => sameNews(y.docs[0].title, x.docs[0].title)) ? out : [...out, x]), []);
  const isNew = teller();
  const told = new Map<string, number>();
  const made = mixed.flatMap((c) => {
    const s = storyFrom(c, told);
    if (!s || !isNew(s)) return [];
    told.set(s.sources[0].outlet, (told.get(s.sources[0].outlet) ?? 0) + 1);
    return [{ s, c, worth: c.score - 2.4 * (Math.log2(1 + c.outlets) - Math.log2(1 + s.outlets)) }];
  });
  // Every country has its own honours list. Together they looked like one big story, and the one that is left has two papers. It gets the place of a small one.
  const fell = made.filter((x) => x.s.outlets < x.c.outlets * 0.6), line = made.filter((x) => !fell.includes(x));
  for (const x of fell.sort((a, b) => b.worth - a.worth)) { const i = line.findIndex((y) => y.worth < x.worth); line.splice(i < 0 ? line.length : i, 0, x); }
  const stories = line.map((x) => x.s);
  const views = opinion.filter((d) => now - d.published < (d.magazine || SLOW.test(d.url) ? 21 : 7) * 864e5).map(opinionFrom).filter((o): o is Opinion => !!o)
    // One article can stand in two sections, and other papers print it as well. It comes once, from the place where it was written.
    .sort((a, b) => Number(b.outlet === BRIEF) - Number(a.outlet === BRIEF)).filter((o, i, all) => all.findIndex((x) => bareTitle(x.headline) === bareTitle(o.headline)) === i);
  const mags = takeTurns(views.filter((o) => o.kind === 'Magazine' && o.outlet !== BRIEF), 3, MOST_VIEWS.magazines, 24);
  // The first card, and every fourth one after it.
  mainPieces(views.filter((o) => o.kind === 'Magazine' && o.outlet === BRIEF)).forEach((o, n) => mags.splice(n * 4, 0, o));
  const opinions = [...takeTurns(views.filter((o) => o.kind !== 'Magazine'), 3, MOST_VIEWS.editorials, 12), ...mags];
  return {
    version: 1,
    generatedAt: new Date(now).toISOString(),
    mode: 'direct',
    counts: {
      outlets: new Set([...news, ...opinion].map((d) => d.outlet)).size,
      countries: new Set([...news, ...opinion].map((d) => d.country)).size,
      articles: news.length + opinion.length,
    },
    stories,
    lands: landsFrom(ranked, stories, now, older),
    opinions,
    facts: takeTurns(checks.filter((d) => now - d.published < 21 * 864e5).map(factFrom).filter((f): f is FactCheck => !!f), 3, 12),
  };
}
