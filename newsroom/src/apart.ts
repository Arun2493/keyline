import { reports } from '../../src/lib/compose';
import type { Story } from '../../src/types';
import { alike, meanings } from './meaning';

/** An article that is less close than this to the story it stands in is about something else. Measured on 1137 articles in 330 stories: 4 in 100 are. */
const LEAST = 0.4;
/** With only two or three of them, nobody else says what the story is about, so they have to be closer: "Learning Mandarin" and "Mandarin in Xinjiang" share a word and not the news. */
const least = (n: number) => (n === 2 ? 0.54 : n === 3 ? 0.46 : LEAST);
/**
 * Articles come together by the words that they share, and now and then that goes wrong: a report on a firefighter stood among those on a
 * cardinal, because both were "accused of sexual assault", and eight reports on drones in Cuba stood among those on Iran. What they mean
 * tells them apart. Gives the ids of the articles that belong elsewhere. They make stories of their own.
 */
export async function strangers(stories: Story[], log: (s: string) => void): Promise<Set<string>> {
  const many = stories.filter((s) => (reports.get(s.id)?.length ?? 0) > 1), rows = many.flatMap((s, k) => reports.get(s.id)!.map((d) => ({ s, k, d })));
  const v = await meanings([...many.flatMap((s) => [`${s.headline}. ${s.summary.slice(0, 220)}`, s.headline]), ...rows.flatMap(({ d }) => [`${d.title}. ${d.summary.slice(0, 220)}`, d.title])], log);
  const out = new Map<string, string>();
  if (v) rows.forEach(({ s, k, d }, i) => {
    const [all, head] = [v[k * 2], v[k * 2 + 1]], [text, title] = [v[many.length * 2 + i * 2], v[many.length * 2 + i * 2 + 1]];
    if (Math.max(alike(all, text), alike(head, title), alike(all, title)) < least(reports.get(s.id)!.length)) out.set(d.id, `"${d.title}" is not about "${s.headline}"`);
  });
  log(`Articles that stood in a story about something else: ${out.size} of ${rows.length}${out.size ? `. ${[...out.values()].slice(0, 12).join(' | ')}` : ''}`);
  return new Set(out.keys());
}
