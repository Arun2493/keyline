import type { BigNews, DayRecap, Edition, Opinion, Story, Topic, WeekRecap } from '../types';
import { tongue, tr } from './lang';
import { isHeld } from './pure';
import { topicName, TOPICS } from './topics';

/**
 * A break from some of the news. What the reader wants to rest from leaves every page for a day, a week or longer, and comes back by
 * itself. The countries stay on the maps.
 */
export type Theme = 'bad' | 'war' | 'crime' | 'accidents';
/** A theme, a topic, or a word of the reader: "word:Trump". */
export type Rest = Theme | `topic:${Topic}` | `word:${string}`;
/** What rests, and until when in milliseconds. For ever is 0. */
export type Breaks = Record<string, number>;

export const THEMES: { key: Theme; name: string }[] = [
  { key: 'bad', name: 'All bad news' }, { key: 'war', name: 'War' }, { key: 'crime', name: 'Crime' }, { key: 'accidents', name: 'Accidents and disasters' },
];
export const RESTS: Rest[] = [...THEMES.map((t) => t.key), ...TOPICS.map((t) => `topic:${t.key}` as const).filter((t) => /politics|business|sport|entertainment|tech/.test(t))];
export const restName = (r: string) => THEMES.find((t) => t.key === r)?.name ?? (r.startsWith('topic:') ? topicName(r.slice(6) as Topic) : r.slice(5));

