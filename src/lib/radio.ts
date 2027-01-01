import type { Edition, Story, Topic } from '../types';
import type { Track } from './play';
import { dayMonth, weekday } from './time';
import { readerOf, recordingOf, VoiceChoice } from './voices';

/**
 * The radio reads the stories one after another, and a few words stand between them: a greeting, "In science." and an end. The
 * newsroom records these words under the same names (newsroom/voice/record.py). Where there is no recording, the phone says them.
 */
export interface Part { kind: 'hello' | 'gap' | 'turn' | 'story' | 'end'; /** The story it belongs to. */ i: number; /** The name of its recording. */ clip?: string; /** Its words. */ text?: string }

const HELLO: [number, string, string][] = [[4, 'morning', 'Good morning. This is Keyline.'], [12, 'afternoon', 'Good afternoon. This is Keyline.'], [18, 'evening', 'Good evening. This is Keyline.']];
const TURNS: Record<Topic, string> = {
  world: 'Around the world.', politics: 'In politics.', business: 'In business.', tech: 'In technology.', science: 'In science.', health: 'In health.', climate: 'On the climate.',
  sport: 'In sport.', entertainment: 'In entertainment.', lifestyle: 'Now to life and style.', culture: 'In culture.',
};
export const END = 'That is the news for now. Thank you for listening.', GLAD = 'And finally, some good news.';

/** "Good morning. This is Keyline." and the day, by the clock of the reader. */
function hello(at: number): Part[] {
  const d = new Date(at), h = d.getHours(), [, clip, text] = [...HELLO].reverse().find(([from]) => h >= from) ?? HELLO[2], two = (n: number) => String(n).padStart(2, '0');
  return [{ kind: 'hello', i: 0, clip, text }, { kind: 'hello', i: 0, clip: `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`, text: `Here is the news for ${weekday(at)}, ${dayMonth(at)}.` }];
}
/**
 * "In sport." comes when the subject changes. Most of the news is about the world, so that line only comes after more than one story
 * about something else. A page that has one subject says it once, at the start.
 */
function turnOf(list: Story[], i: number): Topic | undefined {
  const t = list[i].topic, before = list[i - 1]?.topic;
  if (!i) return t !== 'world' && list.every((x) => x.topic === t) ? t : undefined;
  return t === before || (t === 'world' && list[i - 2]?.topic !== before) ? undefined : t;
}

/** The whole show, from the greeting to the end. `glad` is the place of the good news that it ends with. */
export function partsOf(list: Story[], at: number, glad = -1): Part[] {
  return [...hello(at), ...list.flatMap((_, i): Part[] => {
    const t = i === glad ? 'good' : turnOf(glad < 0 ? list : list.slice(0, glad), i);
    return [...(i ? [{ kind: 'gap' as const, i, clip: 'gap' }] : []), ...(t ? [{ kind: 'turn' as const, i, clip: t, text: t === 'good' ? GLAD : TURNS[t] }] : []), { kind: 'story', i }];
  }), { kind: 'end', i: list.length - 1, clip: 'end', text: END }];
}

/** The same show as recordings. A word or a story without one is left out. Every line has the voice of the story that follows it. */
export function tracksOf(parts: Part[], list: Story[], radio: Edition['radio'], voice: VoiceChoice): (Track & { part: Part })[] {
  return parts.flatMap((part) => {
    const s = list[part.i], who = readerOf(s, voice, part.i), day = part.clip && /^\d/.test(part.clip), clip = day && !radio?.has.includes(part.clip!) ? 'news' : part.clip;
    const url = part.kind === 'story' ? recordingOf(s, voice, part.i) : who && clip && radio?.has.includes(clip) ? `${radio.at}-${clip}${clip === 'gap' ? '' : `-${radio.by.includes(who) ? who : radio.by[0]}`}.mp3` : undefined;
    return url ? [{ url, title: s.headline, by: 'Keyline', art: s.picture?.small ?? s.picture?.url, part }] : [];
  });
}
