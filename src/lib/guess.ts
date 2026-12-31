import type { Story } from '../types';
import { hash } from './text';

/** Three answers for the number of a story: the real one and two that are clearly off. */
export interface Guess {
  options: string[];
  answer: number;
  /** Each answer next to the largest one, from 0 to 1. Not for years. */
  sizes?: number[];
}

/** Nobody plays with numbers when people were killed or hurt. */
const SAD = /\b(kill\w*|dead(ly|liest)?|deaths?|die[ds]?|dying|murder\w*|injur\w*|wound\w*|hurt|missing|victims?|casualt\w*|crush|flee|fled|homeless|suicide\w*|abus\w*|rape\w*)\b/i;

const SMALL = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' ');
/** All numbers a text mentions, also "seven" and "half". */
const numbersIn = (t: string) => [
  ...[...t.matchAll(/\d[\d,]*(?:\.\d+)?/g)].map((m) => +m[0].replace(/,/g, '')),
  ...t.toLowerCase().split(/[^a-z]+/).flatMap((w) => (SMALL.includes(w) ? [SMALL.indexOf(w)] : w === 'half' ? [50] : w === 'third' ? [33] : w === 'quarter' ? [25] : [])),
];

export function guessOf(s: Pick<Story, 'id' | 'headline' | 'summary' | 'number'>): Guess | null {
  const n = s.number;
  if (!n || /:/.test(n.label) || SAD.test(`${s.headline} ${s.summary} ${n.label}`)) return null;
  const m = /^([^\d\s]{0,3})(\d[\d,]*)(\.\d+)?(\s?(?:%|[\p{L}²³]+(?:\s\p{L}+)?)?)$/u.exec(n.value.trim());
  if (!m || /^(st|nd|rd|th)$/.test(m[4])) return null;
  const [, front, whole, rest = '', unit] = m, real = +(whole.replace(/,/g, '') + rest), places = Math.max(0, rest.length - 1);
  // The reader has just seen it, so it is no guess.
  const year = !front && !unit.trim() && !whole.includes(',') && real >= 1700 && real <= 2100;
  if (!(real >= 2) || numbersIn(`${s.headline} ${s.summary}`).some((x) => (year ? x === real : Math.abs(x - real) <= real * 0.04))) return null;
  const seed = parseInt(hash(s.id).slice(-4), 36) || 0;
  let off: number[];
  if (year) {
    const steps = real > 2026 ? [3, 7, 12] : real > 2000 ? [-14, -9, -5, 4, 8] : [-41, -24, -13, 12, 27];
    off = steps.map((d) => real + d).filter((y) => real > 2026 || y < 2026);
  } else if (unit.trim() === '%') off = [0.25, 0.5, 0.68, 1.4, 1.9].map((f) => real * f).filter((x) => x <= 96 && x >= 2 && Math.abs(x - real) >= 8);
  else off = [[0.12, 0.42], [0.36, 2.7], [2.6, 7.5]][seed % 3].map((f) => real * f);
  const digits = Math.min(3, Math.max(1, whole.replace(/,/g, '').replace(/0+$/, '').length + places));
  const tidy = (x: number) => { if (year) return Math.round(x); const p = 10 ** (Math.floor(Math.log10(x)) - digits + 1), y = Math.round(x / p) * p; return +(places ? y.toFixed(places) : String(Math.max(1, Math.round(y)))); };
  const wrong = [...new Set(off.map(tidy))].filter((x) => x !== real);
  if (wrong.length < 2) return null;
  const a = wrong[seed % wrong.length], b = wrong.filter((x) => x !== a)[(seed >> 3) % (wrong.length - 1)];
  const show = (x: number) => (x === real ? n.value.trim() : `${front}${year ? x : x.toLocaleString('en-US', { maximumFractionDigits: 2 })}${unit}`);
  const all = [real, a, b].sort((x, y) => x - y);
  return { options: all.map(show), answer: all.indexOf(real), ...(year ? {} : { sizes: all.map((x) => x / all[2]) }) };
}
