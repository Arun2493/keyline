import { tokens } from '../../src/lib/cluster';
import { reports } from '../../src/lib/compose';
import { placesIn } from '../../src/lib/geo';
import type { Story } from '../../src/types';
import { isWord } from './case';
import { alike, meanings } from './meaning';

const NAME = /(?<!\p{L})\p{Lu}\p{Ll}{2,}(?: \p{Lu}[\p{L}’'-]+){1,2}/gu, OFFICE = /(?<!\p{L})(?:President|Prime Minister|PM|Premier|Chancellor|King|Queen|Prince|Princess|Pope|Minister|Governor|Senator|Secretary|Mayor|Justice|Judge|General) (\p{Lu}[\p{L}’'-]+(?: \p{Lu}[\p{L}’'-]+){0,2})/gu;
/** Who is in the news: "Seyi Vibez". A president is in many of them, so those with an office do not count. */
function peopleOf(s: Story): Set<string> {
  const text = [`${s.headline}. ${s.summary}`, ...(reports.get(s.id) ?? []).slice(0, 8).map((d) => `${d.title}. ${d.summary.slice(0, 500)}`)].join(' | '), office = [...text.matchAll(OFFICE)].map((m) => m[1]);
  return new Set((text.match(NAME) ?? []).filter((n) => !placesIn(n).length && !n.split(' ').every((w) => isWord(w)) && !office.some((o) => o.includes(n) || n.includes(o))));
}

/** What a country counts once a month. Two headlines about it are one piece of news. */
const FIGURES = [/\b(?:inflation|consumer prices?|cpi|cost of living)\b|\bprices (?:jump|r[io]se|climb|surge|f[ae]ll|ease)/i, /\b(?:gdp|economic growth)\b|\beconomy (?:grows?|grew|shrinks?|shrank|expands?|expanded|contracts?)\b/i, /\b(?:unemployment|jobless)\b/i, /\bexports?\b.{0,40}\b(?:r[io]se|rises?|jump\w*|surge\w*|hit|record|f[ae]ll|drop\w*|grow|grew)\b/i];

/**
 * Two groups of articles can tell one event in other words: "Storm bears down on California" and "New Year's storms cause chaos".
 * Their words differ, but not their meaning. Then the story with more papers behind it stays, and it gets the papers of the other one.
 * A country never loses its only story this way. Gives back what is left.
 */
export async function tellOnce(stories: Story[], lands: Story[], log: (s: string) => void): Promise<{ stories: Story[]; lands: Story[] }> {
  const all = [...stories, ...lands], v = await meanings([...all.map((s) => `${s.headline}. ${s.summary.slice(0, 220)}`), ...all.map((s) => s.headline)], log);
  if (!v) return { stories, lands };
  const pairs: { near: number; a: number; b: number }[] = [], gone = new Set<number>(), said: string[] = [];
  const who = all.map(peopleOf), seen = new Map<string, number>(), words = all.map((s) => new Set(tokens(`${s.headline} ${s.summary}`)));
  for (const w of who) for (const n of w) seen.set(n, (seen.get(n) ?? 0) + 1);
  /** One storm over one country, one figure of one country, or one singer whom no other story knows. */
  const oneOf = (a: number, b: number, near: number): boolean => {
    if (near < 0.42 || !all[a].countries[0] || all[a].countries[0] !== all[b].countries[0]) return false;
    const both = [...words[a]].filter((x) => words[b].has(x));
    // "Peru December prices jump 1.37%" and "Peru inflation exceeds all forecasts".
    if (near >= 0.56 && FIGURES.some((re) => [all[a], all[b]].every((s) => re.test(s.headline)))) return true;
    if (all[a].topic === 'climate' && all[b].topic === 'climate' && near >= 0.56 && both.length > 2) return true;
    const name = [...who[a]].find((n) => who[b].has(n) && seen.get(n)! < 4 && [all[a], all[b]].some((s) => `${s.headline} ${s.summary}`.includes(n)));
    if (!name) return false;
    const mine = new Set(tokens(name)), more = both.filter((x) => !mine.has(x)).length;
    return more > 2 || (more > 1 && near >= 0.5);
  };
  for (let a = 0; a < all.length; a++) for (let b = a + 1; b < all.length; b++) {
    const near = alike(v[a], v[b]);
    // News from the markets sounds alike every day, and the same can happen in two countries.
    if (near >= 0.745 || (near >= 0.67 && all[a].topic !== 'business' && all[a].countries.some((x) => all[b].countries.includes(x))) || oneOf(a, b, near) || (near >= 0.57 && all[a].topic !== 'business' && all[a].countries[0] === all[b].countries[0] && alike(v[all.length + a], v[all.length + b]) >= 0.61)) pairs.push({ near, a, b });
  }
  for (const { near, a, b } of pairs.sort((x, y) => y.near - x.near)) {
    if (gone.has(a) || gone.has(b)) continue;
    const [stays, goes] = all[b].outlets > all[a].outlets && b < stories.length ? [b, a] : [a, b], land = all[goes].countries[0];
    if (land && !all.some((s, i) => i !== goes && !gone.has(i) && s.countries[0] === land)) continue;
    gone.add(goes);
    join(all[stays], all[goes]);
    said.push(`${near.toFixed(2)} "${all[goes].headline}" is told by "${all[stays].headline}"`);
  }
  log(`The same event in other words: ${said.length}${said.length ? `. ${said.join(' | ')}` : ''}`);
  return { stories: stories.filter((_, i) => !gone.has(i)), lands: lands.filter((_, i) => !gone.has(stories.length + i)) };
}

/** The papers behind the second story count for the first one too. */
function join(s: Story, other: Story) {
  const mine = reports.get(s.id) ?? [], more = (reports.get(other.id) ?? []).filter((d) => !mine.some((x) => x.url === d.url)), seen = new Set(s.sources.map((x) => x.outlet));
  s.sources = [...s.sources, ...other.sources.filter((x) => !seen.has(x.outlet) && seen.add(x.outlet))].slice(0, 12);
  if (!mine.length || !more.length) return;
  const docs = [...mine, ...more];
  reports.set(s.id, docs);
  s.outlets = Math.max(s.outlets, new Set(docs.map((d) => d.outlet)).size);
  s.nations = Math.max(s.nations, new Set(docs.map((d) => d.country).filter(Boolean)).size);
}
