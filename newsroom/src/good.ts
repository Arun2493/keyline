import { Cluster, Doc, group, rank, sameNews } from '../../src/lib/cluster';
import { NO_NEWS, storyFrom } from '../../src/lib/compose';
import { HARMLESS, themesOf } from '../../src/lib/rest';
import { sentences } from '../../src/lib/text';
import type { Story } from '../../src/types';
import { alike, meanings } from './meaning';
import type { Article } from './read';

const HOUR = 3.6e6;

/**
 * A page with nothing but good news. Most of it comes from sites that report only that, and the rest from all other papers: what is
 * good there shows in the words and in the meaning of the text together. Each of the two alone is wrong too often.
 */
const MOST = 24;
/** What good news sounds like, and what only looks like it: adverts, politics, shows, sport and advice. The last ones have a shadow in them. */
const LIKE = [
  'Rescuers saved a dog and it has a loving new home.', 'Scientists made a breakthrough that will help many people.', 'An endangered species is recovering and its numbers are growing.', 'Baby animals were born in the wild for the first time in decades.',
  'Volunteers cooked free meals for families in need.', 'A teenager raised money for charity to help others.', 'A village got clean water and a new school.', 'A brother and sister were reunited after many years apart.',
  'A girl became the first in her country to win an international award.', 'Many more children go to school than ten years ago.', 'A forest and a river were restored, and wildlife returned.', 'Solar power set a new record and bills got cheaper.',
  'A famous old building opened again after its restoration.', 'Strangers showed great kindness to a neighbour.', 'An elderly man fulfilled his lifelong dream.', 'A grandmother graduated from university at the age of 80.', 'Researchers discovered new species in the deep sea.', 'A town planted thousands of trees and opened a new park.',
  'Clean energy from sun and wind grew faster than ever before.', 'A young start-up turns waste into useful things and gives people work.', 'A small idea makes daily life easier for many people.',
];
const UNLIKE = [
  'A company launched a new product.', 'A celebrity announced a new film.', 'The president gave a New Year speech about unity.', 'The minister promised a better future for the nation.', 'A football team won the match.', 'Tips on how to save money this year.',
  'Shares rose on the stock market.', 'The best deals and discounts of the week.', 'Opinion: what we should do in the new year.', 'A singer released a new song and a music video.', 'The party prepares for the election.', 'The weather forecast for the weekend.',
  'A look back at the biggest stories of the year.', 'A company received an award for its services.', 'A man was charged by police.', 'Experts are worried about the future of the industry.', 'The government announced a new policy.', 'A television series returns with a new season.',
  'New Year celebrations and fireworks around the world.', 'Households pay more for energy.', 'A recipe for a family dinner.', 'A building faces an uncertain future.', 'The council discussed plans for a school.',
  'People were killed in an attack.', 'A family mourns after the death of their son.', 'A soldier came home from the war.', 'A patient fights against cancer.', 'People were injured in an accident.', 'A storm destroyed many houses.', 'An ancient grave was discovered.',
  'Companies cut down forest for plantations and mines.', 'Experts say that the rules have to change.', 'The best winter clothes to buy.', 'A new phone with a bigger battery.',
];
const GLAD = new RegExp([
  /\b(?:rescued|found|pulled|saved|freed|released) (?:\w+ ){0,3}(?:alive|safe(?:ly)?|unharmed)\b|\brescued? (?:after|from|by|dog|cat|pupp\w+|kitten|seal|whale|turtle)|\bsurviv(?:es|ed) (?:\w+ ){0,4}(?:fall|days|weeks|hours|against)\b|\breunit(?:es?|ed)\b|\bsaves? (?:the )?(?:life|lives|boy|girl|man|woman|baby|family|dog|cat|stranger)\b|\bfor ?ever home\b|\bthriv(?:es?|ing)\b|\bflourish\w*\b/,
  /\b(?:breakthrough|cured?|eradicat\w+|eliminat(?:es|ed) \w+|disease-free|cancer-free|polio-free|malaria-free|beats? cancer|life-?saving|restores? (?:sight|hearing|movement)|gift of life|kidney donation|(?:incidence|cases|deaths|homicides?|murders?|poverty|emissions|pollution|deforestation|hunger|smoking|road deaths|child mortality) (?:\w+ ){0,3}(?:declin\w+|fell|falls?|drops?|dropped|plung\w+|down)|(?:decline|drop|fall) in (?:\w+ )?(?:homicides?|crime|poverty|deaths|emissions|malaria|tuberculosis|smoking))\b/,
  /\b(?:to|in) the wild\b|\bcomeback\b|\brecover(?:s|ed|ing|y)\b|\brebound(?:s|ed|ing)?\b|\bhatch(?:es|ed|lings?)\b|\bno longer endangered\b|\breintroduc\w+\b|\bnew(?:ly)? (?:\w+ )?species\b|\brewild\w*\b|\brestor(?:es?|ed|ing|ation)\b|\breforest\w*\b|\bwater is returning\b|\breturns? after (?:\w+ ){0,3}(?:years|decades|century|absence)\b|\b(?:born|breeds?) (?:\w+ ){0,5}first time\b|\bfirst time in (?:\w+ ){0,5}(?:century|decades|years)\b/,
  /\b(?:volunteers?|donat(?:es?|ed|ions?)|kindness|kind-?hearted|generosity|good samaritans?|for charity|gives? back|helps? (?:\w+ ){0,3}(?:children|homeless\w*|students|families|refugees|elderly|neighbou?rs|patients)|community (?:kitchen|garden)|free (?:meals|school\w*|health\w*|tuition|surger\w+|books|rides?|treatment)|open(?:s|ed)? (?:their|her|his) homes?|for those (?:in need|experiencing))\b/,
  /\b(?:made|makes|making) history\b|\b(?:first|youngest|oldest) (?:ever )?(?:\w+ ){0,2}(?:woman|female|girl|person|student|blind|deaf|indigenous)\b|\bworld record\b|\bguinness\b|\bgraduat(?:es?|ed|ing) (?:at|aged)\b|\bdream come true\b|\blifelong dream\b|\b\d{2,3}-year-old (?:\w+ ){0,3}(?:who|runs?|learns?|graduates?|climbs?|completes?)\b/,
  /\b(?:opens?|opened|reopens?|reopened) (?:\w+ ){0,5}(?:museum|library|school|hospital|clinic|park|bridge|railway|trail|route|garden|watershed)\b|\b(?:museum|library|bridge|railway|trail|garden|park) (?:\w+ ){0,2}(?:reopens|reopened)\b|\bwins? (?:\w+ ){0,3}(?:designation|recognition|protection)\b|\binternational praise\b|\bheart-?warming\b|\buplifting\b|\bmiracle\b|\boverjoyed\b|\bhappy ending\b|\bgood news\b|\bfeel-good\b/,
].map((r) => r.source).join('|'), 'gi');
/** What no good news has in its headline. */
const SAD = /\b(?:kill\w*|dead|dies?|died|deaths? of|toll|murder(?:s|ed|er)\b(?! rate)|attacks?|attacked|victims?|abus\w+|arrest\w*|charged|accus\w+|alleg\w+|lawsuit|sues?|sued|trial|jail\w*|prison|sentenced|convict\w*|fraud|scam|corrupt\w*|backlash|outrage|slams?|slammed|fears?|feared|warns?|warning|crisis|threat\w*|cuts?|layoffs?|protest\w*|row|bans?|banned|injur\w+|wounded|shot|shooting|stab\w*|rape\w*|suicid\w*|storm|quake|blaze|explosion|disaster|traged\w+|tragic|mourn\w*|grief|funeral|tributes?|sanctions?|tariffs?|troops|military|army|hack\w*|stolen|theft|robb\w+|kidnap\w*|outbreak|epidemic|famine|starv\w*|evict\w*|collapse\w*|bankrupt\w*|loss(?:es)?|loses?|lost|fail(?:s|ed|ure)?|worst|controvers\w+|critic\w+|condemn\w*|resign\w*|sacked|scandal|delay\w*|shortage|struggl\w+|violen\w+|genocide|deport\w*|detain\w*|ceasefire|truce|gaza|ukraine|trump|putin|elections?|votes?|ministers?|ministry|politic\w*|senat\w*|mps?|party|drown\w*|uncertain\w*|unidentified|concerning|limbo|debts?|bills|challenges?|risks?|demand\w*|urges?|must|needs?|illegal|smuggl\w*|beheading\w*|nightmare|horror|hunt|depends?|pooches|disappear\w*|missing|demolition|lowest in|stillbirths?|problem\w*|bird flu|hangover|never walk|brink|battle|fight\w*|despite|but|ahead of|plans?|planned|proposal|could|may|should|review|special issue|photos of|horoscope|quotes?|quiz|podcast|newsletter|gift guide|in history|round-?up|roundup|week in|watch:|ad feature|sponsored|advertis\w*|deals?|discounts?|sale|celebrates? (?:its|their|\d+ years)|milestone|exclusive|report:|awards? (?:night|gala|ceremony))\b|^(?:why|how to|what|when|who|where|should|is|are|do|does|can|opinion|editorial|comment|analysis|\d+ (?:ways|things|tips|best|reasons|quotes))\b|\?$|^(?:re|letter):/i;
/**
 * The shadows: death, war, crime, accidents, disasters, illness, hunger and quarrels. This page does not speak of them at all, not even
 * in the small print and not when it ended well. So "Veteran, 101, gets his medal" and "Girl rings the bell after cancer" stay with the other news.
 */
