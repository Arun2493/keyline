import table from '../data/widths.json';

/** Works out how much room a text needs before it is drawn, from the real letter widths of our typefaces. */
export type Face = keyof typeof table.w;
const AT = new Map([...table.chars].map((ch, i) => [ch, i]));
const widthOf = (s: string, face: Face) => {
  const w = table.w[face];
  let sum = 0;
  for (const ch of s) {
    const i = AT.get(ch);
    sum += i !== undefined ? w[i] : ch > '\u2e80' ? 1000 : 580;
  }
  return sum / 1000;
};

/** How wide one line of text is at a font size. */
export const textWidth = (text: string, size: number, face: Face, tight = false) => (widthOf(text, face) + (tight ? [...text].length * -0.018 : 0)) * size;

/** Lines a text needs at a font size. `tight` is for headlines, whose letters stand a little closer. */
export function lines(text: string, size: number, width: number, face: Face, tight = false): number {
  // A little less than the real width, because sizes are rounded to half points.
  const max = (width * 0.985) / size, gap = widthOf(' ', face), pull = tight ? -0.018 : 0;
  let n = 1, used = 0;
  for (const w of text.split(/\s+/)) {
    const own = widthOf(w, face) + w.length * pull;
    if (used && used + gap + pull + own > max) { n++; used = own; } else used += (used ? gap + pull : 0) + own;
  }
  return n;
}
/** The first size, largest first, whose height fits the room. */
export function fit(sizes: number[], height: (size: number) => number, room: number): number {
  return sizes.find((s) => height(s) <= room) ?? sizes[sizes.length - 1];
}
