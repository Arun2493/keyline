import type { Said } from '../types';
import { Doc, tokens } from './cluster';
import { placesIn } from './geo';
import { CAPTION, noPlace, sentences, withStops, wordCount } from './text';

/** What may come of it, and for whom. */
const COMES: [RegExp, number][] = [
  [/\b(could|may|might|would) (also |now |soon |further |effectively |eventually |still )?(prevent|lead|mean|force|make|push|cost|leave|trigger|spark|affect|hit|disrupt|reshape|change|end|open|allow|help|draw|deepen|worsen|raise|rise|fall|grow|spread|return|collapse|close|decide|delay|threaten|undermine|weaken|strengthen|become|bring|cause|limit|lose|face|shut|harm|hurt|damage|destabili[sz]e|escalate|expand|increase|reduce|cut|boost|drive|encourage|discourage|set|complicate|strain|squeeze|ease|shape|divide|unite|isolate|foreshadow|herald|signal|reignite|revive|jeopardi[sz]e|hamper|hinder|block|derail|stall|slow|speed|accelerate|redraw|reverse|erode|embolden|provoke|inflame|stoke|fuel|benefit|drag|plunge|send|turn|mark|create|protect|save|prolong|repeat|replace|wipe|upend|overwhelm|exacerbate|aggravate|dent|hobble|cripple)\b/i, 3],
  [/\b(threaten(s|ing) (to|the|its|their|his|her|our)|rais(e|es|ed|ing) (\w+ )?(concerns?|fears?|questions?|doubts?|hopes?|tensions?|pressure|the stakes)|fears? (of|that|over)|concerns? (that|over|about)|at (stake|risk)|in danger|\w+ means (that|the|an?|no|more|less|fewer|it|he|she|they|people|millions|thousands|some|many|most)|(paves?|paving) the way)\b/i, 3],
  [/\b(requires?|will (not |now |soon )?(have to|no longer|be able to|force|cost(?! (?:\p{Sc}|\d|about|around|up|between|just|only|\p{Lu}\p{L}{0,2}\.?\s?\d))|affect)|leav(e|es|ing) (\w+ ){0,4}(without|homeless|stranded)|accounts? for|accounting for|depends? on|relies on)\b/iu, 2],
  [/\b(consequences?|implications?|ripple effects?|knock-on|sets? a precedent|opens? the door|in the long (?:run|term)|for (?:years|decades|generations) to come|livelihoods?|a lifeline|turning point|marks? (?:a|the) (?:new|dramatic|significant|major|historic) (?:era|chapter|shift|change|phase)|(?:big|biggest|heavy|major|serious|severe|fresh|new) (?:blow|setback|test) (?:to|for)|a (?:blow|setback|test) (?:to|for))\b/i, 2],
];
/** How rare it is. That is a fact, and by itself it does not say what follows. */
const RARE: [RegExp, number] = [/\b(first (?!(?:\w+ed|came|was|seen|held) )\w+ (since|in)|(biggest|largest|worst|deadliest|highest|lowest|longest|strongest|heaviest|most \w+) (\w+ ){0,4}(since|ever|on record|in (years|decades|history|the world|the country))|unprecedented|turning point|landmark|major (step|blow|setback|test|shift))\b/i, 3];
/** Words that give a reason away: what may come of it, what changes, how rare it is. */
export const REASON: [RegExp, number][] = [
  ...COMES, RARE,
  [/\b(could|may|might|risks?|warn(s|ed|ing)?|pressure|crisis|shortages?|escalat\w+|setback|blow|impact|consequences?|expected to|likely to|worsen\w*|critical|crucial|key|criticism)\b/i, 1],
];
/** A sentence answers "why does it matter" when it says what follows, and not when it only tells one more fact. */
export const implies = (s: string) => points(s, COMES);
const rare = (s: string) => (RARE[0].test(s) ? 1 : 0);
/** How many died changes from hour to hour. The cover has the newest number, so no other one may stand beside it. */
const TOLL = /\b(kill(?:s|ed|ing)?|dead|died|dies|deaths?|death toll|bodies|perished|lost their lives)\b/i;
/** "The attack killed at least 155 people", in news without any dead, is about another attack. Without a date nobody knows which one. */
export const otherToll = (s: string, shown: string) => /\b(kill(?:s|ed|ing)?|dead|died|deaths?)\b/i.test(s) && /\d/.test(s) && !TOLL.test(shown) && s.search(DATES) < 0 && /^(?:The|This|That|At least|More than|About|Nearly|Some|\d)/.test(s);
/** Words that tell what came before. */
export const BEFORE: [RegExp, number][] = [
  [/\bsince (early |late |mid-?|the )?(\w+ )?(19|20)\d\d\b|\b(began|started|founded|formed|launched|signed|elected|introduced|established) (\w+ ){0,3}(in|on|after|last)\b|\b(\d+|two|three|four|five|six|seven|eight|nine|ten|\w+ty)[- ](year|month|week|decade)s?[- ](old|long|war|conflict|ago|campaign|siege)\b/i, 3],
  [/\b(the (day|week|month|year) before|(last|earlier this|the previous) (year|month|week|summer|winter|spring|autumn|season)|(years?|months?|weeks?) ago|decades?|for (years|months|decades)|has (long|been) |had (been|already|previously)|previously|formerly|(comes?|came|follow(s|ed)?) (as|after|amid|days|weeks|months|\w+ (days|weeks|months) after)|amid|in power)\b/i, 2],
  [/\b(after|already|again|still|second|third|latest|following)\b/i, 1],
];
export const points = (s: string, list: [RegExp, number][]) => list.reduce((n, [re, p]) => n + (re.test(s) ? p : 0), 0);
/** Numbers are facts: how many, how much, when. */
/** Years, dates and times are in every report. They are no facts by themselves. */
const DATES = /\b(19|20)\d\d\b|\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.? \d{1,2}\b|\b\d{1,2}(st|nd|rd|th)? (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\b|\b\d{1,2}[:.]\d\d ?([ap]\.?m\.?|GMT|UTC)?|\b\d{3,4} ?GMT\b|\b(?:last|past|next|previous|coming|first) \d+ (?:hours|days|weeks|months|years)\b/g;
/** "The White House confirmed that he had signed" is no fact without a number in it. */
const HAS_NUMBER = /\d|\b(?:two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|dozens?|hundreds|thousands|millions|billions|half|doubled?|tripled?|killed|injured|wounded|arrested|dead|died)\b/i;
export const numbers = (s: string) => !HAS_NUMBER.test(s.replace(DATES, '')) ? 0 : Math.min(3, s.replace(DATES, '').match(/\d[\d,.]*/g)?.length ?? 0) + (/\b(killed|injured|wounded|arrested|dead|died|percent|per cent|million|billion|km|kilomet\w+|miles|hectares|votes?|according to|confirmed)\b|%|\$|€|£/i.test(s) ? 1 : 0);

const COUNT: Record<string, string> = { two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9', ten: '10', eleven: '11', twelve: '12' };
/** The numbers of a sentence, also those in words, without years and dates. */
const figuresIn = (s: string) => [...(s.replace(DATES, '').match(/\d[\d,.]*\d|\d/g) ?? []), ...(s.toLowerCase().match(/\b(?:two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b/g) ?? []).map((w) => COUNT[w])].map((x) => x.replace(/,/g, ''));
const shared = (a: string, b: string) => {
  const A = new Set(tokens(a)), B = new Set(tokens(b));
  let n = 0;
  for (const t of A) if (B.has(t)) n++;
  return n / Math.max(1, Math.min(A.size, B.size));
};
/** "200 km", "26%", "$11 billion": how much, with its unit. */
const amounts = (s: string) => new Set([...s.replace(DATES, '').matchAll(/(\d[\d,.]*\d|\d{2,})\s?-?(km|kilomet\w+|miles?|met(?:re|er)s?|percent|per cent|pc|%|million|billion|trillion|people|flights|countries|prisoners|dollars)/gi)].map((m) => `${m[1].replace(/,/g, '')}${m[2].toLowerCase().replace(/^kilomet.*/, 'km').replace(/^(?:percent|per cent|pc)$/, '%').replace(/s$/, '')}`));
/** Two sentences that share many words, or begin alike, speak of the same thing: "Brent crude futures rose ..." and "Brent crude rose ...". */
export const sameThing = (a: string, b: string) => {
  if (shared(a, b) > 0.4) return true;
  // "Nearly 200 km from Srinagar" and "about 200 kilometres from Srinagar".
  const q = amounts(a), t = new Set(tokens(b));
  if (q.size && [...amounts(b)].some((x) => q.has(x)) && tokens(a).filter((x) => t.has(x)).length > 1) return true;
  const A = new Set(tokens(a).slice(0, 5));
  let n = 0;
  for (const t of new Set(tokens(b).slice(0, 5))) if (A.has(t)) n++;
  return n >= 3;
};
/** A site that speaks about itself, or sends the reader somewhere. */
const PROMO = /https?:|\bwww\.|@|\b(photo|image|watch|video|in short|read also|see also|also read):|^by \p{Lu}|\b(click|subscribe|sign up|newsletter|read more|follow us|file photo|getty|stay tuned|live (blog|updates|coverage)|as it happened|for more (analysis|on|details|information)|(is|are) joined by|our (correspondent|reporter|podcast)|(has|have) all the (updates|latest)|reports for (?:TODAY|NBC|CBS|ABC|CNN|Fox|MSNBC|Sky News|the BBC)|(?:NBC|CBS|ABC|CNN|MSNBC|Fox News|BBC|Sky News)['’]s \p{Lu}[\p{L}'’-]+ \p{Lu}[\p{L}'’-]+ (?:reports|explains|speaks|joins|talks|breaks|has (?:more|the))|the following is|view the (full|whole)|appeared first|here(’|')?s what|here are|this (article|story|report|post|page) (was|is|has|first|originally))\b/iu;
/** Somebody's own words are not a fact and do not explain what came before. */
export const QUOTE = /^["“‘']/;
/** "Police personnel stand guard on a snow-covered road": the words below a photo, and not what happened. */
const PHOTO = /^(?:(?:An?|The|Two|Three|Some|Several|Local|Young|Indian|Ukrainian|Russian|Israeli|Palestinian) )?(?:[\w-]+ )?(?:people|police(?: personnel| officers?)?|residents?|rescuers?|rescue workers?|emergency (?:workers?|services)|soldiers?|troops|workers?|m[ae]n|wom[ae]n|child(?:ren)?|boys?|girls?|protesters?|demonstrators?|supporters?|fans|revellers?|pedestrians?|commuters?|visitors?|tourists?|worshippers?|mourners?|relatives|firefighters?|volunteers?|villagers?|shoppers?|customers?|smoke|flames|fireworks|vehicles?|cars?|view|person|boats?|ships?) (?:[\w-]+ )?(?:stands?|walks?|sits?|looks?|poses?|gathers?|holds?|carry|carries|waves?|watch(?:es)?|rides?|rises?|clears?|inspects?|shovels?|waits?|pass(?:es)?|drives?|light(?:s)? up|explodes?|illuminate|embrace|cheer|dance|pray|queue|line up)\b/i;
/** Kind words of a ministry tell nothing about what happened. */
const POLITE = /\b(condolences|speedy recovery|sympath(?:y|ies) (?:to|with|for)|thoughts and prayers|wish(?:ed|es) (?:\w+ ){0,4}(?:recovery|happy|success)|season['’]s greetings|extend(?:ed|s)? (?:his|her|their|its) (?:greetings|wishes))\b/i;
/** "However," and "In fact," tie a sentence to the one before it. Alone it stands better without them. */
export const untied = (s: string) => { const t = s.replace(/^(?:However|Meanwhile|Moreover|Furthermore|Additionally|In addition|Nevertheless|Nonetheless|Still|Yet|Indeed|In fact|Notably|Separately|Also|Of course|Overall|Importantly|Significantly|And|But),\s+(?=\S)/, ''); return t === s ? s : t.charAt(0).toUpperCase() + t.slice(1); };
/** It only makes sense after the sentence before it, or it compares then with now. */
export const LEANING = /^(?:Its|Their|In (?:this|that) (?:context|case|way)|In response\b|One of (?:them|these)|None of (?:this|them|these)|Failure to do so|Nevertheless|Nonetheless|However|Still|The first (?:came|was|of)|The (?:second|other|latter|former)\b|It was the latest|Because of this|As a result|As such|At that|By then|Since then|Then|Therefore|Thus|Instead|Later|Afterwards?|For (?:example|instance)|Similarly|Likewise|Such|Both (?:men|women|sides|countries)|Neither|Not only)\b|\b(?:than when|today than|further (?:claimed|said|added|stated|noted|alleged))\b|^(?:\p{Lu}[\p{L}’'-]+ ){1,3}then \p{Ll}/iu;
/** What the workshop of a site left in its text, a day in front of a list, and a sentence without its subject: "The comprise 18 flights". */
const BROKEN = /^(?:…|\.\.\.)|\b(?:published|recorded|reached|drew|attracted)\b.{0,60}\b(?:articles|page ?views|views|readers|subscribers|followers)\b|(?:\b(?:is|are|was|were)n['’]t looking\b)|\blooking (?:so|pretty|rather) \p{Ll}|\bconfirm(?:s|ed)? (?:the )?trends? (?:observed|seen)\b|^[\p{Lu}][\p{L}\d -]{2,24}: (?:about |around |more than |nearly )?\d+(?:\.\d+)? ?(?:percent|per cent|%)|\bPost Date Override\b|\{\w+\}|^(?:January|February|March|April|May|June|July|August|September|October|November|December) \d{1,2}: |^(?:The|An?) (?:comprises?|is|are|was|were|has|have|had|will|said|says)\b|\bmade (?:the|this) (?:announcement|disclosure|remarks?|statement|comments?|revelation)s?\b/u;
/** What nobody has decided, and what somebody also said, is no reason why it matters. */
export const NO_REASON = /^No (?:final |formal )?decision\b|\b(?:said|says) (?:he|she|it|they) would not\b|^(?:\S+ ){1,4}also (?:dismissed|denied|rejected|said|told|thanked|praised)\b|\bchange (?:his|her|their|its) mind\b/i;
/** What one visitor of the cinema felt, and what the paper itself wrote last month, is no fact about the news. */
const STREET = /\bdeclined to (?:give|share|be (?:named|identified))\b|\b(?:wh?o|and) (?:only )?gave (?:only )?(?:his|her|their) (?:first|last|sur)\s?name\b|\bone (?:moviegoer|cinemagoer|shopper|passer-?by|onlooker|visitor|tourist|commuter|customer|fan|resident|local|spectator|diner|traveller|traveler) (?:in|who|said|told)\b|\b(?:previously|earlier) (?:reported|wrote|covered|published) (?:on|about|how|that)\b/i;
/** A writer who tells of himself and of his readers. What stands between quotation marks is somebody else. */
export const ofMine = (t: string) => STREET.test(t) || /\b(?:I|I['’]\w+|me|my|[Ww]e|[Ww]e['’]\w+|[Oo]ur|us)\b/.test(t.replace(/[“"][^”"]*[”"]|‘[^’]*’/g, ' '));
/** "Economic and unemployment data: Cyberattacks have hit ..." begins with the name of its part of the page. */
export const unlabelled = (s: string) => s.replace(/^\p{Lu}[\p{Ll}-]+(?: [\p{Ll}-]+){1,5}: (?=\p{Lu}\p{Ll}+ )/u, (m) => (/\b(?:say|says|said|warns?|warned|asks?|asked|tells?|told|adds?|added|writes?|wrote|is|are|was|were|has|have|had|will)\b/.test(m) ? m : ''));
/** Words of one side. A fact does not need them. */
const LOADED = /\b(?:(?:violating|offending) (?:oil )?(?:vessels?|tankers?|ships?|boats?)|imperium|imperialis(?:t|ts|tic|m)|gangster\w*|psychosis|psychopath\w*|lunatics?|madm[ae]n|scorned|soiled|shameful(?:ly)?|disgraceful(?:ly)?|despicable|monstrous|hypocri(?:sy|tes?|tical)|cowardly|barbaric|thuggish|warmonger\w*|stooges?|lackeys?|bloodthirsty|idiotic|idiots?|morons?|grotesque|sickening|unprovoked|so-called|genocidal|zionist (?:entity|regime|enemy)|(?:israeli |zionist )?occupation (?:forces|army|authorities)|israeli occupation|martyr(?:s|ed|dom)?|terrorist (?=houthi|hezbollah|hamas|regime|state|militia)|illegal (?:entity|invaders?)|possessing a functioning brain)\b/i;
/** What stands between quotation marks is somebody's own voice, and it says so. */
export const oneSided = (t: string) => LOADED.test(t.replace(/[“"][^”"]*[”"]|‘[^’]*’/g, ' '));
/** A whole sentence that makes sense on its own. A question is not a fact. */
export const whole = (s: string) => {
  const n = wordCount(s);
  return n >= 8 && n <= 36 && /[.!]["”’]?$/.test(s) && !/(\.\.\.|…)["”’]?$/.test(s) && !CAPTION.test(s) && !PHOTO.test(s) && !POLITE.test(s) && !LEANING.test(s) && (!/^(and|but|or|so|he|she|it|they|this|that|these|those|his|her|their|here|there|also)\b/i.test(s) || /^it('s| is| was) (the|an?)\b/i.test(s)) && !PROMO.test(s) && !BROKEN.test(s) && !oneSided(s) && (s.match(/["“”]/g)?.length ?? 0) % 2 === 0 && (s.match(/\(/g)?.length ?? 0) === (s.match(/\)/g)?.length ?? 0);
};

/** Says whether a sentence only tells once more what the cover says: most of the headline in other words, or nothing new. */
export function saidBy(shown: string, headline: string): (s: string) => boolean {
  const shownNumbers = new Set(figuresIn(shown)), cover = new Set(tokens(shown)), title = new Set(tokens(headline)), dead = TOLL.test(shown);
  return (s) => {
    const t = [...new Set(tokens(s))], old = t.filter((x) => cover.has(x)).length, head = t.filter((x) => title.has(x)).length;
    // "… killing 23 people and injuring 25" brings no new number, and half of its words are known.
    const n = figuresIn(s);
    return old >= t.length * 0.55 || (n.length > 0 && old >= t.length * 0.36 && n.every((x) => shownNumbers.has(x))) || (title.size > 2 && head >= title.size * 0.6) || t.length - old < 4 || (dead && TOLL.test(s));
  };
}
/** "43 Palestinians" next to "38 Palestinians": another number for the same thing, from an older or another report. */
export function clashes(s: string, shown: string): boolean {
  const pairs = (x: string) => [...x.replace(DATES, '').matchAll(/(\d[\d,.]*\d|\d|\b(?:two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b)\s+(?:(?:more|other|people|new|young|elderly|suspected|alleged|[a-z]+(?:an|ish|ese|ian)) )?([\p{L}-]{4,})/giu)].map((m) => [(COUNT[m[1].toLowerCase()] ?? m[1]).replace(/,/g, ''), m[2].toLowerCase().replace(/s$/, '')]);
  const mine = pairs(shown);
  return pairs(s).some(([n, what]) => mine.some(([k, w]) => w === what && k !== n) && !mine.some(([k, w]) => w === what && k === n));
}

const HOW_MANY = '(\\d[\\d,]*|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|twenty)', STATE: [string, string][] = [['missing', 'missing|unaccounted for'], ['hurt', 'injur(?:ed|ing|ies)|wound(?:ed|ing)|hurt'], ['away', 'displac(?:ed|ing)|evacuat(?:ed|ing|ions?)'], ['caught', 'arrest(?:ed|ing|s)|detain(?:ed|ing)'], ['saved', 'rescu(?:ed|ing)'], ['shut in', 'trapped'], ['ill', 'hospitali[sz]ed']];
const STATES = STATE.map(([key, w]) => [key, new RegExp(`\\b${HOW_MANY}\\s+(?:(?!and\\b|dead\\b|killed\\b)[\\p{L}-]+\\s+){0,3}?(?:${w})\\b|\\b${HOW_MANY}\\s+(?:(?!and \\d|dead\\b|killed\\b)[\\p{L}-]+\\s+){1,7}?(?:were|was|are|is|(?:have|has|had) been)\\s+(?:\\p{L}+ly\\s+)?(?:${w})\\b|\\b(?:${w})\\s+(?:at least |more than |about |around |nearly |almost |some |another |a further |over )?${HOW_MANY}\\b`, 'giu')] as const);
const statesIn = (t: string) => { const out = new Map<string, Set<string>>(); for (const [key, re] of STATES) for (const m of t.replace(DATES, ' ').matchAll(re)) { const n = (m[1] ?? m[2] ?? m[3]).toLowerCase(); out.set(key, (out.get(key) ?? new Set()).add(COUNT[n] ?? (n === 'one' ? '1' : n === 'twenty' ? '20' : n.replace(/,/g, '')))); } return out; };
/** "13 missing" beside "14 missing", and "arrested 43" beside "38 were arrested": how many they are changes from hour to hour. What is told about another year may have a number of its own. */
export function otherCount(a: string, b: string): boolean {
  if (/\b(?:19|20)\d\d\b|\b(?:last|previous|earlier) (?:year|month|week|attack|strike|accident)|\bago\b/i.test(a) !== /\b(?:19|20)\d\d\b|\b(?:last|previous|earlier) (?:year|month|week|attack|strike|accident)|\bago\b/i.test(b)) return false;
  const A = statesIn(a), B = statesIn(b);
  return [...B].some(([k, n]) => A.has(k) && ![...n].some((x) => A.get(k)!.has(x)));
}

/** "The city, home to 1.7 million people" in a report about Auckland says nothing about Sydney. Without the name only the right place may say it. */
const NAMELESS = /^(?:The|This) (?:city|town|village|country|nation|kingdom|republic|island|archipelago|state|province|region|capital|district)\b(?! of\b)/;
export const elsewhere = (s: string, its: string[], here: string[]) => its.length > 0 && NAMELESS.test(s) && !its.some((iso) => here.includes(iso));
/** "In Ghana the age is 18" and "South Africa's motorists could pay more" are about another country than the news. */
export const abroad = (s: string, here: string[]) => { const m = /^(?:In |Across )?(?:the )?((?:\p{Lu}[\p{L}'’.-]+\s+){1,3})/u.exec(s), at = m && here.length ? placesIn(m[1]) : []; return at.length > 0 && !at.some((iso) => here.includes(iso)); };

/** Some sites put a small headline in front of every paragraph: "Why it matters:", "The big picture:". */
export const SIGNPOST = /^(?:Why it matters|Driving the news|The big picture|The latest|The bottom line|The intrigue|The other side|Zoom (?:in|out)|Between the lines|State of play|Catch up quick|By the numbers|Flashback|Go deeper|Reality check|How it works|Yes, but|Context|Background|Details|Behind the scenes|What(?:['’]s| to| they['’]re| we['’]re)[^:]{2,22}|Threat level|Friction point|Follow the money|Breaking it down|Worth noting|Case in point|What happened|Key facts?)\s*:\s+/i;
export interface Told { why?: Said; before?: Said; facts: Said[]; points: string[] }
/**
 * Sorts what the outlets write about a story into the reason, what came before, the facts, and what others add.
 * Nothing here is written by the app: every sentence is an outlet's own, with its name and the way to it.
 */
export function explain(docs: Doc[], lead: Doc, shown: string): Told {
  const all: { s: string; d: Doc }[] = [];
  const known = new Set<string>();
  const cover = new Set(tokens(shown)), again = saidBy(shown, lead.title), here = placesIn(lead.title, lead.summary.slice(0, 300));
  for (const d of [...docs].sort((a, b) => a.depth - b.depth)) for (const x of sentences(withStops(noPlace(d.summary)))) {
    const s = untied(unlabelled(noPlace(x).trim().replace(SIGNPOST, ''))), key = s.toLowerCase();
    if (!whole(s) || ofMine(s) || known.has(key) || again(s) || otherCount(shown, s) || elsewhere(s, placesIn(d.title), here)) continue;
    known.add(key);
    all.push({ s, d });
  }
  const used: string[] = [];
  const fresh = (s: string) => used.every((u) => !sameThing(s, u));
  const take = (score: (s: string) => number, least: number, ok: (d: Doc) => boolean = () => true): { s: string; d: Doc } | undefined => {
    let best: { s: string; d: Doc } | undefined, top = least - 0.001;
    for (const x of all) {
      if (!ok(x.d) || !fresh(x.s)) continue;
      const v = score(x.s);
      // Of two good ones, the outlet that puts the story higher wins.
      if (v > top + (best ? 0.2 : 0)) { top = v; best = x; }
    }
    if (best) used.push(best.s);
    return best;
  };
  const said = (x: { s: string; d: Doc } | undefined): Said | undefined => (x ? { text: x.s, by: x.d.outlet, url: x.d.url } : undefined);
  // The reason has to speak of this story, so it shares a word with the cover.
  const near = (s: string) => tokens(s).some((t) => cover.has(t));
  const why = said(take((s) => (QUOTE.test(s) || NO_REASON.test(s) || !near(s) || implies(s) < 2 || abroad(s, here) ? 0 : points(s, REASON)), 2));
  const before = said(take((s) => (QUOTE.test(s) ? 0 : points(s, BEFORE)), 3));
  const facts: Said[] = [];
  for (let i = 0; i < 3; i++) { const f = said(take((s) => (QUOTE.test(s) || otherToll(s, shown) || abroad(s, here) ? 0 : numbers(s) + rare(s)), 1, (d) => facts.filter((x) => x.by === d.outlet).length < 2)); if (f) facts.push(f); }
  // Then the voices that have not been heard yet, one sentence each.
  const heard = new Set([lead.outlet, why?.by, before?.by, ...facts.map((f) => f.by)]), more: string[] = [];
  for (let i = 0; i < 3; i++) { const x = take(() => 1, 1, (d) => !heard.has(d.outlet) && !(lead.published - d.published > 20 * 3.6e6)); if (!x) break; heard.add(x.d.outlet); more.push(`${x.d.outlet}: ${x.s}`); }
  return { why, before, facts, points: more };
}
