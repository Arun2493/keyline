import { hash, sentences } from '../../src/lib/text';
import type { League, Match } from '../../src/types';
import { FULL } from './cricket';
import { Article, HOME_ONLY } from './read';
import type { State } from './state';
import { Club, CLUBS, Sport } from './teams';

/**
 * Results of matches, out of the reports that the papers write about them. Nobody lets an app show the official score tables for free,
 * but a result is a fact that every match report tells, and so each result here has the report that it comes from.
 * It counts only when both teams are known, when the words between them say who won, and when other reports do not tell another score.
 */
const esc = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
interface Book { re: RegExp; of: Map<string, Club> }
const BOOKS = new Map<Sport, Book>((Object.keys(CLUBS) as Sport[]).map((sport) => {
  const of = new Map<string, Club>();
  for (const c of CLUBS[sport]) for (const n of c.names) if (!of.has(n)) of.set(n, c);
  const names = [...of.keys()].sort((a, b) => b.length - a.length).map(esc);
  return [sport, { re: new RegExp(`(?<![\\p{L}\\d/-])(?:${names.join('|') || '(?!)'})(?![\\p{L}\\d])`, 'gu'), of }];
}));

/** What a report is about, when its feed does not say it. */
const SIGNS: [Sport, RegExp][] = [
  ['nfl', /\bNFL\b|\/nfl\/|\btouchdowns?\b|\bquarterback\b/], ['nba', /\bNBA\b|\/nba\//], ['nhl', /\bNHL\b|\/nhl\//], ['mlb', /\bMLB\b|\/mlb\//],
  ['cfb', /\b(college football|CFP|NCAA|(?:Rose|Sugar|Orange|Cotton|Peach|Fiesta|Gator|Citrus|ReliaQuest|Alamo|Holiday|Sun|Liberty|Texas|Las Vegas|Music City) Bowl)\b|\/college-football\/|\/ncf\//],
  ['cricket', /\b(cricket|wickets?|T20I?|ODI|innings|Big Bash|BBL|IPL|SA20|Ashes)\b|\/cricket\//i], ['rugby', /\b(rugby|Top 14|URC|Six Nations|Super Rugby|Prem Rugby|Champions Cup)\b|\/rugby/i],
  ['tennis', /\b(tennis|ATP|WTA|Grand Slam|United Cup|Davis Cup|Australian Open|Wimbledon|Roland Garros)\b|\/tennis\//i],
  ['football', /\b(football|soccer|Premier League|La ?Liga|Serie A|Bundesliga|Ligue 1|Champions League|Europa League|goals?|striker|midfielder|goalkeeper|FC|Cup of Nations|AFCON|FA Cup|Carabao|Championship|MLS|ISL)\b|\/football\/|\/soccer\//i],
];
/** Goals fall in many games, and nearly all of them have a championship. */
const OTHER_GAME = /\b(?:hockey|IIHF|world[ -]juniors?|NHL|basketball|handball|volleyball|water polo|softball|baseball|lacrosse|netball|kabaddi|futsal|floorball|curling|bandy|hurling|camogie|AFL|puck|NBA|WNBA|MLB|NFL|quarterback|darts|snooker|esports)\b/i;
const sportsOf = (d: Article): Sport[] => {
  if (d.part && d.part in CLUBS) return [d.part as Sport];
  const text = `${d.url} ${d.title}. ${d.summary.slice(0, 500)}`;
  return SIGNS.filter(([s, re]) => re.test(text) && !(s === 'football' && OTHER_GAME.test(text) && !/\b(?:football|soccer|premier league)\b/i.test(text))).map(([s]) => s);
};

const WIN = /\b(beat(?:s|ing)?|defeat(?:s|ed|ing)?|thrash\w*|crush\w*|hammer\w*|rout(?:s|ed)?|down(?:s|ed)|edg(?:e|es|ed|ing)|sees? off|saw off|seeing off|overc[ao]m(?:e|es|ing)|top(?:s|ped|ping)?|stun(?:s|ned|ning)?|upsets?|outlast(?:s|ed)?|holds? off|held off|holding off|past|over|knock(?:s|ed)? out|dump(?:s|ed)? out|sinks?|sank|shuts? out|blank(?:s|ed)|demoli\w+|cruis\w+|swat\w*|humbl\w+|outclass\w*|outscor\w+|wins?|winning|won|victor(?:y|ies)|triumph\w*|winners?|too (?:good|strong|much) for|dispatch\w*|maul(?:s|ed)|batter(?:s|ed)|pip(?:s|ped)?|roll(?:s|ed)? by|drub\w*|whip(?:s|ped)|smash\w*|destroy\w*|silenc\w+|downing|ease[sd]? by|trounc\w+|slip(?:s|ped)? by|turns? back)\b/i;
const LOSE = /\b(los(?:e|es|t|ing)\b|loss(?:es)?\b|falls? (?:to|at|short)|fell (?:to|at|short)|falling to|beaten (?:by|at)|defeat(?:ed)? (?:by|at|to|against)|(?:go|goes|went|going) down|slump\w*|(?:knocked out|thrashed|humbled|stunned|upset|crushed|edged|routed|held off|hammered|edged out|dumped out) by|crash\w* (?:out|to)|succumb\w*)/i;
const DRAW = /\b(draw(?:s|n|ing)?|drew|held|ties?|tied|stalemate|deadlock|shar(?:e|ed) the (?:points|spoils))\b/i;
/** These sentences speak of another match, or of one that is still to come or still on. */
const OTHER = /\b(aggregate|predict\w*|preview|odds|betting|bookmakers?|last (?:week|month|season|year|weekend|time)|last (?:January|February|March|April|May|June|July|August|September|October|November|December)|earlier (?:this|in)|previous(?:ly)?|reverse fixture|first leg|in (?:19|20)\d\d\b|since (?:19|20)\d\d|half-?time|at the break|win-loss|record of|improved to|dropped to|head-to-head|all-time|would|could|expected|will (?:face|host|play|meet)|if )\b/i;
const LIVE = /\blive\b(?! (?:in|up|with|on without))|\bLIVE\b|score(?:card)? updates|^watch\b|how to watch|line-?ups?|kick-?off time|team news/i;
/** Reports that only mention a match. What they say of it further down may be old. */
const ASIDE = /\b(panel|VAR|appeal|charged?|bans?|banned|investigat\w*|fined|transfers?|sign(?:s|ed|ing)?|injur(?:y|ies|ed)|contract|interview|column|podcast|ratings|rumou?rs?|gossip|news conference|target|linked|wants?|talks|deal|bid|sack(?:s|ed)?|preview|stats|facts)\b/i;
const YOUNG = /\b(U-?(?:15|16|17|18|19|20|21|23)s?|under-(?:1\d|2[0-3])s?|youth|reserves?|academy|legends|junior|B team|legends)\b/i;
/** What somebody expects is no result. */
const PICKS = /\b(picks?|predictions?|predicted|predicts?|odds|best bets?|preview|simulat\w+|prop bets?|how to watch|what time|schedule|probable|injury report|injuries|(?:game|open|live|discussion) thread|keys to|matchups?|what to watch|mailbag|power rankings?|mock draft|inactives|snap counts?|film (?:room|review)|roster|free agen\w+)\b/i;
/** Further down a report also tells of the last time the two met. */
const BEFORE = /\bweek \d+\b|\bthis season\b|\b(?:first|last|previous|earlier) (?:meeting|matchup|game|time)\b/i;
const WOMEN = /\b(women(?:['’]s)?|WSL|Lionesses|ladies|NWSL|WNBA|WBBL|WPL|Frauen|girls)\b/i;
/** The most and the least that each side can have, and the least of both together. */
const RANGE: Partial<Record<Sport, [number, number, number]>> = { football: [0, 13, 0], nhl: [0, 14, 1], nfl: [0, 73, 3], cfb: [0, 85, 3], nba: [62, 185, 140], mlb: [0, 29, 1], rugby: [0, 99, 3] };

interface Found { a: Club; b: Club; x?: number; y?: number; how?: string; home: boolean; sure: number }
const SCORE = /(?<![\d.,:/$£€₹-])(\d{1,3})\s?[-–—‑]\s?(\d{1,3})(?![\d:/%]|[-–]\d|\s?(?:per cent|percent|years?|minutes?|days?|weeks?|months?|games?|people|man\b|yard|metre|meter|point (?:lead|margin)|inch))/g;

/** "ASTON VILLA 2-5 LIVERPOOL: The hosts ..." is how some papers begin. */
const quiet = (s: string) => s.replace(/\b\p{Lu}{4,}(?:[ '’&-]+\p{Lu}{2,})*\b/gu, (w) => (w.length > 4 ? w.toLowerCase().replace(/(^|[ '’&-])(\p{L})/gu, (_, a, b) => a + b.toUpperCase()) : w));
const NUMBERS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'], COUNT = `\\d{1,3}|${NUMBERS.join('|')}`;
const BY = new RegExp(`\\bby (an innings(?: and \\d+ runs?)?|(?:${COUNT}) (?:runs?|wickets?))\\b`, 'i'), LEAD = new RegExp(`\\b(?:(${COUNT})[- ](run|wicket)s?|(innings))[- ](win|victory|triumph|success|thrashing|trouncing|rout|hammering|drubbing|demolition|defeat|loss|reverse)\\b`, 'i');
/** "by seven wickets" and "by 7 wickets" are the same. */
const margin = (t: string) => t.toLowerCase().replace(new RegExp(`^by (${NUMBERS.join('|')}) `), (_, w: string) => `by ${NUMBERS.indexOf(w) + 1} `);
/** Cricket tells who won and by how much, and a Test can end in a draw. */
function cricketIn(s: string, teams: { c: Club; i: number; end: number }[]): Found | undefined {
  const by = BY.exec(s);
  if (by) {
    const before = teams.filter((t) => t.end <= by.index), a = before[0], b = before.find((t) => t.c !== a?.c) ?? teams.find((t) => t.c !== a?.c);
    if (!a || !b) return undefined;
    const words = b.i > a.end ? s.slice(a.end, Math.max(b.i, Math.min(by.index, b.i))) : s.slice(a.end, by.index), lost = LOSE.test(words);
    if (!lost && !WIN.test(`${words} ${s.slice(b.end, by.index)}`)) return undefined;
    const how = margin(by[0]);
    return lost ? { a: b.c, b: a.c, how, home: false, sure: 2 } : { a: a.c, b: b.c, how, home: false, sure: 2 };
  }
  // "a 64-run victory over the Stars", "a 191-run defeat against South Africa"
  const lead = LEAD.exec(s);
  if (lead) {
    const end = lead.index + lead[0].length, a = teams.filter((t) => t.end <= lead.index).pop(), b = teams.find((t) => t.i >= end && t.c !== a?.c);
    if (!a || !b || /[.;]\s/.test(s.slice(a.end, b.i)) || b.i - end > 60) return undefined;
    const how = margin(lead[3] ? 'by an innings' : `by ${lead[1]} ${lead[2]}${/^(?:1|one)$/i.test(lead[1]) ? '' : 's'}`), lost = /^(defeat|loss|reverse)$/i.test(lead[4]) && !/^\s+(?:of|over)\b/i.test(s.slice(end));
    return lost ? { a: b.c, b: a.c, how, home: false, sure: 2 } : { a: a.c, b: b.c, how, home: false, sure: 2 };
  }
  if (new Set(teams.map((t) => t.c)).size !== 2) return undefined;
  const [a, b] = [teams[0], teams.find((t) => t.c !== teams[0].c)!];
  if (/\btest\b/i.test(s) && /\b(?:draws?|drawn)\b(?! (?:level|first blood|up\b|on\b|for\b|the series))/i.test(s) && !/\b(?:series|stumps|could|would|may|might|hope|heading|towards?)\b.{0,20}\bdraw/i.test(s)) return { a: a.c, b: b.c, how: 'draw', home: false, sure: 2 };
  const words = s.slice(a.end, b.i);
  return words.length < 40 && WIN.test(words) && !LOSE.test(words) && !/[.;:]\s|\b(?:toss|opt|elect|bat|bowl|day|session|series)\b/i.test(words) ? { a: a.c, b: b.c, how: 'won', home: false, sure: 1 } : undefined;
}
/** The match that one sentence tells of. In other languages only the plain form "A 2-1 B" counts, because we do not read the words between. */
export function matchIn(line: string, sport: Sport, plainOnly = false): Found | undefined {
  const s = quiet(line).replace(/\bNo\. ?(?=\d)/g, 'No '), book = BOOKS.get(sport)!, teams: { c: Club; i: number; end: number }[] = [];
  for (const m of s.matchAll(book.re)) { const c = book.of.get(m[0])!; teams.push({ c, i: m.index, end: m.index + m[0].length }); }
  if (new Set(teams.map((t) => t.c)).size < 2) return undefined;
  if (sport === 'cricket') return cricketIn(s, teams);
  const [least, most, both] = RANGE[sport] ?? [0, 99, 0];
  // "Lakers 112, Celtics 108", as the agencies in America write it
  for (const m of s.matchAll(/(\d{1,3}),? (?=\p{Lu})/gu)) {
    const a = teams.find((t) => s.slice(t.end, m.index) === ' '), b = teams.find((t) => t.i === m.index + m[0].length), y = b && /^\s(\d{1,3})\b/.exec(s.slice(b.end));
    if (a && b && y && a.c !== b.c) { const x = +m[1], z = +y[1]; if (x >= least && z >= least && x <= most && z <= most && x + z >= both) return { a: a.c, b: b.c, x, y: z, home: false, sure: 3 }; }
  }
  for (const m of s.matchAll(SCORE)) {
    const x = +m[1], y = +m[2], i = m.index, end = i + m[0].length;
    if (x < least || y < least || x > most || y > most || x + y < both) continue;
    const pens = /^\s?\(?\s?(?:(\d{1,2})[-–](\d{1,2}) )?(?:(?:on|after) )?(?:pens|penalties|p\))/i.exec(s.slice(end)), how = pens ? 'after penalties' : /^\s?\(?(?:a\.?e\.?t\.?|after extra time|in (?:double |triple )?overtime|OT\b|in OT|in (?:a )?shootout|SO\b)/i.exec(s.slice(end))?.[0].replace(/[()]/g, '').trim().replace(/^aet$|^a\.e\.t\.?$/i, 'after extra time').replace(/^(in )?OT$/, 'in overtime').replace(/^SO$|^in shootout$/, 'in a shootout');
    const left = teams.find((t) => t.end <= i && /^\s{1,2}$/.test(s.slice(t.end, i))), right = teams.find((t) => t.i >= end && /^\s?(?:\([^)]{2,22}\)\s)?$/.test(s.slice(end, t.i)));
    if (left && right && left.c !== right.c) return { a: left.c, b: right.c, x, y, how: how ?? (x === y && /^\s?\((?:\d{1,2}[-–]\d{1,2} )?(?:on |after )?(?:pens|penalties|p\))/i.test(s.slice(right.end)) ? 'after penalties' : undefined), home: true, sure: 3 };
    if (plainOnly) continue;
    // Otherwise the words between the two teams have to say who won.
    const before = teams.filter((t) => t.end <= i), after = teams.filter((t) => t.i >= end);
    const pairs: [typeof teams[number], typeof teams[number]][] = [];
    if (before.length > 1) { const b = before[before.length - 1], a = [...before].reverse().find((t) => t.c !== b.c); if (a) pairs.push([a, b]); }
    if (before.length && after.length && after[0].c !== before[before.length - 1].c && after[0].i - end < 46) pairs.push([before[before.length - 1], after[0]]);
    for (const [a, b] of pairs) {
      const words = (b.i < i ? s.slice(a.end, b.i) : `${s.slice(a.end, i)} ${s.slice(end, b.i)}`).replace(/\s+/g, ' ');
      // Another sentence, or a third name in between, and nobody knows whose goals these are.
      if (/[.;]\s/.test(words) || words.length > 90 || (b.i < i && s.slice(b.end, i).length > 60)) continue;
      const tail = b.i < i ? s.slice(b.end, i) : '', all = `${words} ${b.i < i ? tail : ''}`;
      if (x === y) { if (DRAW.test(all) || how) return { a: a.c, b: b.c, x, y, how, home: false, sure: 2 }; continue; }
      const hi = Math.max(x, y), lo = Math.min(x, y);
      if (/^['’]s?\s/.test(words) ? /\b(defeat|loss|losing|reverse|setback)\b(?! of)/i.test(words) : LOSE.test(words)) return { a: b.c, b: a.c, x: hi, y: lo, how, home: false, sure: 2 };
      if (WIN.test(words)) return { a: a.c, b: b.c, x: hi, y: lo, how, home: false, sure: 2 };
    }
    // "Knicks vs. Jazz: Anunoby scores 25 as New York wins 115-111"
    const names = [...new Set(teams.map((t) => t.c))], near = before[before.length - 1], words = near ? s.slice(near.end, i) : '';
    if (names.length === 2 && near && words.length < 30 && x !== y && !/[.;:]\s/.test(words)) {
      const other = names.find((c) => c !== near.c)!, hi = Math.max(x, y), lo = Math.min(x, y);
      if (LOSE.test(words)) return { a: other, b: near.c, x: hi, y: lo, how, home: false, sure: 2 };
      if (WIN.test(words)) return { a: near.c, b: other, x: hi, y: lo, how, home: false, sure: 2 };
    }
    // "Utah ends Miami's season with 35-18 Fiesta Bowl win"
    const then = s.slice(end, end + 40), first = teams[0];
    if (names.length === 2 && first.end <= i && x !== y && /^\s(?:[\p{L}’'-]+\s){0,3}?(?:win|victory|triumph)\b/iu.test(then) && !/[.;:]\s/.test(s.slice(first.end, i))) return { a: first.c, b: names.find((c) => c !== first.c)!, x: Math.max(x, y), y: Math.min(x, y), how, home: false, sure: 2 };
  }
  return undefined;
}

/** "Alcaraz beats Sinner 6-4 7-6 (5)" */
const WHO = "\\p{Lu}[\\p{L}'’.-]+(?: (?:de|van|der|von|del|da|dos|di)?\\s?\\p{Lu}[\\p{L}'’.-]+){0,2}", SETS = '\\d{1,2}[-–]\\d{1,2}(?:\\s?\\(\\d+(?:[-–]\\d+)?\\))?';
const TENNIS = new RegExp(`(${WHO}) (?:beat(?:s)?|defeat(?:s|ed)?|down(?:s|ed)?|overc[ao]me(?:s)?|sees? off|saw off|edge[sd]?|thrash(?:es|ed)?|stun(?:s|ned)?|upset(?:s)?|outlast(?:s|ed)?|past|over|ousts?|ousted|battles? past|rall(?:y|ies|ied) past) (?:(?:No\\.? ?\\d+|world|top|seed(?:ed)?|number|one|two|defending|champion|\\d+(?:st|nd|rd|th)|fellow|\\p{L}+ian|\\p{L}+ish) ){0,5}(${WHO})(?:,)? (?:in (?:straight|three|four|five) sets(?:,)? )?(${SETS}(?:,? (?:and )?${SETS}){1,4})`, 'u');

const LEAGUES: [RegExp, string, Sport?][] = [
  [/\bwomen['’]?s super league\b|\bWSL\b/i, 'Women’s Super League', 'football'], [/\b(women['’]s )?champions league\b/i, 'Champions League', 'football'], [/\beuropa league\b/i, 'Europa League', 'football'], [/\bconference league\b/i, 'Conference League', 'football'],
  [/\bFA Cup\b/, 'FA Cup', 'football'], [/\b(carabao|league|EFL) cup\b/i, 'League Cup', 'football'], [/\b(africa cup of nations|AFCON|CAN 20)\b/i, 'Africa Cup of Nations', 'football'], [/\basian cup\b/i, 'Asian Cup', 'football'], [/\bnations league\b/i, 'Nations League', 'football'], [/\bworld cup qualif/i, 'World Cup qualifying', 'football'], [/\bclub world cup\b/i, 'Club World Cup', 'football'], [/\bcopa del rey\b/i, 'Copa del Rey', 'football'], [/\bcoppa italia\b/i, 'Coppa Italia', 'football'], [/\bDFB[- ]Pokal|German Cup\b/i, 'German Cup', 'football'], [/\bcoupe de france\b/i, 'Coupe de France', 'football'],
  [/\bscottish premiership\b/i, 'Scottish Premiership', 'football'], [/\bpremier league\b/i, 'Premier League', 'football'], [/\bchampionship\b/i, 'Championship', 'football'], [/\bla ?liga\b/i, 'La Liga', 'football'], [/\bserie a\b/i, 'Serie A', 'football'], [/\bbundesliga\b/i, 'Bundesliga', 'football'], [/\bligue 1\b/i, 'Ligue 1', 'football'], [/\bsaudi pro league\b/i, 'Saudi Pro League', 'football'], [/\bs[üu]per lig\b/i, 'Süper Lig', 'football'], [/\b(indian super league|ISL)\b/, 'Indian Super League', 'football'], [/\b(MLS|major league soccer)\b/i, 'MLS', 'football'], [/\bA-League\b/, 'A-League', 'football'],
  [/\b(big bash|BBL)\b/i, 'Big Bash League', 'cricket'], [/\bIPL\b/, 'IPL', 'cricket'], [/\bSA20\b/, 'SA20', 'cricket'], [/\bILT20\b/i, 'ILT20', 'cricket'], [/\bBPL\b/, 'BPL', 'cricket'], [/\bPSL\b/, 'PSL', 'cricket'], [/\b(T20I?|twenty20)\b/i, 'T20', 'cricket'], [/\b(ODI|one-day)\b/i, 'One-day match', 'cricket'], [/\b(test match|(?:first|second|third|fourth|fifth|boxing day|new year['’]?s?) test|ashes|tests?)\b/i, 'Test match', 'cricket'],
  [/\bsix nations\b/i, 'Six Nations', 'rugby'], [/\bchampions cup\b/i, 'Champions Cup', 'rugby'], [/\b(URC|united rugby championship)\b/i, 'United Rugby Championship', 'rugby'], [/\btop 14\b/i, 'Top 14', 'rugby'], [/\bprem(?:iership)?\b/i, 'Premiership Rugby', 'rugby'],
  [/\bplayoffs?\b/i, 'Playoffs', 'cfb'], [/\b((?:Rose|Sugar|Orange|Cotton|Peach|Fiesta|Gator|Citrus|ReliaQuest|Alamo|Holiday|Sun|Liberty|Texas|Las Vegas|Music City|Pop-Tarts|Pinstripe|Armed Forces) Bowl)\b/, '$1', 'cfb'],
  [/\b(united cup|davis cup|australian open|roland garros|french open|wimbledon|us open|ATP Finals|WTA Finals|brisbane international|hopman cup|six kings slam|laver cup|billie jean king cup)\b/i, '$1', 'tennis'],
  [/\b((?:\p{Lu}[\p{L}'-]+ ){1,2}(?:Open|Masters|International|Classic|Championships))\b/u, '$1', 'tennis'],
];
const LAND: Record<string, string> = { GB: 'England', ES: 'Spain', IT: 'Italy', DE: 'Germany', FR: 'France', nation: 'National teams' };
function leagueOf(text: string, sport: Sport, a?: Club, b?: Club): string {
  for (const [re, name, only] of LEAGUES) { if (only && only !== sport) continue; const m = re.exec(text); if (m) return name === '$1' ? m[1].replace(/\b[a-z]/g, (c) => c.toUpperCase()).replace('Us ', 'US ').replace('Atp', 'ATP').replace('Wta', 'WTA') : name; }
  return sport === 'football' && a && b && !text.startsWith('~') ? (a.land === b.land ? LAND[a.land] ?? '' : a.land !== 'XX' && b.land !== 'XX' ? 'Europe' : '') : '';
}
/** What most readers ask for comes first. */
const WEIGHT: Record<string, number> = { 'Champions League': 9, 'Premier League': 8, 'World Cup qualifying': 8, 'Africa Cup of Nations': 8, 'La Liga': 7, 'Serie A': 6, Bundesliga: 6, 'Ligue 1': 5, 'FA Cup': 6, 'League Cup': 5, 'Test match': 7, T20: 6, 'One-day match': 6, IPL: 7, 'Six Nations': 7, Playoffs: 7, 'National teams': 6, 'Europa League': 6 };
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
/** The day of the match, when a sentence names the weekday. Nothing when that is long ago, because then the report looks back. */
const dayOf = (text: string, published: number): number | undefined => { const m = new RegExp(`\\b(${DAYS.join('|')})\\b`).exec(text); if (!m) return published; const back = (new Date(published).getUTCDay() - DAYS.indexOf(m[1]) + 7) % 7; return back > 3 ? undefined : published - back * 864e5; };

/** Readers outside Britain get a search for the match when only a video of the BBC reports it. */
const elsewhere = (m: Match): Match => (HOME_ONLY.test(m.url) ? { ...m, url: `https://news.google.com/search?q=${encodeURIComponent(`${m.a} ${m.b}`)}`, by: 'Google News' } : m);
interface Seen { m: Found; d: Article; sport: Sport; points: number; league: string; women: boolean; at: number }
const HOUR = 3.6e6, DAY = 24 * HOUR;
/** How many hours back a report counts. A league that plays once a week needs its last round. */
const BACK: Partial<Record<Sport, number>> = { nfl: 200, cfb: 200, rugby: 200, cricket: 130, football: 80, tennis: 60 };
/** In these leagues two teams can meet again the next day. */
const DAILY = new Set<string>(['nba', 'nhl', 'mlb']);
/** "Tied 17-17 at halftime": the match is still played, or the sentence tells of its middle. */
const HALFWAY = /\bhalf-?time\b|\bat the (?:half|break|interval|turn)\b|\b(?:after|through|entering|heading into|going into|at the end of|early in|late in|midway through) (?:the )?(?:(?:one|two|three|1|2|3|1st|2nd|3rd|4th|first|second|third|fourth|final|opening) )?(?:quarters?|periods?|half|innings?|sets?|frames?|day)\b|\b(?:1Q|2Q|3Q|4Q|Q[1-4])\b|\bin progress\b|\bstumps\b/i;
/** In these leagues somebody always wins. In the NFL a draw happens about once a year, and its reports call it a tie. */
const NO_DRAW = new Set<string>(['nba', 'nhl', 'mlb', 'cfb']);
const level = (sport: string, x?: number, y?: number, text = '') => x !== undefined && x === y && (NO_DRAW.has(sport) || (sport === 'nfl' && !/\b(?:ends?|ended|finish(?:es|ed)?|final) in (?:a |an )?(?:\w+ )?tie\b|\bovertime tie\b|\btie after overtime\b/i.test(text)));
/** All results that the reports of the last days tell. */
export function scoresFrom(docs: Article[], at: number): Match[] {
  const by = new Map<string, Seen[]>(), tennis: Match[] = [];
  for (const d of docs) {
    const age = (at - d.published) / HOUR;
    if (age > 200 || YOUNG.test(d.title) || PICKS.test(d.title) || (LIVE.test(d.title) && !/as it happened/i.test(d.title))) continue;
    const english = !d.lang || d.lang === 'en', sports = (english ? sportsOf(d) : (['football'] as Sport[])).filter((s) => age <= (BACK[s] ?? 52)), text = `${d.title}. ${d.summary.slice(0, 700)}`;
    const lines = [d.title, ...sentences(d.summary).slice(0, 3)];
    if (sports.includes('tennis')) {
      const i = lines.findIndex((l, k) => TENNIS.test(l) && (!k || (new RegExp(`\\b(${DAYS.join('|')})\\b`).test(l) && dayOf(l, d.published) !== undefined) || (/\b(?:finals?|semi-?finals?|quarter-?finals?|round|opener)\b/i.test(l) && !/\b(?:19|20)\d\d\b|\blast (?:year|season|month|week)\b/i.test(l)))), m = i < 0 ? null : TENNIS.exec(lines[i]);
      if (m) { const last = (x: string) => x.replace(/^(?:No|World|Top|Defending|Former|Britain|British)\b\.?\s*/, '').trim(), family = (x: string) => x.split(' ').slice(-1)[0]; const a = last(m[1]), b = last(m[2]); tennis.push({ id: hash(`tennis ${family(a)} ${family(b)}`), sport: 'tennis', league: leagueOf(text, 'tennis'), a, b, how: m[3].replace(/–/g, '-').replace(/,? and /, ' ').replace(/,/g, ''), at: new Date(d.published).toISOString(), url: d.url, by: d.outlet, n: 1 }); continue; }
    }
    sports: for (const sport of sports) {
      if (sport === 'tennis') continue;
      for (const [i, l] of lines.entries()) {
        if (l.length > 420 || (i && (OTHER.test(l) || BEFORE.test(l) || ASIDE.test(d.title)))) continue;
        if (sport !== 'cricket' && sport !== 'football' && HALFWAY.test(l)) { if (!i) break; continue; }
        if (sport === 'football' && !i && /\b(?:half-?time|at the break|at the interval)\b/i.test(l)) break;
        const m = matchIn(l.replace(/[‘’]/g, '’').replace(/\s+/g, ' ').replace(d.lang === 'de' ? /(?<=\s)(\d{1,2}):(\d{1,2})(?=\s)/g : /(?!)/g, '$1-$2'), sport, !english);
        // A headline tells the result of today. A sentence further down can look back to another day.
        const when = i ? dayOf(l, d.published) : d.published;
        if (!m || when === undefined || level(sport, m.x, m.y, text)) continue;
        const women = WOMEN.test(`${d.title} ${d.url} ${l}`), key = [sport, women, ...[m.a.name, m.b.name].sort()].join('|');
        by.set(key, [...(by.get(key) ?? []), { m, d, sport, points: m.sure * (i ? 1 : 2), league: leagueOf(`${text} ${d.url.replace(/[-/]/g, ' ')}`, sport, m.a, m.b), women, at: when }]);
        break sports;
      }
    }
  }
  const out: Match[] = [];
  for (const [key, all] of by) {
    // The same two teams can meet twice in a few days, and a paper can be wrong. The score with the most reports stands.
    const votes = new Map<string, Seen[]>(), tell = (x: Seen) => (x.m.x === undefined ? (x.m.how === 'draw' ? 'draw' : x.m.a.name) : [x.m.a.name, x.m.b.name].sort().map((n) => (n === x.m.a.name ? x.m.x : x.m.y)).join('-'));
    for (const x of all) votes.set(tell(x), [...(votes.get(tell(x)) ?? []), x]);
    const near = (DAILY.has(all[0].sport) ? 20 : 34) * HOUR, groups = [...votes.values()].map((l) => ({ l, p: l.reduce((n, x) => n + x.points, 0), t: Math.min(...l.map((x) => x.at)) })).sort((a, b) => b.p - a.p);
    for (const best of groups) {
      // One sentence deep in one report is not enough, and nobody knows who is right when two scores have as many reports.
      if (best.p < 4 || groups.some((g) => g !== best && Math.abs(g.t - best.t) < near && g.p > best.p * 0.7)) continue;
      const list = best.l.sort((a, b) => b.points - a.points || a.d.published - b.d.published), top = list.find((x) => x.m.home) ?? list[0], video = (x: Seen) => (/\/videos?\//.test(x.d.url) ? 1 : 0), report = [...list].sort((a, b) => video(a) - video(b) || b.points - a.points || a.d.depth - b.d.depth)[0];
      const leagues = new Map<string, number>(); for (const x of list) if (x.league) leagues.set(x.league, (leagues.get(x.league) ?? 0) + (Object.values(LAND).includes(x.league) || x.league === 'Europe' ? 0.1 : 1));
      const league = [...leagues].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '', papers = new Set(list.map((x) => x.d.outlet)).size, how = list.find((x) => x.m.how && x.m.how !== 'won')?.m.how ?? list.find((x) => x.m.how)?.m.how;
      out.push({ id: hash(`${key} ${new Date(best.t).toISOString().slice(0, 10)}`), sport: top.sport, league: top.women && !/women/i.test(league) ? `${league}${league ? ', ' : ''}women` : league, a: top.m.a.name, b: top.m.b.name, x: top.m.x, y: top.m.y, how, at: new Date(best.t).toISOString(), url: report.d.url, by: report.d.outlet, n: papers });
    }
  }
  const seen = new Set<string>(), sets = tennis.sort((a, b) => `${b.a}${b.b}`.length - `${a.a}${a.b}`.length).filter((t) => !seen.has(t.id) && seen.add(t.id)).slice(0, 20);
  return [...out, ...sets];
}

/** A Test takes up to five days, and papers name another day of it than the list. Shorter matches can follow each other from one day to the next. */
const reach = (m: Match, wide: number) => (/^Test match/.test(m.league) ? 110 : wide) * HOUR;
const women = (m: Match) => /women/i.test(m.league), pair = (m: Match) => [m.a, m.b].sort().join('|'), apart = (a: Match, b: Match) => Math.abs(Date.parse(a.at) - Date.parse(b.at));
/** The list knows the margin and the score, and the report is what people want to read. */
export function withLists(reports: Match[], lists: Match[]): Match[] {
  const used = new Set<Match>(), out = lists.map((o) => {
    const r = reports.filter((x) => x.sport === 'cricket' && !used.has(x) && women(x) === women(o) && pair(x) === pair(o) && (x.a === o.a || o.how === 'draw') && apart(x, o) < reach(o, 42)).sort((a, b) => apart(a, o) - apart(b, o))[0];
    if (r) used.add(r);
    return r ? { ...o, url: r.url, by: r.by, n: Math.max(o.n, r.n) } : o;
  });
  return [...out, ...reports.filter((r) => !used.has(r) && !(r.sport === 'cricket' && (r.how === 'won' || lists.some((o) => pair(o) === pair(r) && women(o) === women(r) && apart(o, r) < reach(o, 42)))))];
}

/** Reports of a match rarely name its league, or name another one in passing. Two teams of the same table have met in that league, unless a cup is named. */
export function leaguesFrom(scores: Match[], tables: League[]): Match[] {
  const loose = new Set(['', 'Championship', 'Europe', 'Playoffs', ...Object.values(LAND)]), all = tables.filter((t) => t.sport === 'football' && t.name !== 'Champions League').map((t) => ({ name: t.name, teams: new Set(t.rows.map((r) => r.team)) }));
  return scores.map((m) => { const t = m.sport === 'football' && loose.has(m.league) ? all.find((x) => x.teams.has(m.a) && x.teams.has(m.b)) : undefined; return t ? { ...m, league: t.name } : m; });
}

/** How many days a result stays. Of a sport that pauses the last ones stay longer, so that its page is not empty. */
const KEEP: Record<string, number> = { nfl: 8, cfb: 8, rugby: 8, cricket: 6, football: 4, tennis: 3 }, SEASONS = new Set(['f1', 'motogp', 'golf', 'tennis']);
const worth = (m: Match, at: number) => (WEIGHT[m.league.replace(/, women$/, '')] ?? 2) + Math.min(m.n, 8) * 0.8 - (women(m) ? 1 : 0) - (m.sport === 'cricket' && /^(Test match|T20|One-day match)/.test(m.league) && !(FULL.has(m.a) && FULL.has(m.b)) ? 5 : 0) - Math.max(0, (at - Date.parse(m.at)) / DAY) * 1.3;
export function keepScores(state: State, found: Match[], at: number): Match[] {
  // Two teams can play again the next day, so what was found together stays as it is. Only what we knew before is compared with it.
  // The same two teams with the same score a day apart are one match that two papers date differently, and a tournament has one winner.
  const once = (a: Match, b: Match) => a.sport === b.sport && ((a.x !== undefined && pair(a) === pair(b) && women(a) === women(b) && (a.a === b.a ? a.x === b.x && a.y === b.y : a.x === b.y && a.y === b.x) && apart(a, b) < 44 * HOUR) || (SEASONS.has(a.sport) && !!a.league && a.league === b.league && a.by === 'Wikipedia' && b.by === 'Wikipedia' && apart(a, b) < 5 * DAY));
  const same = (a: Match, b: Match) => a.id === b.id || once(a, b) || (a.sport === b.sport && women(a) === women(b) && pair(a) === pair(b) && apart(a, b) < (a.sport === 'cricket' ? reach(a, 20) : (DAILY.has(a.sport) ? 20 : 34) * HOUR)), all: Match[] = found.filter((x, i) => !found.slice(0, i).some((y) => once(y, x)));
  // What we know now counts more than what we knew an hour ago, unless most of its reports have left the feeds since.
  for (const m of state.scores ?? []) { const i = all.findIndex((x) => same(x, m)); if (i < 0) all.push(m); else if (m.n > all[i].n + 1 && !all[i].xs) all[i] = m; }
  const kept: Match[] = [];
  for (const sport of new Set(all.map((m) => m.sport))) {
    const list = all.filter((m) => m.sport === sport && at - Date.parse(m.at) < (SEASONS.has(sport) ? 200 : 16) * DAY).sort((a, b) => Date.parse(b.at) - Date.parse(a.at)), fresh = list.filter((m) => at - Date.parse(m.at) < (KEEP[sport] ?? 2.2) * DAY);
    kept.push(...(fresh.length > 3 ? fresh : list.slice(0, Math.max(fresh.length, 6))));
  }
  state.scores = kept.slice(0, 400);
  return kept.sort((a, b) => worth(b, at) - worth(a, at)).slice(0, 180).map(elsewhere);
}