/** Words that only sound like war, crime or harm. */
export const HARMLESS = /\b(?:trade|price|tariff|star|cold|culture|bidding|turf|class|streaming|chip|format|browser|console|talent|word|cola|ratings|tug[- ]of)[- ]wars?\b(?:[- ]era)?|\bwars? (?:of words|chests?|on (?:drugs|cancer|waste|plastic|smoking|obesity|poverty|tobacco|inflation|corruption))\b|\b(?:drone|light|air|fireworks?) (?:shows?|displays?)\b|\bbomb(?:shell|ogenesis|ay)\b|\bphotobomb\w*|\b(?:labou?r|rail|bus|transport|teachers?|nurses?|doctors?|pilots?|general|hunger|workers?|wage|pay|lightning) strikes?\b|\bstrikes? (?:a )?(?:deals?|gold|balance|out|rate|pose|chord)\b|\bsmash[- ]hit\b|\bhit (?:songs?|series|shows?|films?|movies?|singles?)\b|\b(?:stock )?market crash\b|\bcrash (?:course|test|diet)\b|\bkiller (?:whales?|app|feature)\b|\bdrop[- ]dead\b|\bdead (?:heat|sea|end|line)\b|\bdeadlines?\b|\bshoot(?:s|ing)? (?:stars?|for|begins?|wraps?|schedule)\b|\b(?:film|photo|video) shoot(?:ing)?\b|\bshooting (?:guard|percentage)\b|\bstorm(?:s|ed)? (?:into|to|past|back)\b|\bbrainstorm\w*|\bflood(?:s|ed)? of\b|\bfloodlights?\b|\bunder fire\b|\bfire(?:s|d)? (?:coach|manager|boss|staff|employees|ceo)\b|\bsave[sd]? lives\b/gi;
const WAR = /\b(?:wars?|wartime|warplanes?|warships?|warfront|air ?strikes?|drone (?:attacks?|strikes?)|missiles?|bomb(?:s|ed|ing|ings|ardment)?|shell(?:ed|ing)|troops|soldiers?|ceasefire|truce|hostages?|militants?|militias?|rebels?|insurgen(?:ts?|cy)|jihad\w*|invasion|invad(?:e[sd]?|ing)|hamas|hezbollah|houthis?|islamic state|isis|al[- ]shabaab|boko haram|prisoners? of war|pows?|front ?line|genocide|war crimes?|massacre[sd]?|(?:us|u\.s\.|israeli|russian|ukrainian|saudi|iranian|american|turkish|pakistani|indian|military|deadly|fresh|new|more|retaliatory) strikes?|strikes? (?:on|against|hits?|kills?|in) \p{Lu}|air defen[cs]es?|locked and loaded|nuclear (?:weapons?|warheads?|arsenal|test)|naval mines?|sea mines?|attack on (?:havana|kyiv|cuba|iran|israel|ukraine|gaza|yemen|taiwan)|military (?:operation|action|strikes?|offensive|escalation|coup|build-?up)|coup|snipers?|air raids?|aggression|ammunition|airspace|drones? (?:hits?|targets?|kills?|downed|shot|violat\w+|swarm)|(?:hit|struck|targeted|downed) by (?:a |\d+ )?drones?|drones? (?:\p{L}+ )?(?:could|would|may|to) (?:hit|target|strike)|s-[34]00s?|armed (?:groups?|clashes|conflict)|paramilitar\w+|peacekeepers? killed)\b/iu;
const WAR2 = /\b(?:military|army|armed forces|navy|air force|pentagon|defen[cs]e (?:minister|ministry|secretary)|weapons?|drones?|conflict|offensive|escalation|retaliat\w+|sanctions|siege|combat|fighters?|clash(?:es|ed)?|casualties|strikes?)\b/gi;
const CRIME = /\b(?:murder(?:s|ed|ers?|ing)?|homicides?|femicides?|stabb(?:ed|ing|ings)|gunm[ae]n|(?:mass|deadly|fatal|police|school) shootings?|shot (?:dead|and killed)|shoots? (?:dead|and kills?)|kidnap(?:s|ped|ping|pers?)?|abduct(?:s|ed|ion)|rap(?:e[sd]?|ist|ists)|sexual(?:ly)? (?:assault\w*|abus\w*|offen[cs]es?|misconduct|harass\w*)|child abuse|paedophile|pedophile|robb(?:ed|ery|eries|ers?)|burglar\w*|theft|stolen|smuggl(?:ed|ers?|ing)|traffick(?:ed|ers?|ing)|drug (?:lords?|cartels?|busts?|gangs?|ring)|cartels?|gangs?|gangsters?|manhunt|fugitives?|suspects?|arrest(?:s|ed|ing)?|detained|charged with|indict(?:ed|ment)|convict(?:ed|ion)|sentenced|jailed|life in prison|death (?:row|penalty|sentences?)|execut(?:ed|ions?)|behead\w*|arson(?:ist)?|fraud(?:ster)?s?|scam(?:s|mers?)?|embezzl\w+|terror(?:ist)? (?:attacks?|plots?|suspects?)|serial killers?|killers?|lynch\w*|hack(?:ed|ers?|ing)|ransom\w*)\b/i;
const HARM = /\b(?:crash(?:es|ed)?|collision|collid(?:es?|ed)|derail\w*|plunges?|plunged|overturn(?:s|ed)|capsiz\w+|sinks?|sank|sunk|shipwreck|drown(?:s|ed|ing|ings)?|earthquakes?|quakes?|tsunamis?|flood(?:s|ed|ing)?|flash floods?|landslides?|mudslides?|avalanches?|(?:winter|powerful|tropical|deadly|severe|massive|snow|ice|hail|dust) ?storms?|storms? (?:hits?|kills?|batter\w*|lash\w*|slam\w*|pummel\w*|drench\w*|chaos)|hurricanes?|cyclones?|typhoons?|tornado(?:es)?|blizzards?|wild ?fires?|bush ?fires?|blazes?|fires? (?:kills?|rips?|tears?|destroys?|breaks? out|engulf\w*|guts?)|(?:deadly|house|bar|nightclub|apartment|hotel|factory|forest|warehouse) fires?|explosions?|explod(?:es?|ed)|eruptions?|volcan\w+|collaps(?:es?|ed) (?:building|bridge|roof|wall|on)|(?:building|bridge|roof|wall|mine|stage) collaps(?:es?|ed)|stampede|crush(?:ed)?|electrocut\w+|heat ?waves?|droughts?|famine|disasters?|tragedy|tragic|outbreaks?|epidemic|ebola|cholera|measles|death toll)\b/i;
const DEATH = /\b(?:kill(?:s|ed|ing|ings)?|dead|deadly|dies|died|dying|deaths?|fatal(?:ly|ities)?|bod(?:y|ies) (?:of|found|recovered)|suicides?|funerals?|mourn(?:s|ed|ers?|ing)?|bereaved|grie(?:f|ving|ves?)|victims?|wounded|injur(?:ed|es|ies)|missing (?:\p{L}+ )?(?:people|persons?|man|woman|girl|boy|child|children|hikers?|tourists?|seafarers?|sailors?|plane|boat)|starv\w+|torment\w*|tortur\w+|abus(?:e[sd]?|ive)|atrocit\w+|slaughter\w*|stranded|terrified|horrif\w+|horror|nightmare|famine|hunger|suffer(?:s|ed|ing)?|evict\w*|homeless\w*|layoffs?|mass(?:ive)? job cuts)\b/iu;

