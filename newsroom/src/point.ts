import nlp from 'compromise';
import { tokens } from '../../src/lib/cluster';
import { implies, sameThing, whole } from '../../src/lib/explain';
import { placesIn } from '../../src/lib/geo';
import { isPaid } from '../../src/lib/paid';
import { claimOf, cleanStart, pointIn, quotable, standsAlone } from '../../src/lib/takeaway';
import { sentences, tidyText, wordCount } from '../../src/lib/text';
import type { Opinion, Said, Story } from '../../src/types';
import { readArticles, Pages } from './article';
import { nearby } from './behind';
import { ofMine } from './deeper';
import { alike, meanings } from './meaning';
import { settings } from './settings';
import type { State } from './state';

/**
 * The key takeaway of every editorial and magazine piece. Where everybody can read the piece for free, its own text is read once,
 * and the one sentence that carries its point is quoted, with the way to the whole piece. A site can say no to that in several ways,
 * and we listen to all of them. Of a piece that is for sale nothing is read: there the lines of its editors have to do.
 */
// ---- The point of it ----

const bare = (s: string) => s.toLowerCase().replace(/[^\p{L}\d]/gu, '');
interface Candidate { text: string; place: number; whole: number }
const SHORT_NAMES = new Set('NATO UNICEF UNESCO OPEC ASEAN NASA BRICS COVID AUKUS CIA FBI IMF WHO ICC UAE USA USSR GDP NHS BBC CNN HIV AIDS LGBT NGO NGOS FIFA UEFA AIPAC ECOWAS SAARC IDF IRGC MAGA DOGE ICE AI UN US UK EU'.split(' '));
/** "I TRAIN teachers" and "THE GOVERNMENT has": many papers print the first words of an article in capitals. */
export const calmStart = (t: string) => { const m = /^(?:\p{Lu}+(?:['’]\p{Lu}+)?\s+){1,7}(?=\p{Ll})/u.exec(t); return !m || !m[0].trim().split(/\s+/).some((w) => w.length > 3 && !SHORT_NAMES.has(w)) ? t : m[0].split(/(\s+)/).map((w, i) => (w === 'I' || SHORT_NAMES.has(w) ? w : i ? w.toLowerCase() : w.charAt(0) + w.slice(1).toLowerCase())).join('') + t.slice(m[0].length); };
/** The sentences of a piece that could be its point. */
export function candidates(list: string[], headline: string): Candidate[] {
  const head = bare(headline), seen = new Set<string>(), n = list.length;
  return list.flatMap((p, i) => quotable(sentences(i < 2 ? calmStart(p) : p)).map(({ text, whole }) => ({ text: cleanStart(text), whole, place: n < 2 ? 0.5 : i / (n - 1) })))
    .filter(({ text }) => { const k = bare(text); return standsAlone(text, 7, 38) && k !== head && !seen.has(k) && !!seen.add(k); }).slice(0, 90);
}
/** How well each one tells what the author wants: it is about the subject, close to everything else in the piece, and it claims something. */
export function weigh(c: Candidate[], v: Float32Array[], about: Float32Array): number[] {
  const middle = new Float32Array(about.length);
  for (const x of v) for (let i = 0; i < x.length; i++) middle[i] += x[i] / v.length;
  const size = Math.sqrt(alike(middle, middle)) || 1;
  return c.map((x, i) => {
    const near = alike(v[i], about);
    // Close to the end stands what follows from it all, and at the start what happened to somebody.
    const place = x.place > 0.96 ? 0.02 : x.place > 0.72 ? 0.06 : x.place < 0.08 ? -0.03 : 0;
    // What the author did or saw himself is a story, and seldom the point of it.
    return near * 0.55 + (alike(v[i], middle) / size) * 0.3 + x.whole * 0.17 + place - (near > 0.93 ? 0.2 : 0) - (/\b(?:I|me|my|I['’](?:m|ve|d|ll))\b/.test(x.text) ? 0.12 : 0);
  });
}

/** An author speaks of what follows in many more ways than a report does: with conditions, costs, dangers and a look ahead. */
const AHEAD: [RegExp, number][] = [
  [/(?<!\b(?:see|ask(?:ed|s)?|know|knew|wonder(?:ed|s)?|check|doubt|find out|as|even|what) )\bif\b.{4,140}\b(?:will|would|could|may|might|can|must|risks?)\b|\b(?:unless|or else)\b|(?:^|[.;,] )otherwise\b,? \w+ \w+|\bwithout\b.{3,70}\b(?:will|would|could|cannot|can['’]t|no one|nobody|never)\b|\bthe (?:more|longer|less)\b.{3,80}\bthe (?:more|less|harder|greater|worse|better|weaker|stronger)\b/i, 2.5],
  [/\b(?:the (?:result|consequences?|outcome|cost|price|danger|risk|stakes|prize|challenge) (?:is|are|will|would|could|may)|means? that|this means|will mean|would mean|the lesson|sends? a (?:signal|message|warning)|sets? (?:a|the) (?:stage|tone|precedent)|at stake|in the (?:years|decades|months) (?:ahead|to come)|(?:the )?next (?:decade|generation|crisis|election|war)|in the long (?:run|term)|future generations|by 20[3-9]\d)\b/i, 2],
  [/\b(?:will|would|could|may|might)\b/i, 1],
  [/\b(?:future|tomorrow|soon|eventually|inevitably|ultimately|no longer|risks?|threatens?|depends? on)\b/i, 1],
];
/** What could follow from it all, in the author's own words: one sentence that looks further than the point itself. */
export function meansOf(c: Candidate[], v: Float32Array[], about: Float32Array, point: { text: string; v: Float32Array }, shown: string): string | undefined {
  const cover = bare(shown);
  let best: string | undefined, top = 0.3;
  c.forEach((x, i) => {
    const follows = Math.max(implies(x.text), AHEAD.reduce((n, [re, p]) => n + (re.test(x.text) ? p : 0), 0)), near = alike(v[i], about), same = alike(v[i], point.v);
    if (follows < 2 || near < 0.27 || same > 0.8 || claimOf(x.text) < -0.25 || /\b(?:I|me|my|I['’](?:m|ve|d|ll))\b/.test(x.text) || sameThing(x.text, point.text) || cover.includes(bare(x.text).slice(0, 60)) || wordCount(x.text) < 9 || wordCount(x.text) > 36) return;
    // A question, a voice of somebody else or a sentence that leans on the one before it cannot stand alone.
    const n = near * 0.6 + Math.min(6, follows) * 0.04 + Math.min(0, claimOf(x.text)) * 0.5 + (x.place > 0.6 ? 0.04 : 0) - wordCount(x.text) * 0.002;
    if (n > top) { top = n; best = x.text; }
  });
  return best;
}

const RULE = 2;
/** Every piece gets its point, and what could follow. `state` remembers both, so each page is read only once. */
export async function addPoints(opinions: Opinion[], state: State, at: number, log: (s: string) => void, reader: (urls: string[], seconds: number) => Promise<Pages> = readArticles, stories: Story[] = []): Promise<void> {
  const known = (state.points ??= {}), need = opinions.filter((o) => known[o.id]?.rule !== RULE && !isPaid(o.outlet));
  const pages = await reader(need.map((o) => o.url), 100), read = new Map(need.flatMap((o) => { const l = pages.read.get(o.url); return l ? [[o.id, l] as const] : []; }));
  for (const o of need) if (pages.no.has(o.url)) known[o.id] = { ...known[o.id], at, rule: RULE };
  // Compare everything in one go, because starting the model takes the longest.
  const work = opinions.filter((o) => read.has(o.id)).map((o) => {
    const first = pointIn(o.summary, o.headline), list = candidates(read.get(o.id)!, o.headline);
    // The lines of the editors count, unless they are only the first words of the article.
    const start = bare(read.get(o.id)!.slice(0, 3).join(' ')), own = !start.includes(bare(o.summary).slice(0, 60));
    return { o, list, first, own };
  }).filter((x) => x.list.length > 3);
  const about = (o: Opinion) => `${o.headline}. ${o.summary}`.slice(0, 500);
  const texts = work.flatMap(({ o, list, first }) => [about(o), cleanStart(o.takeaway ?? first), ...list.map((c) => c.text)]);
  // Free reports that may say what follows, for the pieces that do not say it themselves.
  const by = new Map(stories.map((s) => [s.id, s])), others = opinions.map((o) => ({ o, list: reportsOn(o, by) })).filter((x) => x.list.length);
  const v = await meanings([...texts, ...others.flatMap(({ o, list }) => [about(o), ...list.map((x) => x.text)])], log);
  let i = 0, quoted = 0;
  for (const { o, list, first, own } of work) {
    const centre = v?.[i], mine = v?.[i + 1], theirs = v?.slice(i + 2, i + 2 + list.length);
    i += 2 + list.length;
    if (!v || !centre || !mine || !theirs) continue;
    const lead = cleanStart(o.takeaway ?? first), all: Candidate[] = [...list, { text: lead, place: 0.5, whole: claimOf(lead) }], points = weigh(all, [...theirs, mine], centre);
    // What the editors wrote stands closest to itself, so that part does not count for it.
    // A long feature tells a story, and there the editors know best what it is about.
    points[points.length - 1] = o.takeaway ? 9 : (own ? 0.5 : 0.3) + (o.kind === 'Magazine' ? 0.12 : 0) + claimOf(lead) * 0.17 + (alike(mine, centre) - 0.7) * 0.2;
    const order = points.map((p, k) => [p, k] as const).sort((a, b) => b[0] - a[0]), best = order[0][1], isOwn = best === all.length - 1;
    const means = meansOf(list, theirs, centre, { text: all[best].text, v: isOwn ? mine : theirs[best] }, `${o.headline} ${o.summary}`);
    known[o.id] = { at, rule: RULE, ...(isOwn ? {} : { t: all[best].text }), ...(means ? { m: means } : {}) };
    if (!isOwn) quoted++;
    if (settings.show) log(`Point | ${o.outlet} | ${o.headline} | MEANS ${means ?? '-'} | ${order.slice(0, 3).map(([p, k]) => `${p.toFixed(2)}${k === all.length - 1 ? ' (editors)' : ''} ${all[k].text.split(' ').slice(0, 30).join(' ')}`).join(' || ')}`);
  }
  const found = new Map<string, { x: Said; near: number }[]>();
  if (v) for (const { o, list } of others) { found.set(o.id, list.map((x, k) => ({ x, near: alike(v[i], v[i + 1 + k]) }))); i += 1 + list.length; }
  for (const o of need) { const p = pages.pictures?.get(o.url); if (p && known[o.id]) known[o.id].p = p; }
  for (const o of opinions) {
    if (o.takeaway) continue;
    const mine = known[o.id]?.t, first = pointIn(o.summary, o.headline);
    if (mine) { o.takeaway = mine; o.quoted = true; } else if (first) o.takeaway = cleanStart(first);
  }
  const from = addMeans(opinions, state, found);
  if (settings.show) for (const o of opinions) log(`Means | ${o.outlet} | ${o.headline} | ${o.means ? `${o.means.text} (${o.means.by})` : '-'} | ${(found.get(o.id) ?? []).map((y) => `${y.near.toFixed(2)} ${y.x.text}`).slice(0, 3).join(' || ')}`);
  for (const [id, x] of Object.entries(known)) if (at - x.at > 25 * 24 * 3.6e6) delete known[id];
  log(`Key takeaways: ${opinions.filter((o) => o.takeaway).length} of ${opinions.length} pieces. Read ${read.size} free pages now, ${quoted} of them bring a sentence of their own, ${pages.no.size} may not be read or show little, ${pages.late.size} did not answer. What could follow: ${from.own} from the authors, ${from.reports} from free reports`);
}

/** What free reports on the same subject say about what may follow: the story of this edition first, then the reports of the last weeks. */
export function reportsOn(o: Opinion, stories: Map<string, Story>): Said[] {
  const s = o.story ? stories.get(o.story) : undefined, seen = new Set<string>(), lands = new Set([o.country, ...placesIn(o.headline, o.summary)]);
  // What another country's budget may bring has nothing to do with this one.
  const here = (t: string) => { const l = placesIn(t); return !l.length || l.some((iso) => lands.has(iso)); };
  return [...(s?.known?.why ? [s.known.why] : []), ...(s?.known?.facts ?? []), ...(o.reads ?? []).flatMap((r) => sentences(r.text ?? '').map((text) => ({ text, by: r.outlet, url: r.url }))), ...(nearby.get(o.id) ?? []).flatMap((d) => sentences(tidyText(d.summary.slice(0, 900))).map((text) => ({ text, by: d.outlet, url: d.url })))]
    .filter((x) => x.by !== 'Wikipedia' && implies(x.text) > 1 && whole(x.text) && !/^["“‘']/.test(x.text) && !ofMine(x.text) && here(x.text) && nlp(x.text).verbs().found && !seen.has(x.text) && !!seen.add(x.text)).slice(0, 12);
}
/**
 * Gives every piece the line on what could follow. Of one that is for sale nothing is read, so there a free report says it, with its name.
 * No sentence comes twice: when many pieces speak of the same news, each of them gets another one.
 */
export function addMeans(opinions: Opinion[], state: State, found: Map<string, { x: Said; near: number }[]>): { own: number; reports: number } {
  const used: string[] = [], n = { own: 0, reports: 0 };
  const good = (t: string, o: Opinion) => !bare(`${o.headline} ${o.summary} ${o.takeaway ?? ''}`).includes(bare(t).slice(0, 60)) && !sameThing(t, o.takeaway ?? o.headline) && used.every((u) => u !== t && !sameThing(u, t));
  for (const o of opinions) { const m = state.points?.[o.id]?.m; if (m && good(m, o)) { o.means = { text: m, by: o.outlet, url: o.url }; used.push(m); n.own++; } }
  for (const o of opinions) {
    if (o.means) continue;
    // A few words in common make it sure that both speak of the same thing. Short titles are close to nearly everything.
    const mine = new Set(tokens(`${o.headline} ${o.summary}`));
    const m = (found.get(o.id) ?? []).filter((y) => y.near >= 0.45 && new Set(tokens(y.x.text).filter((t) => mine.has(t))).size > (y.near > 0.55 ? 0 : 1)).sort((a, b) => b.near + Math.min(7, implies(b.x.text)) * 0.02 - a.near - Math.min(7, implies(a.x.text)) * 0.02).find((y) => good(y.x.text, o))?.x;
    if (m) { o.means = m; used.push(m.text); n.reports++; }
  }
  return n;
}

/** A logo, the face of the author, or the one picture that a site puts on everything: none of them shows what a piece is about. */
const GENERIC = /(?:^|[/_.-])(?:logos?|default|avatars?|placeholder|profiles?|headshots?|authors?|bylines?|social|sharing|fallback|generic|og[_-]?image|icons?|masthead|no[_-]?image|blank|favicon|columnists?|contributors?)(?:[/_.-]|\d|$)/i;
/** The photo of a piece comes from its own publication, with its name and the way to the piece. */
export function addViewPictures(opinions: Opinion[], docs: { url: string; title: string; picture?: string }[], state: State, log: (s: string) => void): void {
  const open = (t: string) => { try { return decodeURIComponent(t); } catch { return t; } }, file = (u: string) => u.replace(/[?#].*$/, ''), by = new Map<string, Set<string>>(), feed = new Map<string, string>();
  for (const d of docs) if (d.picture) { feed.set(d.url, d.picture); by.set(file(d.picture), (by.get(file(d.picture)) ?? new Set()).add(bare(d.title))); }
  for (const o of opinions) { const p = state.points?.[o.id]?.p; if (p && !feed.has(o.url)) by.set(file(p), (by.get(file(p)) ?? new Set()).add(bare(o.headline))); }
  const ok = (u: string | undefined): u is string => !!u && !GENERIC.test(file(u)) && !/\.(?:svg|gif)$/i.test(file(u)) && (by.get(file(u))?.size ?? 0) < 2;
  const n = { feed: 0, page: 0 };
  for (const o of opinions) {
    if (o.picture) continue;
    // "Hatem_Sadiq.jpeg" shows the author.
    const names = (o.author ?? '').toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').match(/[a-z]{3,}/g) ?? [], face = (u: string) => { const f = open(file(u).split('/').pop() ?? '').toLowerCase(); return names.length > 1 && names.filter((w) => f.includes(w)).length > 1; };
    const a = feed.get(o.url), b = state.points?.[o.id]?.p, url = ok(a) && !face(a) ? a : ok(b) && !face(b) ? b : undefined;
    if (!url) continue;
    // Some feeds only ask for a stamp of 300 dots. The same address gives a larger one.
    o.picture = { url: url.replace(/(\/wp-content\/uploads\/[^?]+\?(?:[^#]*&)?w=)[1-6]\d\d(?=$|&)(?!.*[?&]h=)/, '$11000'), credit: o.outlet, link: o.url };
    if (url === a) n.feed++; else n.page++;
  }
  log(`Photos of editorials and magazine pieces: ${n.feed + n.page} of ${opinions.length}, ${n.feed} from the feeds, ${n.page} from the pages themselves`);
}
