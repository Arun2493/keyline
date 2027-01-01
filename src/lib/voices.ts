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
 * Who reads a story, or undefined when it has no recording yet. With all four voices, every story has another reader than the one
 * before. A new story is recorded by one voice first and by the others a little later, so the first one can stand in.
 */
export function readerOf(s: Pick<Story, 'voice'>, choice: VoiceChoice, place: number): string | undefined {
  const want = choice === 'all' ? FOUR[place % FOUR.length] : choice;
  return s.voice?.by.includes(want) ? want : s.voice?.by[0];
}
/** The recording to play for a story. */
export const recordingOf = (s: Pick<Story, 'voice'>, choice: VoiceChoice, place: number): string | undefined => {
  const who = readerOf(s, choice, place);
  return who && `${s.voice!.at}-${who}.mp3`;
};
