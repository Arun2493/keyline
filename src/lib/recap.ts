import type { DayRecap, Region, Story, Topic, WeekRecap } from '../types';
import { group, once, tokens } from './cluster';
import { partOf, REGIONS } from './geo';
import { noPlace, sentences, wordCount } from './text';
import { isSoft } from './topics';

const DAY = 864e5;
const when = (s: Story) => Date.parse(s.updatedAt ?? s.publishedAt);
const weight = (s: Story) => Math.log2(1 + s.outlets) + 1.3 * Math.log2(1 + s.nations);
/** The first sentence tells more than the headline. But when it does not speak of the news itself, the headline does it better. */
const lineOf = (s: Story) => {
  const one = sentences(noPlace(s.summary))[0] ?? '', head = [...new Set(tokens(s.headline))], has = new Set(tokens(one));
  const same = head.filter((t) => has.has(t)).length;
  return wordCount(one) >= 7 && wordCount(one) <= 38 && same >= Math.min(3, head.length * 0.4) ? one : /[.!?]["”’)]?$/.test(s.headline) ? s.headline : `${s.headline}.`;
};
export const dayKey = (t: number) => {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const WEEKDAY = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const MONTHS = 'Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec', DATE = new RegExp(`\\b(?:(${MONTHS})[a-z]*\\.? (\\d{1,2})(?:st|nd|rd|th)?|(\\d{1,2})(?:st|nd|rd|th)? (?:of )?(${MONTHS})[a-z]*)\\b(?!,? (?:19|20)\\d\\d)`);
/** What stands before a day that is not the one on which it happened, or that still lies ahead. */
const OTHER_DAY = /\b(next|until|till|by|from|since|before|after|through|every|each|coming)\s+(the\s+|on\s+|this\s+|last\s+)?$/i, AHEAD = /\b(will|due|expected|scheduled|set to|plans? to|planned|ahead of|to (be|meet|hold|start|begin|open|take))\b[^.!?]{0,60}$/i;
/**
 * The day a sentence speaks of. "Swapped 350 prisoners on Thursday" happened on Thursday, also in a story that began on Tuesday.
 * What is planned does not count. The time is one at which it is the same day nearly everywhere on earth.
 */
export function dayIn(text: string, at: number): number {
  const m = new RegExp(`\\b(${WEEKDAY.join('|')})\\b`, 'i').exec(text), d = m ? null : DATE.exec(text), before = text.slice(0, (m ?? d)?.index ?? 0);
  if ((!m && !d) || OTHER_DAY.test(before) || AHEAD.test(before)) return at;
  // "Freed prisoners returned on December 30", told on the day after.
  if (d) {
    const year = new Date(at).getUTCFullYear(), month = MONTHS.split('|').indexOf(d[1] ?? d[4]), noon = (y: number) => Date.UTC(y, month, +(d[2] ?? d[3]), 10, 30), on = [year, year - 1].map(noon).find((t) => at - t > -DAY / 2 && at - t < 7 * DAY);
    return on ?? at;
  }
  if (!m) return at;
  const back = (new Date(at).getUTCDay() - WEEKDAY.indexOf(m[1].toLowerCase()) + 7) % 7;
  // "Early Friday in Sydney" while it is still Thursday in London is not last week.
  return back > 4 ? at : Date.parse(`${new Date(at - back * DAY).toISOString().slice(0, 10)}T10:30:00Z`);
}

/** The day in one line per region, made on the phone from the stories it already has. No story comes twice, also not as a number. */
export function dayRecap(stories: Story[], now: number): DayRecap | undefined {
  const pool = once(stories.filter((s) => now - when(s) < DAY).sort((a, b) => weight(b) - weight(a)));
  if (!pool.length) return undefined;
  const top = pool[0], taken = new Set<string>([top.id]);
  const lines: DayRecap['lines'] = [];
  for (const { key } of REGIONS) {
    // The first story stands on top already. It only comes back when nothing else happened in its part of the world.
    const here = pool.filter((x) => !taken.has(x.id) && partOf(x) === key), s = here.find((x) => !isSoft(x.topic) && x.topic !== 'sport') ?? here[0] ?? (partOf(top) === key ? top : undefined);
    if (s) { taken.add(s.id); lines.push({ region: key, text: lineOf(s), storyId: s.id }); }
  }
  lines.sort((a, b) => weight(pool.find((s) => s.id === b.storyId)!) - weight(pool.find((s) => s.id === a.storyId)!));
  return { date: new Date(now).toISOString(), lead: lineOf(top), keyline: top.keyline && lineOf(top).includes(top.keyline) ? top.keyline : top.ours ? lineOf(top).replace(/[.!?]$/, '') : '', lines, numbers: numbersIn(pool, taken) };
}

/** What happened on each day, one step a day, in the order of time. `lead` stands above the steps already. */
function stepsOf(g: Story[], lead: Story, same = 0.5): { date: string; text: string }[] {
  const days = new Map<string, { s: Story; text: string; on: number }>();
  // The headline of the first story stands above the steps, so its step tells more than that.
  const more = (s: Story) => { const line = lineOf(s); return line.replace(/[.!?]$/, '') === s.headline.replace(/[.!?]$/, '') ? sentences(noPlace(s.summary))[0] ?? line : line; };
  for (const s of g) {
    // Half past ten in London is the same day nearly everywhere on earth. So no reader sees one day twice.
    const text = s === lead ? more(s) : s.headline, k = new Date(dayIn(text, Date.parse(s.toldAt ?? s.updatedAt ?? s.publishedAt))).toISOString().slice(0, 10), on = Date.parse(`${k}T10:30:00Z`), old = days.get(k);
    if (!old || weight(s) > weight(old.s)) days.set(k, { s, text, on });
  }
  // A step that says what the one before it said is no step.
  const steps = [...days.values()].sort((a, b) => a.on - b.on).reduce<{ s: Story; text: string; on: number }[]>((out, x) => {
    const mine = new Set(tokens(x.text)), twice = out.findIndex((y) => { const t = [...new Set(tokens(y.text))], n = t.filter((w) => mine.has(w)).length; return n > 2 && n >= Math.min(t.length, mine.size) * same; });
    if (twice < 0) return [...out, x];
    if (x.s === lead) out[twice] = x;
    return out;
  }, []);
  return steps.map(({ text, on }) => ({ date: new Date(on).toISOString(), text }));
}
/** Stories about the same thing, over several days. */
function groupsIn(pool: Story[]): Story[][] {
  const byId = new Map(pool.map((s) => [s.id, s]));
  return group(
    pool.map((s) => ({ id: s.id, title: s.headline, summary: s.summary, outlet: s.id, country: s.countries[0] ?? '', url: s.id, published: Date.parse(s.publishedAt), depth: 0 })),
    { join: 0.24, merge: 0.3, hours: 200 },
  ).map((g) => g.docs.map((d) => byId.get(d.id)!).sort((a, b) => Date.parse(a.publishedAt) - Date.parse(b.publishedAt)));
}
/** How each story of today came to this point: what was told about the very same thing on the days before. Only for those that have such days. */
export function trailsOf(today: Story[], before: Story[], now: number): Map<string, { date: string; text: string }[]> {
  const out = new Map<string, { date: string; text: string }[]>(), pool = [...today, ...before.filter((s) => !/;|: live\b|\bbriefing\b/i.test(s.headline))].filter((s) => now - when(s) < 9 * DAY);
  const bag = new Map(pool.map((s) => [s.id, { head: new Set(tokens(s.headline)), all: new Set(tokens(`${s.headline} ${s.summary}`)) }]));
  for (const s of today) {
    // The steps of a story share its own words, most of all those of its headline, and the country.
    const a = bag.get(s.id), near = a && pool.filter((x) => {
      if (x === s) return true;
      const b = bag.get(x.id)!, heads = [...a.head].filter((w) => b.all.has(w)).length, both = [...a.all].filter((w) => b.all.has(w)).length;
      return heads >= 2 && heads >= a.head.size * 0.5 && [...a.head].filter((w) => b.head.has(w)).length >= 2 && both >= 4 && both >= Math.min(a.all.size, b.all.size) * 0.3 && x.countries.some((c) => s.countries.includes(c));
    });
    if (!near || near.length < 2) continue;
    const steps = stepsOf(near, s).slice(-5);
    if (steps.length > 1) out.set(s.id, steps);
  }
  return out;
}

/** A group is loose: the price of oil stands next to the war. The steps of a story only come from those that share words of its headline. */
function about(lead: Story, g: Story[]): Story[] {
  const head = [...new Set(tokens(lead.headline))], all = new Set(tokens(`${lead.headline} ${lead.summary}`));
  return g.filter((s) => s === lead || (s.countries.some((c) => lead.countries.includes(c)) && head.filter((w) => tokens(`${s.headline} ${s.summary}`).includes(w)).length >= 2 && tokens(s.headline).some((w) => all.has(w))));
}

/** Follows each big story through the week, day by day. */
export function weekRecap(stories: Story[], now: number): WeekRecap | undefined {
  const pool = once(stories.filter((s) => now - when(s) < 7 * DAY));
  if (pool.length < 3) return undefined;
  const groups = groupsIn(pool);
  groups.sort((a, b) => b.reduce((n, s) => n + weight(s), 0) - a.reduce((n, s) => n + weight(s), 0));
  const threads = groups.slice(0, 5).map((g) => {
    const lead = [...g].sort((a, b) => weight(b) - weight(a))[0], of = about(lead, g);
    return {
      title: lead.headline,
      topic: lead.topic,
      countries: [...new Set([...lead.countries, ...of.flatMap((s) => s.countries)])].slice(0, 6),
      steps: stepsOf(of, lead),
      storyIds: g.map((s) => s.id),
    };
  });
  const inThreads = new Set(threads.flatMap((t) => t.storyIds));
  const more: WeekRecap['more'] = [];
  for (const topic of ['politics', 'business', 'tech', 'science', 'health', 'climate', 'entertainment', 'sport', 'culture', 'world'] as Topic[]) {
    const s = pool.filter((x) => x.topic === topic && !inThreads.has(x.id)).sort((a, b) => weight(b) - weight(a))[0];
    if (s) more.push({ topic, text: lineOf(s), storyId: s.id });
  }
  return {
    from: new Date(now - 6 * DAY).toISOString(),
    to: new Date(now).toISOString(),
    // The biggest story opens the film right below, so it does not stand above it as well.
    lead: '',
    keyline: '',
    threads,
    more,
    numbers: numbersIn([...pool].sort((a, b) => weight(b) - weight(a)), new Set([...threads.flatMap((t) => t.storyIds), ...more.flatMap((m) => m.storyId ?? [])])),
  };
}

const MONTH = '(jan(uary)?|feb(ruary)?|mar(ch)?|apr(il)?|may|june?|july?|aug(ust)?|sept?(ember)?|oct(ober)?|nov(ember)?|dec(ember)?)';
const DATE_BEFORE = new RegExp(`\\b${MONTH}\\.?\\s*$`, 'i'), DATE_AFTER = new RegExp(`^\\s*(of\\s+)?${MONTH}\\b`, 'i');
/** A figure that says something by itself: money, a share, or how many. Dates, times, scores, ages and names such as F-35 are none. One in the headline, the first `head` signs, comes before the others. */
export function figureIn(text: string, head = 0): { value: string; label: string; score: number } | undefined {
  let best: { value: string; label: string; score: number } | undefined;
  for (const m of text.matchAll(/((?:US|CA|AU|A|C|NZ|HK|S|R)?[$€£¥₹₦₩]\s?)?(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)(\s?(?:million|billion|trillion|crore|lakh|percent|per cent|pc\b|%|bn\b|m\b))?/gi)) {
    const [all, money = '', digits, unit = ''] = m, from = m.index!, before = text.slice(0, from), n = +digits.replace(/,/g, '');
    let after = text.slice(from + all.length);
    // "50m" is a sum of money only behind a sign for money. Else it is how far.
    if (/^m$/i.test(unit.trim()) && !money) continue;
    if (/[\w.,:/–-]$/.test(before) || /^(st|nd|rd|th|s)\b|^[-–:/]|^[A-Za-z]|^\.\d/.test(after)) continue;
    if (!money && !unit) {
      if (DATE_BEFORE.test(before) || DATE_AFTER.test(after) || (n >= 1900 && n <= 2100 && !digits.includes(',')) || n < 10) continue;
      if (/^\s*(am|pm|a\.m|p\.m|gmt|utc|ist|est|years? old|o.clock)\b/i.test(after) || /\b(aged?|at|no\.?|number|chapter|section|article|day|game|round|week|page|flight|boeing|airbus|resolution|cop|gemini|windows|iphone|level|category|group|route|highway|under)\s*$/i.test(before)) continue;
    }
    // "48 years" stay together, or it looks like 48 people.
    const span = money || unit ? undefined : /^\s(years|months|weeks|days|hours|minutes|miles|km|kilomet(?:re|er)s)\b/i.exec(after)?.[1].toLowerCase().replace(/^kilomet.*/, 'km');
    if (span) after = after.replace(/^\s\w+/, '');
    // The words behind the number say what it counts.
    const words = (/^\s+([^.,;:!?()"“”—–]+)/.exec(after)?.[1] ?? '').trim().split(/\s+/).filter(Boolean).slice(0, 9);
    const stop = words.findIndex((w, i) => i > 0 && /^(and|but|as|while|after|before|when|which|who|that|because|amid|following|had|has|have|was|were|is|are|will|would|could|can|may|might|should|said|says)$/i.test(w));
    const label = (stop > 0 ? words.slice(0, stop) : words).join(' ').replace(/\s+between\s+\S*\d.*$/i, '').replace(/(\s+(the|a|an|of|to|in|on|at|for|with|by|from|its|their|his|her|over|into|more|than|is|was|are|were|will|be|been|has|have|had|set|due|about|between|since|during|under|until|through|per))+$/i, '');
    const score = (money || unit ? 3 : n >= 1000 ? 2.5 : 1) + (/^(people|men|women|children|cases|deaths|dead|killed|injured|soldiers|troops|servicemen|prisoners|homes|countries|states|million|jobs|votes|\w+s)\b/i.test(label) ? 1.2 : span ? 1 : 0) + (from < head ? 1.5 : 0);
    if (score < 2 || (!money && !unit && label.split(' ').length < 1)) continue;
    if (!best || score > best.score) best = { value: `${money}${digits}${unit}${span ? ` ${span}` : ''}`.replace(/\s?(per ?cent|pc)$/i, '%').replace(/\s+/g, ' ').trim(), label, score };
  }
  return best;
}
/** A long headline without its second half: "Copper prices surge as Trump imposes 15% import tariff", and not also what people fear. */
function brief(head: string, digits: string): string {
  const at = head.indexOf(digits), cut = at < 0 || wordCount(head) < 13 ? -1 : head.slice(at).search(/[,;–—](?!\d)/), part = cut > 0 ? head.slice(0, at + cut).trim() : '';
  return wordCount(part) > 5 ? part : head;
}
/** The sentence with the number in it, or its first part when it is long. */
function sayingOf(text: string, digits: string): string {
  const s = sentences(text).find((x) => x.includes(digits))?.replace(/[.!]$/, '');
  if (!s || /…$/.test(s)) return '';
  if (wordCount(s) <= 19) return s;
  const at = s.indexOf(digits), cut = s.slice(at).search(/[,;:–—](?!\d)/), part = cut > 0 ? s.slice(0, at + cut) : '';
  return part && wordCount(part) > 4 && wordCount(part) <= 19 ? part : '';
}
/** Up to three figures of three stories. None is about news that is on the page already, also not in other words. Fewer figures are better than the same news twice. */
function numbersIn(stories: Story[], shown: Set<string>): DayRecap['numbers'] {
  const out: DayRecap['numbers'] = [];
  const told = stories.filter((x) => shown.has(x.id)).map((x) => new Set(tokens(`${x.headline} ${x.summary}`)));
  const fresh = (x: Story) => {
    const words = [...new Set(tokens(x.headline))];
    return !shown.has(x.id) && !told.some((t) => words.filter((w) => t.has(w)).length >= Math.max(3, words.length * 0.6));
  };
  for (const s of stories.filter(fresh)) {
    if (out.length === 3) break;
    const f = figureIn(`${s.headline}. ${s.summary}`, s.headline.length);
    // "48 years" above "leave Lebanon after 48 years" would say it twice.
    const again = f && s.headline.search(new RegExp(`\\s+(after|for|in|over)\\s+((nearly|about|almost|more than|over)\\s+)?${f.value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[.!]?$`, 'i'));
    // "23" above "23 dead as tour bus plunges off road" as well.
    const rest = f && s.headline.startsWith(f.value) ? s.headline.slice(f.value.length).trim() : s.headline;
    // "23 tourists in eastern Turkey" leaves out that they died, and "15% import tariff" on what. So a whole headline or a whole sentence stands below.
    const digits = f ? /\d[\d,.]*\d|\d/.exec(f.value)![0] : '', own = f && !s.headline.includes(digits) ? sayingOf(s.summary, digits) : '';
    if (f && (own || s.headline.includes(digits)) && !out.some((x) => x.value === f.value)) out.push({ value: f.value, label: own || (again && again > 12 ? s.headline.slice(0, again) : brief(rest, digits)), storyId: s.id });
  }
  return out;
}

export const regionOrder = (lines: { region: Region }[]) => lines.map((l) => l.region);
