import type { SourceRef, Story } from '../types';
import { tokens } from './cluster';
import { NO_NEWS, tollIn } from './compose';
import { speaks, tongue } from './lang';

/**
 * How papers in different countries put the same news, one paper for each country. First come the countries that the story is about,
 * and then those that look on. Among the papers of a country we take the one that says it most in its own way.
 */
export interface Side { ref: SourceRef; /** The story happens in this country, too. */ inside: boolean; /** A strong word that none of the other papers here uses. */ strong?: string }

/** Papers that write for other countries than the one where they sit, or pass on what others report. They do not stand for a country. */
const ROAMING = /^(?:all ?africa|al-monitor|middle east (?:eye|monitor).*|the new arab|asianews|euronews.*|africanews|un news|global voices|eurasianet|the diplomat|radio free (?:europe|asia).*|caribbean .*|caribbean\w*\.\w+|asia times|the local|oc media|the algemeiner|the conversation|yahoo.*|msn|aol)$/i;
/** "Trump revives anti-communist Cold War law to", cut off by its own site, and what is no headline of a report. */
const TORN = /(?:\b(?:to|of|in|on|at|for|and|or|the|an?|by|with|from|as|that|after|over|amid|against|into|is|are|was|were|has|have|will|his|her|its|their)|[,:;–—-])$|…|\.\.\.$/i;
const ASIDE = /\?["”’']?$|^(?:watch|live|video|photos?|pictures?|gallery|podcast|listen|quiz|opinion|editorial|analysis|explainer|factbox|timeline|recap|in pics|in pictures)\b|\b(?:live updates?|in pictures|in photos|news in brief|morning briefing)\b|^latest developments\b/i;

/** Words that judge or take a side. "Terrorist attack" and "tax regime" are everybody's words, so the word alone is not enough there. */
const STRONG = new RegExp([
  '\\b(?:[\\p{L}]+-)?occupied(?= [\\p{Lu}])', '\\b[\\p{L}]+-administered\\b', '\\b[\\p{L}]+-controlled\\b', '\\bregimes?\\b', '\\bdictators?\\b', '\\bstrongman\\b', '\\bempire\\b(?! state)', '\\bimperialis[tm]s?\\b',
  '\\baggress(?:ion|ors?)\\b', '\\binva(?:sion|ders?|des?|ded)\\b', '\\bterrorist (?:militias?|groups?|state|regime|forces?|army|houthis?|militants?)\\b', '\\bterrorists\\b', '\\bmilitias?\\b', '\\bmilitants?\\b', '\\brebels?\\b', '\\bseparatists?\\b', '\\bextremists?\\b', '\\bmartyr(?:s|ed|dom)?\\b',
  '\\bmassacre[sd]?\\b', '\\bgenocide\\b', '\\bslaughter(?:s|ed)?\\b', '\\bbrutal(?:ly)?\\b', '\\bbarbaric\\b', '\\billegal(?:ly)?\\b', '\\bunlawful(?:ly)?\\b', '\\bunprovoked\\b', '\\bdefiant(?:ly)?\\b', '\\bmock(?:s|ed|ing)?\\b', '\\bhumiliat(?:es?|ed|ing|ion)\\b', '\\bsurrender(?:s|ed|ing)?\\b',
  '\\bkneel(?:s|ing)?\\b', '\\b(?:historic|landmark|groundbreaking)(?= (?:\\p{L}+ )?(?:deals?|visits?|agreements?|wins?|victory|decisions?|rulings?|summits?|speech|laws?|steps?|meetings?|moments?|day)\\b)', '\\bcontroversial\\b', '\\bcrackdown\\b', '\\bclampdown\\b', '\\bwitch[ -]hunt\\b', '\\bpropaganda\\b', '\\bpuppets?\\b', '\\btraitors?\\b', '\\bbetray(?:s|ed|al)?\\b', '\\bprovocations?\\b', '\\bprovocative\\b', '\\breckless(?:ly)?\\b',
  '\\bbully(?:ing)?\\b', '\\bblackmail(?:s|ed|ing)?\\b', '\\bsham\\b', '\\brigged\\b', '\\bcoup\\b', '\\bpurge[sd]?\\b', '\\btriumph(?:s|ant|ed)?\\b', '\\bvictory\\b', '\\bhail(?:s|ed)\\b(?! from)', '\\bslam(?:s|med)\\b(?! (?:into|on|the (?:door|brakes)))', '\\bblood(?:bath|y)\\b', '\\bwar crimes?\\b', '\\bhandin?g? a win\\b', '\\bcollaborators?\\b', '\\bliberat(?:es?|ed|ion)\\b',
].join('|'), 'iu');

const SIDES = 6;
/** The papers to show beside each other, or none when fewer than three countries have something of their own to say. */
export function sidesOf(s: Story, least = 3): Side[] {
  const had = made.get(s), by = tongue();
  if (had && had.by === by) return had.out.length >= least ? had.out : [];
  const out = find(s);
  made.set(s, { by, out });
  return out.length >= least ? out : [];
}
const made = new WeakMap<Story, { by: string; out: Side[] }>();

function find(s: Story): Side[] {
  const bags = s.sources.filter((x) => x.title && !x.lang).map((x) => new Set(tokens(x.title)));
  if (bags.length < 3) return [];
  // What most of the headlines speak of. A paper on the edge of the story speaks of something else.
  const count = new Map<string, number>();
  for (const b of bags) for (const w of b) count.set(w, (count.get(w) ?? 0) + 1);
  const most = Math.max(...count.values()), core = [...count].filter(([, n]) => n >= Math.max(2, Math.min(most, bags.length * 0.5))).map(([w]) => w);
  const alike = (a: Set<string>, b: Set<string>) => { let n = 0; for (const w of a) if (b.has(w)) n++; return n / Math.max(1, Math.min(a.size, b.size)); };
  const ours = new Set(tokens(s.headline)), toll = tollIn(s.headline), lead = s.ours ? undefined : s.sources[0];
  const fits = s.sources.flatMap((ref, i) => {
    const t = ref.title?.trim() ?? '', bag = new Set(tokens(t)), dead = tollIn(t);
    if (!ref.country || ref.lang || t.length > 130 || t.split(/\s+/).length < 4 || TORN.test(t) || ASIDE.test(t) || NO_NEWS.test(t) || ROAMING.test(ref.outlet) || !speaks(t)) return [];
    // The headline of the first page stands there already, when it is the one of a paper. And an older count of the dead is no other view.
    if (ref === lead || alike(bag, ours) > 0.92 || (toll !== undefined && dead !== undefined && dead < toll * 0.85)) return [];
    const near = core.filter((w) => bag.has(w)).length / Math.max(1, core.length);
    return core.length && !near ? [] : [{ ref, bag, near, i }];
  });
  const shown = [ours], out: { ref: SourceRef; bag: Set<string>; inside: boolean }[] = [];
  const own = (x: { bag: Set<string> }) => 1 - Math.max(...shown.map((b) => alike(x.bag, b)));
  const take = (list: typeof fits, inside: boolean) => {
    const best = list.map((x) => ({ x, n: own(x) + x.near * 0.55 - x.i * 0.012 })).sort((a, b) => b.n - a.n)[0];
    // Nearly the same words as another one here: that is no view of its own.
    if (!best || own(best.x) < 0.14) return false;
    out.push({ ref: best.x.ref, bag: best.x.bag, inside });
    shown.push(best.x.bag);
    return true;
  };
  const free = () => fits.filter((x) => !out.some((y) => y.ref.country === x.ref.country || y.ref.outlet === x.ref.outlet));
  for (const iso of s.countries.slice(0, 3)) take(free().filter((x) => x.ref.country === iso), true);
  while (out.length < SIDES && take(free(), false));
  // Its strong word stands out only where the others found another one.
  return out.map(({ ref, inside }, i) => {
    const word = by(ref.title), others = [s.headline, ...out.filter((_, k) => k !== i).map((x) => x.ref.title)].join(' ').toLowerCase();
    return { ref, inside, ...(word && !others.includes(word.toLowerCase().replace(/(?:s|ed|ing)$/, '')) ? { strong: word } : {}) };
  });
}
/** A word in quotation marks is somebody's own, and not the one of the paper. */
const by = (title: string) => { const m = STRONG.exec(title), before = m ? title.slice(0, m.index) : ''; return m && !/[“"‘'][^”"’']*$/.test(before) && !(/^regime/i.test(m[0]) && PLAIN_REGIME.test(before)) && !(/^slam/i.test(m[0]) && WEATHER.test(before)) ? m[0] : undefined; };
/** A tax regime is no government, and a storm that slams a coast judges nobody. */
const PLAIN_REGIME = /\b(?:tax|trade|sanctions|visa|training|exercise|legal|fitness|skincare) $/i, WEATHER = /\b(?:storms?|hurricane|typhoon|cyclone|blizzard|rain|quake|waves?|winds?|floods?|snow|car|truck|bus|plane|train) $/i;