type Piece = { headline: string; summary?: string; text?: string; topic?: Topic; countries?: string[]; place?: string };
const made = new WeakMap<object, Set<string>>();
/** What a story is about, as far as somebody could want a break from it. The headline decides. The first sentence only counts where the headline leaves it open. */
export function themesOf(x: Piece): Set<string> {
  const had = made.get(x);
  if (had) return had;
  const out = new Set<string>(), head = x.headline.replace(HARMLESS, ' '), body = (x.summary ?? x.text ?? '').slice(0, 260).replace(HARMLESS, ' '), all = `${head}. ${body}`;
  const soft = x.topic === 'sport' || x.topic === 'entertainment' || x.topic === 'lifestyle';
  if (WAR.test(head) || (!soft && WAR.test(body) && ((all.match(WAR2)?.length ?? 0) > 1 || WAR2.test(head)))) out.add('war');
  WAR2.lastIndex = 0;
  if (CRIME.test(head) || (!soft && CRIME.test(body) && DEATH.test(all))) out.add('crime');
  if (HARM.test(head) || (!soft && HARM.test(body) && DEATH.test(all))) out.add('accidents');
  if (out.size || DEATH.test(head) || (!soft && DEATH.test(body))) out.add('bad');
  if (x.topic) out.add(`topic:${x.topic}`);
  made.set(x, out);
  return out;
}

const graves = new WeakMap<Story, boolean>();
/** A story about deaths, war, crime or a disaster. Nothing moves on its pages. A story from a paper in another language cannot be read here, so it stays still as well. */
export function isGrave(s: Story): boolean {
  let g = graves.get(s);
  if (g === undefined) {
    const all = [s.headline, s.summary, ...s.points, ...(s.known?.facts ?? []).map((f) => f.text), ...(s.trail ?? []).map((x) => x.text), s.known?.why?.text ?? ''].join('. ').replace(HARMLESS, ' ');
    graves.set(s, (g = themesOf(s).has('bad') || DEATH.test(all) || !/\b(?:the|of|and|with|for)\b/i.test(`${s.headline} ${s.summary}`)));
  }
  return g || (tongue() !== 'en' && tr(s.headline) === s.headline);
}

/** What rests right now. */
export const resting = (b: Breaks | undefined, at: number): string[] => Object.entries(b ?? {}).filter(([, until]) => !until || until > at).map(([k]) => k);
const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
/** A test for one piece: does it rest? The words of the reader count in the headline, in the text and in the name of the place. */
export function restTest(keys: string[], own: (t: string) => string = (t) => t): (x: Piece) => boolean {
  const words = keys.filter((k) => k.startsWith('word:')).map((k) => fold(k.slice(5)).trim()).filter(Boolean), rest = keys.filter((k) => !k.startsWith('word:'));
  const has = (text: string) => words.some((w) => { for (let i = text.indexOf(w); i >= 0; i = text.indexOf(w, i + 1)) if (w.length > 4 || !/[\p{L}\p{N}]/u.test(text[i - 1] ?? ' ') && !/[\p{L}\p{N}]/u.test(text[i + w.length] ?? ' ')) return true; return false; });
  return (x) => { const t = rest.length ? themesOf(x) : undefined; return rest.some((k) => t!.has(k)) || (words.length > 0 && has(fold([x.headline, x.summary ?? x.text ?? '', x.place ?? '', own(x.headline), own(x.summary ?? x.text ?? '')].join(' | ')))); };
}

