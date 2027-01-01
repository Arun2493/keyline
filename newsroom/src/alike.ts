import type { Story } from '../../src/types';

/**
 * Does this story tell the same news as that one, in the same language? It works in every language without a model: rare words count much,
 * common words nearly nothing. A name, a place and a number that stand in both are a strong sign.
 */
export interface Told { head: string[]; all: Set<string>; lead: string[] }

const CUT: Record<string, number> = { ar: 4 };
/** Words without their endings: "Angriffe" and "Angriffen", "ഗാസയിൽ" and "ഗാസയുടെ". Chinese and Japanese have no spaces, so pairs of letters stand for words. */
export function roots(text: string, code: string): string[] {
  // "गुरेज़" and "गुरेज" are one place. Some papers leave the dot out.
  const low = text.normalize('NFD').replace(/[\u093c\u09bc\u200c\u200d]/g, '').normalize('NFC').toLowerCase(), out: string[] = [];
  if (code === 'zh' || code === 'ja') {
    for (const run of low.match(/[\u3040-\u30ff\u3400-\u9fff]+|\d+|[a-z]+/g) ?? []) if (/^[\da-z]/.test(run)) out.push(run); else for (let i = 0; i + 1 < run.length; i++) out.push(run.slice(i, i + 2));
    return [...new Set(out)];
  }
  // "2027இல்" is the year with an ending. A year says nothing about what happened.
  for (const w of low.match(/\d+|[\p{L}\p{M}]+/gu) ?? []) {
    if (/^\d+$/.test(w)) { if (w.length > 1 && !/^20[12]\d$/.test(w)) out.push(w); continue; }
    if (w.length < 3) continue;
    const bare = code === 'ar' ? w.replace(/^(?:وال|بال|كال|فال|لل|ال|[وبلف](?=.{4}))/, '') : w;
    out.push(bare.slice(0, CUT[code] ?? (/[\u0900-\u0dff]/.test(w) ? 5 : 6)));
  }
  return [...new Set(out)];
}
const first = (t: string) => (/^.{20,}?(?:[.!?](?=\s|$)|[।॥。！？؟])/su.exec(t)?.[0] ?? t).slice(0, 260);

/** All that a story says, for comparing it with others. */
export const toldBy = (s: Pick<Story, 'summary' | 'sources' | 'points'>) => [s.summary, ...s.sources.map((x) => x.title), ...s.points].join(' ');
/** Two stories that name countries: the same one, or not a single one in common. */
export const where = (a: string[], b: string[]): 'here' | 'far' | '' => (a.length && b.length ? (a.some((x) => b.includes(x)) ? 'here' : 'far') : '');

/** `pool` is what was written in this language lately. It tells which words are common. */
export function comparer(code: string, pool: string[]) {
  const seen = new Map<string, number>();
  for (const t of pool) for (const w of roots(t, code)) seen.set(w, (seen.get(w) ?? 0) + 1);
  const rare = (w: string) => Math.max(0, Math.log(Math.max(60, pool.length) / (seen.get(w) ?? 1)) - 1.3), sum = (l: string[], up: number) => l.reduce((n, w) => n + rare(w) ** up, 0);
  const told = (headline: string, text: string): Told => ({ head: roots(headline, code), all: new Set(roots(`${headline} ${text}`, code)), lead: roots(`${headline} ${first(text)}`, code) });
  const inside = (l: string[], t: Set<string>) => sum(l.filter((w) => t.has(w)), 1.5) / (sum(l, 1.5) || 1);
  const marks = (a: Told, b: Told): [number, number, boolean] => {
    const has = new Set(b.lead), both = a.lead.filter((w) => has.has(w));
    return [sum(both, 2) / (Math.sqrt(sum(a.lead, 2) * sum(b.lead, 2)) || 1), Math.sqrt(inside(a.head, b.all) * inside(b.head, a.all)), both.some((w) => /^\d{2,}$/.test(w))];
  };
  /** News from different countries is only one story when it has the very same words. In the same country less is enough. */
  const same = (a: Told, b: Told, place: 'here' | 'far' | '' = '') => {
    const [near, heads, number] = marks(a, b);
    if (place === 'far') return heads >= 0.62;
    if (place === 'here' && near >= 0.075 && heads >= 0.245) return true;
    return (near >= 0.2 && heads >= 0.15) || heads >= 0.46 || (near >= 0.12 && heads >= 0.31) || (near >= 0.15 && heads >= 0.25) || (number && heads >= 0.33);
  };
  return { told, marks, same };
}