const SHADOW = new RegExp([
  /\b(?:kill\w*|dead|deadly|deaths?|die[sd]?|dying|fatal\w*|lethal\w*|mortality|murder\w*|homicid\w*|manslaughter|suicid\w*|euthani\w*|funerals?|buri(?:ed|als?)|graves?|graveyards?|cemeter\w+|tombs?|mumm(?:y|ies|ified)|skeletons?|skulls?|(?:human|ancient|his|her|their) remains|cremat\w*|corpses?|coffins?|morgue|end[- ]of[- ]life|doulas?|mourn\w*|grie(?:f|v\w*)|bereav\w*|widow\w*|orphan\w*|obituar\w*|condolences?|memorials?|in memory of|passed away|passing of|legacy of the late|slaughter\w*|massacre\w*|ghosts?|haunt\w*|heartbr\w+|extinction)\b/,
  /\b(?:his|her|their|my|our|the) late (?!\w*(?:teens|twenties|thirties|forties|fifties|sixties|seventies|eighties|\d0s|night|summer|spring|autumn|winter|fall|stages?|start|goals?|arrival|afternoon|evening|morning|\d)\b)\w+|\blost (?:his|her|their|its|my|our|a|an) (?:\w+ )?(?:li(?:fe|ves)|sons?|daughters?|child(?:ren)?|baby|husband|wife|father|mother|dad|mum|mom|parents?|brothers?|sisters?|friends?|homes?|house|legs?|arms?|sight|hearing|battle|jobs?|everything)\b|\bloss of (?:his|her|their|a|an|life|lives)\b|\blost (?:everything|it all|at sea)\b/,
  /\b(?:wars?|war-\w+|post-?war|pre-?war|wartime|warfare|veterans?|military|army|armies|armed|troops?|soldiers?|navy|naval|marines|air force|battalion|regiment|warships?|warplanes?|fighter jets?|weapon\w*|guns?|gunfire|gunm[ae]n|rifles?|bullets?|bomb\w*|missiles?|grenades?|landmines?|explosives?|ceasefires?|truce|peace (?:deal|talks|process|treaty|accord|agreement|plan)|conflicts?|invasion|invad(?:e[sd]?|ing|ers)|occupied|siege|besieged|refugees?|displaced|asylum|exiled?|evacuat\w*|evacuees?|peacekeep\w*|hostages?|held captive|militants?|militias?|rebels?|insurgen\w*|jihad\w*|terror\w*|nazis?|holocaust|hiroshima|nagasaki|auschwitz|apartheid|slavery|slaves?|enslaved|genocide|gaza\w*|ukrain\w*|kyiv|west bank|hamas|hezbollah|houthis?|taliban|islamic state|al[- ]qaeda|coup|battle\w*|fight(?:s|ing|ers?|back)?|fought|combat\w*|attack\w*)\b/,
  /\b(?:crim(?:es?|inals?)|arrest\w*|prison\w*|jail\w*|inmates?|convict(?:s|ed|ion|ions)?|sentenced|lawsuits?|sue[sd]?|suing|alleg\w+|accus\w+|guilty|thefts?|thie(?:f|ves)|stole|stolen|steal\w*|robb(?:ed|ers?|ery|eries)|burglar\w*|fraud\w*|scam\w*|brib\w*|corrupt\w*|abus\w+|assault\w*|rap(?:e[sd]?|ists?)|molest\w*|harass\w*|bull(?:y|ied|ying|ies)|violen\w+|stabb\w+|shot (?:dead|by|in the|at)|shootings?|kidnap\w*|abduct\w*|traffick\w*|smuggl\w*|poach(?:ed|ers?|ing)|cartels?|gangs?|drug (?:dealers?|addict\w*|abuse|overdoses?|use|lords?)|addict\w*|overdos\w*|victims?|racis\w+|racially|discriminat\w*|segregat\w*|lynch\w*|execut(?:ed|ions?)|tortur\w*|illegal\w*|hack(?:ed|ers?|ing)|ransom\w*|detain\w*|deport\w*)\b/,
  /\b(?:accident\w*|crash\w*|collisions?|collid\w*|wreck\w*|shipwreck\w*|derail\w*|capsiz\w*|sank|sunk|sinking|drown\w*|fires?|blazes?|burn(?:s|ed|t|ing)?|arson\w*|explo(?:sions?|ded|des)|flood\w*|storms?|hurricanes?|cyclones?|typhoons?|tornado\w*|blizzards?|earthquakes?|quakes?|tsunamis?|landslides?|mudslides?|avalanches?|erupt\w*|droughts?|heat ?waves?|wildfires?|bushfires?|disasters?|disastrous|catastroph\w*|traged\w+|tragic\w*|emergenc(?:y|ies)|collaps\w*|injur\w*|wound\w*|missing|devastat\w*|poison\w*|near-miss\w*|ordeal)\b/,
  /\b(?:cancer\w*|tumou?rs?|leuka?emia|diseases?|ill|illness\w*|sick\w*|virus\w*|infect\w*|epidemics?|pandemics?|covid\w*|coronavirus|outbreaks?|malaria|tuberculosis|hiv|ebola|cholera|polio|measles|mpox|dengue|diabet\w*|dementia|alzheimer\w*|parkinson\w*|strokes?(?! of)|heart (?:attacks?|failure|disease|defects?|condition)|cardiac|comas?|paraly[sz]\w*|diagnos\w*|terminally|hospices?|palliative|chemo\w*|transplants?|surger(?:y|ies)|suffer\w*|pain|pains|painful\w*|chronic\w*|disorders?|syndromes?|depress(?:ion|ed|ive)|anxiety|mental (?:health|illness|well-?being)|trauma\w*|stillb\w*|miscarr\w*|premature(?:ly)?|intensive care|seizures?|patients?|symptoms?|epilep\w*|amput\w*|kidneys?|organ don\w+|dialysis|hospitali[sz]\w+|in hospital|life support)\b/,
  /\b(?:famine\w*|starv\w*|hunger|hungry|malnutri\w*|evict\w*|bankrupt\w*|layoffs?|laid off|job cuts|cris(?:is|es)|desperat\w*|struggl\w*|hardships?|despair\w*|outrage\w*|controvers\w*|protest\w*|scandal\w*|backlash|sanction(?:s|ed)|tariffs?|threat(?!ened (?:species|bird|plant|animal|frog|fish|turtle|habitat))\w*|fear(?:s|ed|ing)?|horr(?:or\w*|if\w*|ible)|nightmares?|cruel\w*|neglect\w*|dumped|abandoned (?:in|on|at|by|as|outside)|worst|warn(?:s|ed|ing|ings)?|condemn\w*|hatred|hate|angry|anger|trump|putin|netanyahu)\b/,
].map((r) => r.source).join('|'), 'i');
export const dark = (t?: string) => !!t && (SHADOW.test(t.replace(HARMLESS, ' ')) || /\bAIDS\b/.test(t));
/** The story without any shadow, or nothing when one falls on the news itself or on what a paper called it. */
export function bright(s: Story): Story | undefined {
  if ([s.headline, s.summary, s.picture?.caption, ...s.sources.map((x) => x.title)].some(dark)) return undefined;
  const fine = <T extends { text: string }>(l: T[] | undefined) => (l ?? []).filter((x) => !dark(x.text)), { why, context, facts } = s.known ?? {};
  const known = { ...(why && !dark(why.text) ? { why } : {}), context: fine(context), facts: fine(facts) };
  const { id, topic, show, countries, place, headline, summary, keyline, picture, sources, outlets, nations, publishedAt, updatedAt, toldAt } = s;
  return {
    id, topic, show, countries, place, headline, summary, keyline, picture, sources, outlets, nations, publishedAt, updatedAt, toldAt,
    points: s.points.filter((x) => !dark(x)), why: dark(s.why) ? '' : s.why, words: s.words.filter((w) => !dark(Object.values(w).join(' '))), ...(known.why || known.context.length || known.facts.length ? { known } : {}),
  };
}