/** The edition without what rests. A page that would be empty then keeps what it had. */
export function rested(e: Edition, keys: string[], own?: (t: string) => string): Edition {
  if (!keys.length) return e;
  const test = restTest(keys, own), rests = (x: Piece & { id?: string }) => !isHeld(x.id ?? '') && test(x), awake = <T extends Piece>(l: T[]) => l.filter((x) => !rests(x));
  const stories = awake(e.stories), lands = e.lands && awake(e.lands), gone = new Set([...e.stories, ...(e.lands ?? [])].filter((s) => rests(s)).map((s) => s.id));
  const line = (text: string, id?: string) => !(id && gone.has(id)) && !rests({ headline: text });
  const day = e.day && restDay(e.day, line), week = e.week && restWeek(e.week, line, rests, gone);
  return {
    ...e, stories, ...(lands ? { lands } : {}), opinions: e.opinions.filter((o: Opinion) => !rests(o)), day, week,
    ...(e.good ? { good: awake(e.good) } : {}), ...(e.quiz ? { quiz: e.quiz.filter((q) => line(q.q, q.storyId) && line(q.why)) } : {}), ...(e.big ? { big: e.big.filter((b: BigNews) => !rests(b)) } : {}), ...(e.coming ? { coming: e.coming.filter((c) => line(c.text, c.storyId)) } : {}), ...(e.facts ? { facts: e.facts.filter((f) => !rests({ headline: f.claim, summary: f.truth, topic: f.topic })) } : {}),
  };
}
function restDay(d: DayRecap, line: (t: string, id?: string) => boolean): DayRecap | undefined {
  const lines = d.lines.filter((l) => line(l.text, l.storyId)), lead = line(d.lead) ? d.lead : lines[0]?.text;
  return lead ? { ...d, lead, keyline: lead === d.lead ? d.keyline : '', lines, numbers: d.numbers.filter((n) => line(n.label, n.storyId)) } : undefined;
}
function restWeek(w: WeekRecap, line: (t: string, id?: string) => boolean, rests: (x: Piece) => boolean, gone: Set<string>): WeekRecap | undefined {
  const threads = w.threads.filter((t) => !rests({ headline: t.title, summary: t.steps.map((x) => x.text).join(' '), topic: t.topic }) && !t.storyIds.some((id) => gone.has(id))), more = w.more.filter((m) => line(m.text, m.storyId)), lead = line(w.lead) ? w.lead : more[0]?.text ?? threads[0]?.title;
  return lead ? { ...w, lead, keyline: lead === w.lead ? w.keyline : '', threads, more, numbers: w.numbers.filter((n) => line(n.label, n.storyId)), quiz: w.quiz?.filter((q) => line(q.q)) } : undefined;
}

/** Names in a headline that the reader may be tired of: "Trump", "Iran". */
export function namesIn(s: Story): string[] {
  const out: string[] = [];
  for (const m of s.headline.matchAll(/(?:^|[\s“"‘'(])((?:\p{Lu}[\p{L}'’-]{2,}|[A-Z]{2,5})(?: \p{Lu}[\p{L}'’-]+){0,2})/gu)) {
    const name = m[1].replace(/['’]s$/, '').trim(), at = m.index ?? 0;
    // The first word of a headline has a capital in any case. It is a name only when it also stands like that inside the text.
    if (!at && !new RegExp(`[\\p{Ll},] ${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'u').test(s.summary)) continue;
    if (!/^(?:The|New Year|New|Live|Watch|Why|How|What|Who|When|After|At|In|On|For|No|All|US|UK|EU|UN)$/.test(name) && !out.includes(name)) out.push(name);
  }
  return out.slice(0, 4);
}
