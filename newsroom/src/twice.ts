import { reports } from '../../src/lib/compose';
import type { Story } from '../../src/types';
import { alike, meanings } from './meaning';

/**
 * Two groups of articles can tell one event in other words: "Storm bears down on California" and "New Year's storms cause chaos".
 * Their words differ, but not their meaning. Then the story with more papers behind it stays, and it gets the papers of the other one.
 * A country never loses its only story this way. Gives back what is left.
 */
export async function tellOnce(stories: Story[], lands: Story[], log: (s: string) => void): Promise<{ stories: Story[]; lands: Story[] }> {
  const all = [...stories, ...lands], v = await meanings(all.map((s) => `${s.headline}. ${s.summary.slice(0, 220)}`), log);
  if (!v) return { stories, lands };
  const pairs: { near: number; a: number; b: number }[] = [], gone = new Set<number>(), said: string[] = [];
  for (let a = 0; a < all.length; a++) for (let b = a + 1; b < all.length; b++) {
    const near = alike(v[a], v[b]);
    // News from the markets sounds alike every day, and the same can happen in two countries.
    if (near >= 0.745 || (near >= 0.67 && all[a].topic !== 'business' && all[a].countries.some((x) => all[b].countries.includes(x)))) pairs.push({ near, a, b });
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
