import { type Track, useStore } from '../store';
import type { Edition, Story } from '../types';
import { allOf } from './all';
import { tokens } from './cluster';
import { newIn } from './grown';
import { speaks, tongue, tr } from './lang';
import { relatedTo } from './related';
import { now } from './time';

const words = (s: Pick<Story, 'headline' | 'summary'>) => `${tr(s.headline)}\n${tr(s.summary)}`;
export const trackOf = (s: Story): Track => ({ id: s.id, headline: s.headline, summary: s.summary, countries: s.countries, topic: s.topic, at: now(), seen: Date.parse(s.updatedAt ?? s.publishedAt), text: words(s), lang: tongue() });

/** The story in this edition: itself, or the one that carries it on when the papers tell it under another headline. */
export function storyNow(t: Track, e: Edition | undefined): Story | undefined {
  const same = allOf(e).find((s) => s.id === t.id);
  if (same || !e) return same;
  const head = new Set(tokens(t.headline));
  return relatedTo({ ...t, points: [], sources: [] } as unknown as Story, e, 5).find((s) => s.countries[0] === t.countries[0] && Date.parse(s.publishedAt) > t.seen && tokens(`${s.headline} ${s.summary}`).filter((w) => head.has(w)).length >= 3);
}

/** Looks what is new in the stories the reader follows. Gives back what the phone can tell, the newest first. */
export function moveOn(e: Edition | undefined): { title: string; body: string; id: string }[] {
  const { tracks, set } = useStore.getState(), out: { title: string; body: string; id: string }[] = [];
  if (!e || !tracks.length) return out;
  let changed = false;
  const next = tracks.filter((t) => now() - (t.newsAt ?? t.at) < 30 * 864e5).map((t): Track => {
    const s = storyNow(t, e);
    // In another language the words can come a moment after the news.
    if (!s || !speaks(s.headline) || !speaks(s.summary)) return t;
    const at = Date.parse(s.updatedAt ?? s.publishedAt), text = words(s);
    if (t.lang !== tongue()) { changed = true; return { ...t, text, lang: tongue(), ...(s.id === t.id ? {} : { id: s.id, headline: s.headline, summary: s.summary }) }; }
    const fresh = s.id !== t.id ? tr(s.headline) : at > t.seen ? newIn(text.slice(text.indexOf('\n') + 1), t.text) : undefined;
    if (!fresh) return t;
    changed = true;
    out.push({ title: tr(s.headline), body: s.id !== t.id ? tr(s.summary) : fresh, id: s.id });
    return { ...t, id: s.id, headline: s.headline, summary: s.summary, countries: s.countries, topic: s.topic, seen: at, text, lang: tongue(), news: s.id !== t.id ? tr(s.summary) : fresh, newsAt: now() };
  });
  if (changed || next.length < tracks.length) set({ tracks: next });
  return out;
}
