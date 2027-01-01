import { sameNews } from '../../src/lib/cluster';
import { reports } from '../../src/lib/compose';
import { hash } from '../../src/lib/text';
import type { Story } from '../../src/types';
import type { State } from './state';

/** So many articles of one story are remembered, and for so long. */
const MOST = 80, LONG = 4 * 864e5;
/**
 * The oldest article gives a story its name. When that article is gone, the next one would give it another name, and then a shared link,
 * a saved story and the mark "read" would lose it. So a story keeps the name under which most of its articles were told before.
 * `taken` are the names that other stories have already. Says how many stories got their old name back.
 */
export function keepNames(stories: Story[], state: State, at: number, taken: Set<string> = new Set()): number {
  const names = (state.names ??= {}), docs = stories.map((s) => reports.get(s.id)), when = (s: Story) => Date.parse(s.updatedAt ?? s.publishedAt);
  // Stories from before this memory began, by the articles that they name.
  for (const s of [...Object.values(state.briefs).map((b) => b.story), ...Object.values(state.lands ?? {})]) if (!names[s.id] && at - when(s) < LONG) names[s.id] = { at: Math.min(at, when(s)), head: s.headline, of: [...new Set(s.sources.map((x) => hash(x.url)))] };
  const mine = stories.map((s, i) => [...new Set((docs[i] ?? s.sources).map((d) => hash(d.url)))].slice(0, MOST)), by = new Map<string, string[]>();
  for (const [id, n] of Object.entries(names)) if (!taken.has(id)) for (const k of n.of) { const l = by.get(k); if (l) l.push(id); else by.set(k, [id]); }
  const pairs = stories.flatMap((s, i) => {
    const n = new Map<string, number>();
    for (const k of mine[i]) for (const id of by.get(k) ?? []) n.set(id, (n.get(id) ?? 0) + 1);
    // Half of the articles are the same, or a few of them and the headline too.
    return [...n].filter(([id, both]) => both * 2 >= Math.min(mine[i].length, names[id].of.length) || (both > 1 && sameNews(s.headline, names[id].head))).map(([id, both]) => ({ i, id, both }));
  }).sort((a, b) => b.both - a.both || names[b.id].at - names[a.id].at || a.i - b.i);
  const given = new Map<number, string>();
  for (const { i, id } of pairs) if (!given.has(i) && !taken.has(id)) { given.set(i, id); taken.add(id); }
  // Who has no name from before takes its own, unless another story has it now.
  stories.forEach((s, i) => { if (given.has(i)) return; let id = s.id; while (taken.has(id)) id = hash(`${id} ${at}`); given.set(i, id); taken.add(id); });
  let back = 0;
  for (const s of stories) reports.delete(s.id);
  stories.forEach((s, i) => {
    const id = given.get(i)!;
    if (id !== s.id) back++;
    s.id = id;
    if (docs[i]) reports.set(id, docs[i]!);
    names[id] = { at, head: s.headline, of: mine[i] };
  });
  for (const [id, n] of Object.entries(names)) if (at - n.at > LONG) delete names[id];
  return back;
}
