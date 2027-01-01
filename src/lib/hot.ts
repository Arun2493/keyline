import type { Edition } from '../types';
import { countryName, placesIn } from './geo';
import { tongue } from './lang';

const DULL = /^(New Year|New Years?|Year|Eve|Day|PM|President|Prime Minister|Minister|King|Queen|Pope|Court|Supreme Court|High Court|House|Senate|State|Police|Army|Government|Parliament|January|February|March|April|May|June|July|August|September|October|November|December|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|World|World Cup|The|This|That|What|Who|How|Why|When|Where|And|But|For|With|After|Before|Live|Video|Watch|Photos?|Breaking|Update|Exclusive|Analysis|Opinion|Here|His|Her|Its|Their|Mr|Mrs|Dr|CEO|Ltd|Inc|News|Times|Post|Daily|Today|Tomorrow|Yesterday|First|Second|Third|North|South|East|West|Happy|God|Christmas|FM|MP|MPs)$/;
const made = new WeakMap<Edition, string[]>();
/** The names that most headlines carry right now: people, places and firms. In other languages the countries, because only those have a translation for sure. */
export function hotWords(e: Edition | undefined, most = 14): string[] {
  if (!e) return [];
  const lands = new Map<string, number>();
  for (const s of e.stories) for (const iso of s.countries) lands.set(iso, (lands.get(iso) ?? 0) + Math.min(12, s.outlets));
  const top = [...lands].sort((a, b) => b[1] - a[1]).map(([iso]) => countryName(iso));
  if (tongue() !== 'en') return top.slice(0, most);
  const had = made.get(e);
  if (had) return had.slice(0, most);
  const n = new Map<string, { n: number; stories: Set<string> }>();
  const add = (name: string, id: string) => { const x = n.get(name) ?? { n: 0, stories: new Set<string>() }; x.n++; x.stories.add(id); n.set(name, x); };
  for (const s of e.stories.slice(0, 70)) for (const title of new Set([s.headline, ...s.sources.slice(0, 14).map((x) => x.title)])) {
    const words = title.split(/\s+/), long = words.filter((w) => w.length > 3);
    // Where Every Word Has A Capital, a capital does not show a name.
    if (long.filter((w) => /^[^a-z]/.test(w)).length > long.length * 0.7) continue;
    const clean = (w: string) => w.replace(/^[^\p{L}]+|[’']s?$|[^\p{L}]+$/gu, '').replace(/[’']s$/, ''), cap = (w?: string) => !!w && /^\p{Lu}[\p{L}’'-]*\p{Ll}/u.test(w) && (w.length > 2 || /^(Al|El|De|Le|La)$/.test(w));
    for (let i = 1; i < words.length; i++) {
      const a = clean(words[i]);
      if (!cap(a) || /[.:?!|–—-]$/.test(words[i - 1]) || /^[“‘"'(]/.test(words[i])) continue;
      const b = /[\p{L}]$/u.test(words[i]) ? clean(words[i + 1] ?? '') : '';
      if (cap(b) && !DULL.test(a)) { add(`${a} ${b}`, s.id); i++; } else if (!DULL.test(a)) add(a, s.id);
    }
  }
  const list = [...n].filter(([w, x]) => !DULL.test(w) && (w.includes(' ') ? x.n > 2 : x.n > 7 && x.stories.size > 3)).map(([w, x]) => ({ w, n: x.n + x.stories.size * 3 })).sort((a, b) => b.n - a.n), out: string[] = [];
  for (const { w } of list) {
    // "Donald Trump" and "Trump" are one. The form that more headlines use stands.
    if (out.some((o) => o.split(' ').some((p) => w.split(' ').includes(p)))) continue;
    // "Israeli" and "Britain" are countries again.
    if (!top.includes(w) && (!placesIn(w, '').length || w.includes(' ') || w === 'Trump') && !/^(Africa|Asia|Europe|America|Middle East)/.test(w)) out.push(w);
    if (out.length === 10) break;
  }
  const all = [...out.slice(0, 5), ...top.slice(0, 4), ...out.slice(5), ...top.slice(4, 8)];
  made.set(e, all);
  return all.slice(0, most);
}
