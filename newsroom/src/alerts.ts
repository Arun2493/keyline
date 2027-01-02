import { teller } from '../../src/lib/cluster';
import { sentences } from '../../src/lib/text';
import { isSoft } from '../../src/lib/topics';
import type { BigNews, Story } from '../../src/types';
import type { State } from './state';

const HOUR = 3.6e6;
/**
 * The few stories that most of the world covers. Phones tell their readers about them, and the bell shows those of the last week.
 * Three a day at most, and an event only once, also when it stays in the news for days. The third place is kept for something huge, so that
 * two middling stories of the morning never silence the start of a war at night. `fresh` is for what happened between two editions: it was
 * looked at already, and shares papers with the story it goes on from.
 */
export function addBigNews(stories: Story[], state: State, at: number, huge = 40, fresh = false): BigNews[] {
  const kept = (state.big ??= []).filter((b) => at - Date.parse(b.at) < 7 * 24 * HOUR), isNew = teller();
  for (const b of kept) if (at - Date.parse(b.at) < 72 * HOUR) isNew({ id: b.id, headline: b.headline, sources: fresh ? [] : b.urls.map((url) => ({ url })) });
  let room = 3 - kept.filter((b) => at - Date.parse(b.at) < 24 * HOUR).length;
  for (const s of stories.slice(0, 8)) {
    if (room <= 0) break;
    if (room === 1 && s.outlets < huge) continue;
    if (isSoft(s.topic) || s.topic === 'sport' || s.outlets < 14 || s.nations < 9 || at - Date.parse(s.updatedAt ?? s.publishedAt) > 10 * HOUR || !isNew(s)) continue;
    kept.push({ id: s.id, at: new Date(at).toISOString(), topic: s.topic, headline: s.headline, text: sentences(s.summary).find((x) => s.keyline && x.includes(s.keyline)) ?? sentences(s.summary)[0] ?? s.summary, place: s.place, outlets: s.outlets, nations: s.nations, urls: s.sources.map((r) => r.url).slice(0, 6) });
    room--;
  }
  state.big = kept;
  return [...kept].reverse();
}
