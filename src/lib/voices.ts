import type { Story } from '../types';

/** The voices that record the stories. newsroom/voice/record.py has the same names in the same order. */
const FOUR = ['heart', 'michael', 'emma', 'george'] as const;
export type VoiceChoice = 'all' | (typeof FOUR)[number];
export const VOICES: { key: VoiceChoice; name: string }[] = [
  { key: 'all', name: 'All four, in turns' },
  { key: 'heart', name: 'American woman' },
  { key: 'michael', name: 'American man' },
  { key: 'emma', name: 'British woman' },
  { key: 'george', name: 'British man' },
];

/**
 * The recording to play for a story, or undefined when there is none yet. With all four voices, every story has another reader than
 * the one before. A new story is recorded by one voice first and by the others a little later, so the first one can stand in.
 */
export function recordingOf(s: Pick<Story, 'voice'>, choice: VoiceChoice, place: number): string | undefined {
  if (!s.voice?.by.length) return undefined;
  const want = choice === 'all' ? FOUR[place % FOUR.length] : choice;
  return `${s.voice.at}-${s.voice.by.includes(want) ? want : s.voice.by[0]}.mp3`;
}
