/** Pieces of three letters. They work in every language, also where no spaces stand between the words. */
const bits = (t: string): Set<string> => { const x = t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim(), out = new Set<string>(); for (let i = 0; i + 3 <= x.length; i++) out.add(x.slice(i, i + 3)); return out; };
const parts = (t: string): string[] => (t.match(/[^.!?。！？।؟]+(?:[.!?。！？।؟]+["”’»)]*(?=\s|$|[^\d\s])|$)/gu) ?? []).map((x) => x.trim()).filter((x) => x.length > 12);

/** The first sentence of a story that tells something the reader has not read there before. Another wording of the same is nothing new. */
export function newIn(text: string, before: string): string | undefined {
  const had = bits(before);
  if (!had.size) return undefined;
  // A number that was not there counts as new too: 72 where it was 65.
  const count = (t: string) => t.match(/\p{N}+(?:[.,]\p{N}+)*/gu) ?? [], old = new Set(count(before));
  return parts(text).find((x) => { const b = [...bits(x)]; return b.length > 12 && (b.filter((y) => had.has(y)).length / b.length < 0.5 || (old.size > 0 && count(x).some((n) => !old.has(n)))); });
}

/** How many stories fit into some minutes: a moment for each picture, and the time that its words take. */
export function inMinutes(list: { headline: string; summary: string }[], minutes: number): number {
  let sec = 0, n = 0;
  for (const s of list) { sec += 6 + `${s.headline} ${s.summary}`.split(/\s+/).length / 3.3; if (sec > minutes * 60 + 8) break; n++; }
  return Math.max(3, n);
}
