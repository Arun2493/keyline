import table from '../data/widths.json';
import { FOREIGN, roomFor, tr } from './lang';

/** Works out how much room a text needs before it is drawn, from the real letter widths of our typefaces. */
export type Face = keyof typeof table.w;
const AT = new Map([...table.chars].map((ch, i) => [ch, i]));
/** The average letter of scripts that the phone's own typeface draws, in thousandths of the size. Signs above and below take no room. */
function other(ch: string): number {
  const n = ch.codePointAt(0)!;
  if (n >= 0x2e80) return 1000;
  if (n >= 0x0900 && n <= 0x0dff) {
    const at = n % 0x80, sign = at <= 3 || (at >= 0x3a && at <= 0x57 && at !== 0x3d && at !== 0x50) || at === 0x62 || at === 0x63;
    const [letter, mark] = n < 0x0980 ? [600, 130] : n < 0x0a00 ? [610, 160] : n < 0x0c00 ? [800, 330] : n < 0x0c80 ? [680, 190] : [860, 330];
    return sign ? mark : letter;
  }
  if (n >= 0x0600 && n <= 0x06ff) return n >= 0x064b && n <= 0x065f ? 0 : 520;
  return n >= 0x0400 && n <= 0x052f ? 600 : 580;
}
const widthOf = (s: string, face: Face) => {
  const w = table.w[face];
  let sum = 0;
  for (const ch of s) {
    const i = AT.get(ch);
    sum += i !== undefined ? w[i] : other(ch);
  }
  return sum / 1000;
};

/** How wide one line of text is at a font size. The text counts in the language of the reader. */
export function textWidth(raw: string, size: number, face: Face, tight = false) {
  const text = tr(raw);
  return (widthOf(text, face) + (tight && !FOREIGN.test(text) ? [...text].length * -0.018 : 0)) * size;
}

/** Lines a text needs at a font size. `tight` is for headlines, whose letters stand a little closer. Scripts that need more height count as more lines. */
export function lines(raw: string, size: number, width: number, face: Face, tight = false): number {
  const text = tr(raw);
  // A little less than the real width, because sizes are rounded to half points.
  const max = (width * 0.985) / size, gap = widthOf(' ', face), pull = tight && !FOREIGN.test(text) ? -0.018 : 0;
  let n = 1, used = 0;
  // Chinese and Japanese may break a line after every letter.
  for (const w of text.replace(/([\u2e80-\u9fff\uff00-\uffef])/g, '$1\u200b').split(/\s+/)) {
    let first = true;
    for (const piece of w.split('\u200b')) {
      if (!piece) continue;
      const own = widthOf(piece, face) + piece.length * pull, space = used && first ? gap + pull : 0;
      if (used && used + space + own > max) { n++; used = own; } else used += space + own;
      first = false;
    }
  }
  return n * roomFor(text);
}
/** The first size, largest first, whose height fits the room. */
export function fit(sizes: number[], height: (size: number) => number, room: number): number {
  return sizes.find((s) => height(s) <= room) ?? sizes[sizes.length - 1];
}
