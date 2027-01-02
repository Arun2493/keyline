import type { Edition, Story } from '../types';
import { allOf } from './all';
import { tokens } from './cluster';

const bags = new WeakMap<Edition, { s: Story; w: Set<string> }[]>();
/** Other stories about the same people and places. A word counts more when few stories have it. */
export function relatedTo(s: Story, e: Edition | undefined, most = 3): Story[] {
  if (!e) return [];
  let list = bags.get(e);
  if (!list) bags.set(e, (list = allOf(e).map((x) => ({ s: x, w: new Set(tokens(`${x.headline} ${x.summary}`)) }))));
  const n = new Map<string, number>();
  for (const { w } of list) for (const t of w) n.set(t, (n.get(t) ?? 0) + 1);
  const mine = new Set(tokens(`${s.headline} ${s.summary}`)), head = new Set(tokens(s.headline)), worth = (t: string) => Math.log(list!.length / (n.get(t) ?? 1));
  return list.filter((x) => x.s.id !== s.id).map(({ s: x, w }) => {
    const both = [...mine].filter((t) => w.has(t) && (n.get(t) ?? 0) < 25), points = both.reduce((a, t) => a + worth(t) * (head.has(t) ? 1.5 : 1), 0), lands = x.countries.filter((c) => s.countries.includes(c)).length;
    return { x, points: points + Math.min(2, lands) * 1.5, both: both.length };
  }).filter((r) => r.both >= 2 && r.points >= 9).sort((a, b) => b.points - a.points).slice(0, most).map((r) => r.x);
}