/** Columns of the good news sites that are no news. */
const COLUMN = /\b(?:good news in history|horoscope|astrology|quote of the day|quotes? (?:about|to|for|on)|newsletter|podcast|quiz|gift guides?|best (?:books|gifts|podcasts|quotes)|this day in|weekly (?:good|digest|round)|what went right this week|here'?s what|top \d+|(?<![\d,.])\d{1,3} (?:\w+ ){0,3}(?:quotes|books|gifts|ways|tips|ideas|best|things|stories|good news|places|destinations)|how to|stuck)\b|\?$|^(?:why|opinion|watch|listen|sponsored|ad)\b/i;
const DULL = /^(?:sport|entertainment|lifestyle|business|politics)$/;

export interface Glad { doc: Article; n: number; own: boolean }
/** Which of the articles are good news, the best first. `own` are those of the sites that only report such. */
export async function glad(own: Article[], news: Article[], at: number, log: (s: string) => void): Promise<{ list: Glad[]; about: Map<string, Float32Array> }> {
  const text = (a: Doc) => `${a.title}. ${sentences(a.summary)[0] ?? ''}`.slice(0, 320), words = (t: string) => new Set((t.match(GLAD) ?? []).map((x) => x.toLowerCase())).size;
  const sad = (a: Doc) => SAD.test(a.title) || themesOf({ headline: a.title, summary: a.summary }).has('bad');
  // A text that is about something else belongs to the series, and not to this article.
  const stem = (t: string) => new Set((t.toLowerCase().match(/[a-z]{5,}/g) ?? []).map((w) => w.slice(0, 5))), fits = (a: Doc) => { const t = stem(a.summary.slice(0, 600)); return !/\bbest of 20\d\d\b/i.test(a.summary) && [...stem(a.title)].some((w) => t.has(w)); };
  const clear = (a: Doc) => !dark(`${a.title}. ${sentences(a.summary).slice(0, 3).join(' ')}`);
  const mine = own.filter((a) => a.title.split(/\s+/).length > 3 && !COLUMN.test(a.title) && !themesOf({ headline: a.title }).has('bad') && a.summary.length > 60 && fits(a) && clear(a));
  const others = news.filter((a) => a.lang === 'en' && at - a.published < 76 * HOUR && !DULL.test(a.topic ?? '') && a.summary.length > 70 && a.title.split(/\s+/).length > 4 && !NO_NEWS.test(a.title) && words(a.title) > 0 && !sad(a) && clear(a));
  const all = [...mine, ...others], v = await meanings([...LIKE, ...UNLIKE, ...all.map(text)], log), about = new Map<string, Float32Array>();
  const list = all.map((doc, i): Glad => {
    const isOwn = i < mine.length, base = words(doc.title) * 0.05 + words(doc.summary) * 0.015 + (doc.picture ? 0.03 : 0) - (at - doc.published) / HOUR / 900;
    if (!v) return { doc, own: isOwn, n: base + (isOwn ? 0.4 : 0.1) };
    const me = v[LIKE.length + UNLIKE.length + i], top = (from: number, to: number) => v.slice(from, to).map((x) => alike(x, me)).sort((a, b) => b - a), g = top(0, LIKE.length), o = top(LIKE.length, LIKE.length + UNLIKE.length);
    about.set(doc.id, me);
    return { doc, own: isOwn, n: base + g[0] * 0.6 + ((g[0] + g[1]) / 2) * 0.4 - o[0] * 0.75 + (isOwn ? 0.15 : 0) };
  });
  // Also a site with nothing but good news has a page about winter coats now and then.
  return { list: list.filter((x) => !v || x.n >= 0.2).sort((a, b) => b.n - a.n), about };
}

/** The page: two thirds from the sites of their own, as long as they have enough, and no paper and no country too often. */
export async function goodNews(own: Article[], news: Article[], stories: Story[], at: number, log: (s: string) => void): Promise<Story[]> {
  const { list, about } = await glad(own, news, at, log), score = new Map(list.map((x) => [x.doc.id, x] as const));
  // Three papers with the same wildcats are one story.
  const piles = rank(group(list.map((x) => x.doc)), at).map((c: Cluster) => ({ c, n: Math.max(...c.docs.map((d) => score.get(d.id)!.n)), own: c.docs.some((d) => score.get(d.id)!.own) })).sort((a, b) => b.n - a.n);
  const out: Story[] = [], papers = new Map<string, number>(), lands = new Map<string, number>(), seen: Float32Array[] = [], had = new Map(stories.flatMap((s) => s.sources.map((x) => [x.url, s] as const)));
  // The sites of their own fill up to two thirds. Where they have less, the other papers take the rest.
  const room = Math.max(MOST / 3, MOST - piles.filter((x) => x.own).length);
  let others = 0;
  for (const { c, own: mine } of piles) {
    if (out.length >= MOST) break;
    if (!mine && others >= room) continue;
    const old = c.docs.map((d) => had.get(d.url)).find(Boolean), told = old ?? storyFrom(c), s = told && bright(told), me = about.get(c.docs[0].id);
    if (!s || out.some((x) => x.id === s.id || sameNews(x.headline, s.headline)) || (me && seen.some((x) => alike(x, me) > 0.7))) continue;
    const paper = s.sources[0].outlet, land = s.countries[0] ?? '';
    if ((papers.get(paper) ?? 0) >= (mine ? 5 : 2) || (land && (lands.get(land) ?? 0) >= 6)) continue;
    papers.set(paper, (papers.get(paper) ?? 0) + 1);
    lands.set(land, (lands.get(land) ?? 0) + 1);
    if (me) seen.push(me);
    if (!mine) others++;
    out.push(s);
  }
  log(`Good news: ${out.length} stories, ${out.length - others} from sites that only report such, out of ${own.length} of their articles and ${news.length} others`);
  return out;
}
