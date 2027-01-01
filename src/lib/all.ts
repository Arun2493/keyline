import type { Edition, Story } from '../types';

const made = new WeakMap<Edition, Story[]>();
/** Every story of an edition: the big ones first, and after them the top story of each country that has none among those. */
export function allOf(e?: Edition | null): Story[] {
  if (!e) return [];
  let list = made.get(e);
  if (!list) made.set(e, (list = e.lands?.length ? [...e.stories, ...e.lands] : e.stories));
  return list;
}
export const storyOf = (e: Edition | null | undefined, id: string): Story | undefined => allOf(e).find((s) => s.id === id) ?? e?.good?.find((s) => s.id === id);
