import { isPaid } from '../../src/lib/paid';
import { claimOf, cleanStart, pointIn, quotable, standsAlone } from '../../src/lib/takeaway';
import { sentences } from '../../src/lib/text';
import type { Opinion } from '../../src/types';
import { readArticles, Pages } from './article';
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
/** The sentences of a piece that could be its point. */
export function candidates(list: string[], headline: string): Candidate[] {
  const head = bare(headline), seen = new Set<string>(), n = list.length;
  return list.flatMap((p, i) => quotable(sentences(p)).map(({ text, whole }) => ({ text: cleanStart(text), whole, place: n < 2 ? 0.5 : i / (n - 1) })))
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
    return near * 0.55 + (alike(v[i], middle) / size) * 0.3 + x.whole * 0.17 + place - (near > 0.93 ? 0.2 : 0);
  });
}

/** Every piece gets its point. `state` remembers it, so each page is read only once. */
export async function addPoints(opinions: Opinion[], state: State, at: number, log: (s: string) => void, reader: (urls: string[], seconds: number) => Promise<Pages> = readArticles): Promise<void> {
  const known = (state.points ??= {}), need = opinions.filter((o) => !o.takeaway && !known[o.id] && !isPaid(o.outlet));
  const pages = await reader(need.map((o) => o.url), 100), read = new Map(need.flatMap((o) => { const l = pages.read.get(o.url); return l ? [[o.id, l] as const] : []; }));
  for (const o of need) if (pages.no.has(o.url)) known[o.id] = { at };
  // Compare everything in one go, because starting the model takes the longest.
  const work = opinions.filter((o) => read.has(o.id)).map((o) => {
    const first = pointIn(o.summary, o.headline), list = candidates(read.get(o.id)!, o.headline);
    // The lines of the editors count, unless they are only the first words of the article.
    const start = bare(read.get(o.id)!.slice(0, 3).join(' ')), own = !start.includes(bare(o.summary).slice(0, 60));
    return { o, list, first, own };
  }).filter((x) => x.list.length > 3);
  const texts = work.flatMap(({ o, list, first }) => [`${o.headline}. ${o.summary}`.slice(0, 500), cleanStart(first), ...list.map((c) => c.text)]);
  const v = await meanings(texts, log);
  let i = 0, quoted = 0;
  for (const { o, list, first, own } of work) {
    const about = v?.[i], mine = v?.[i + 1], theirs = v?.slice(i + 2, i + 2 + list.length);
    i += 2 + list.length;
    if (!v || !about || !mine || !theirs) continue;
    const all: Candidate[] = [...list, { text: cleanStart(first), place: 0.5, whole: claimOf(cleanStart(first)) }], points = weigh(all, [...theirs, mine], about);
    // What the editors wrote stands closest to itself, so that part does not count for it.
    // A long feature tells a story, and there the editors know best what it is about.
    points[points.length - 1] = (own ? 0.5 : 0.3) + (o.kind === 'Magazine' ? 0.12 : 0) + claimOf(cleanStart(first)) * 0.17 + (alike(mine, about) - 0.7) * 0.2;
    const order = points.map((p, k) => [p, k] as const).sort((a, b) => b[0] - a[0]), best = order[0][1], isOwn = best === all.length - 1;
    known[o.id] = isOwn ? { at } : { at, t: all[best].text };
    if (!isOwn) quoted++;
    if (settings.show) log(`Point | ${o.outlet} | ${o.headline} | ${order.slice(0, 3).map(([p, k]) => `${p.toFixed(2)}${k === all.length - 1 ? ' (editors)' : ''} ${all[k].text.split(' ').slice(0, 30).join(' ')}`).join(' || ')}`);
  }
  for (const o of opinions) {
    if (o.takeaway) continue;
    const mine = known[o.id]?.t, first = pointIn(o.summary, o.headline);
    if (mine) { o.takeaway = mine; o.quoted = true; } else if (first) o.takeaway = cleanStart(first);
  }
  for (const [id, x] of Object.entries(known)) if (at - x.at > 25 * 24 * 3.6e6) delete known[id];
  log(`Key takeaways: ${opinions.filter((o) => o.takeaway).length} of ${opinions.length} pieces. Read ${read.size} free pages now, ${quoted} of them bring a sentence of their own, ${pages.no.size} may not be read or show little, ${pages.late.size} did not answer`);
}

