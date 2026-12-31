import type { DayRecap, Region, Story, Topic, WeekRecap } from '../types';
import { group } from './cluster';
import { REGIONS, regionsOf } from './geo';
import { sentences } from './text';

const DAY = 864e5;
const when = (s: Story) => Date.parse(s.updatedAt ?? s.publishedAt);
const weight = (s: Story) => Math.log2(1 + s.outlets) + 1.3 * Math.log2(1 + s.nations);
const lineOf = (s: Story) => sentences(s.summary)[0] ?? s.headline;
export const dayKey = (t: number) => {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** The day in one line per region, made on the phone from the stories it already has. */
export function dayRecap(stories: Story[], now: number): DayRecap | undefined {
  const pool = stories.filter((s) => now - when(s) < DAY).sort((a, b) => weight(b) - weight(a));
  if (!pool.length) return undefined;
  const taken = new Set<string>();
  const lines: DayRecap['lines'] = [];
  for (const { key } of REGIONS) {
    const s = pool.find((x) => !taken.has(x.id) && regionsOf(x.countries).includes(key));
    if (s) { taken.add(s.id); lines.push({ region: key, text: lineOf(s), storyId: s.id }); }
  }
  lines.sort((a, b) => weight(pool.find((s) => s.id === b.storyId)!) - weight(pool.find((s) => s.id === a.storyId)!));
  const top = pool[0];
  return { date: new Date(now).toISOString(), lead: lineOf(top), keyline: top.keyline && lineOf(top).includes(top.keyline) ? top.keyline : '', lines, numbers: numbersIn(pool) };
}

/** Follows each big story through the week, day by day. */
export function weekRecap(stories: Story[], now: number): WeekRecap | undefined {
  const pool = stories.filter((s) => now - when(s) < 7 * DAY);
  if (pool.length < 3) return undefined;
  const byId = new Map(pool.map((s) => [s.id, s]));
  const groups = group(
    pool.map((s) => ({ id: s.id, title: s.headline, summary: s.summary, outlet: s.id, country: s.countries[0] ?? '', url: s.id, published: Date.parse(s.publishedAt), depth: 0 })),
    { join: 0.24, merge: 0.3, hours: 200 },
  ).map((g) => g.docs.map((d) => byId.get(d.id)!).sort((a, b) => Date.parse(a.publishedAt) - Date.parse(b.publishedAt)));
  groups.sort((a, b) => b.reduce((n, s) => n + weight(s), 0) - a.reduce((n, s) => n + weight(s), 0));
  const threads = groups.slice(0, 5).map((g) => {
    const days = new Map<string, Story>();
    for (const s of g) {
      const k = dayKey(Date.parse(s.publishedAt));
      const old = days.get(k);
      if (!old || weight(s) > weight(old)) days.set(k, s);
    }
    const lead = [...g].sort((a, b) => weight(b) - weight(a))[0];
    return {
      title: lead.headline,
      topic: lead.topic,
      countries: [...new Set(g.flatMap((s) => s.countries))].slice(0, 6),
      steps: [...days.values()].map((s) => ({ date: s.publishedAt, text: g.length === 1 ? lineOf(s) : s.headline })),
      storyIds: g.map((s) => s.id),
    };
  });
  const inThreads = new Set(threads.flatMap((t) => t.storyIds));
  const more: WeekRecap['more'] = [];
  for (const topic of ['business', 'tech', 'science', 'health', 'climate', 'entertainment', 'sport', 'culture', 'world'] as Topic[]) {
    const s = pool.filter((x) => x.topic === topic && !inThreads.has(x.id)).sort((a, b) => weight(b) - weight(a))[0];
    if (s) more.push({ topic, text: lineOf(s), storyId: s.id });
  }
  const lead = groups[0][groups[0].length - 1];
  return {
    from: new Date(now - 6 * DAY).toISOString(),
    to: new Date(now).toISOString(),
    lead: lineOf(lead),
    keyline: '',
    threads,
    more,
    numbers: numbersIn([...pool].sort((a, b) => weight(b) - weight(a))),
  };
}

/** Pulls a few strong figures out of the summaries. */
function numbersIn(stories: Story[]) {
  const out: { value: string; label: string; storyId: string }[] = [];
  for (const s of stories) {
    if (out.length === 3) break;
    const m = /((?:[$€£¥₹]\s?)?\d[\d,.]*\d|\d)(\s?(?:million|billion|trillion|crore|lakh|percent|per cent|%))?/i.exec(s.summary.replace(/\b(19|20)\d\d\b/g, ''));
    if (!m || (!m[2] && +m[1].replace(/\D/g, '') < 10)) continue;
    out.push({ value: (m[1] + (m[2] ?? '')).replace(/ ?per ?cent/i, '%'), label: s.headline, storyId: s.id });
  }
  return out;
}

export const regionOrder = (lines: { region: Region }[]) => lines.map((l) => l.region);
