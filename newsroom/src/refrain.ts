import { sentences } from '../../src/lib/text';

const flat = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, '').replace(/\s+/g, ' ').trim();
/** The same to the end, or as far as the shorter one goes when it was cut. "The minister said this on Monday about ..." goes on in another way each time and is news. */
const same = (a: string, b: string) => a === b || (Math.min(a.length, b.length) >= 40 && (a.startsWith(b) || b.startsWith(a)));
/** Who said it belongs to the news, also when three reports come from one press briefing. */
const SAID = /\b(?:said|says|stated|told|announced|reported|according to|wrote|added)\b/i;
/**
 * Some papers put the same words under every article: "To access this post, you must purchase ...". They say nothing about the news, and ten
 * reports with them looked like one story. Finds them in the items of one feed and gives back what takes them out of a text.
 */
export function refrains(texts: string[]): (text: string) => string {
  const lists = [...new Set(texts)].map((t) => sentences(t)), first = new Map<string, number>();
  const later = lists.map((l) => [...new Set(l.slice(1).filter((x) => !SAID.test(x)).map(flat))].filter((x) => x.length >= 14));
  const often = new Set(later.flatMap((l, i) => l.filter((x) => later.filter((o, k) => k !== i && o.some((y) => same(x, y))).length >= 2)));
  // What stands first can also be the same news in four reports. Only a short line that is the same to the end counts.
  for (const [a] of lists) if (a && a.length < 90 && /[^.][.!]$/.test(a)) first.set(a, (first.get(a) ?? 0) + 1);
  const starts = new Set([...first].filter(([, n]) => n >= 4).map(([k]) => k));
  if (!often.size && !starts.size) return (t) => t;
  return (t) => sentences(t).filter((s, i) => !(i ? often.has(flat(s)) : starts.has(s))).join(' ');
}
