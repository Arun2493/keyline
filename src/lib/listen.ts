import * as Speech from 'expo-speech';
import { create } from 'zustand';
import { useStore } from '../store';
import type { Story } from '../types';
import { getReady, play, silence } from './play';
import { recordingOf } from './voices';

/** Reads the deck aloud, one story after another, like a small radio programme. */
interface Player { on: boolean; at: number; title: string }
export const usePlayer = create<Player>(() => ({ on: false, at: 0, title: '' }));

/**
 * The newsroom records every story with natural voices. A story without a recording, or a phone without a connection, gets the
 * voice of the phone. Most phones have several, and the first one is rarely the best.
 */
type Voice = { identifier: string; name?: string; language?: string; quality?: string };
const GOOD: [RegExp, number][] = [[/natural|neural|premium|enhanced|siri/i, 8], [/google/i, 4], [/network|online/i, 3], [/samantha|ava|allison|zoe|daniel|serena|karen/i, 2], [/compact|espeak|eloquence|novelty/i, -8]];
export function bestVoice(list: Voice[]): string | undefined {
  const score = (v: Voice) => GOOD.reduce((n, [re, x]) => n + (re.test(`${v.name} ${v.identifier} ${v.quality}`) ? x : 0), /^en[-_](us|gb)/i.test(v.language ?? '') ? 1 : 0);
  const english = list.filter((v) => /^en\b|^en[-_]/i.test(v.language ?? '')).map((v) => ({ v, n: score(v) })).sort((a, b) => b.n - a.n);
  return english.length && english[0].n > 1 ? english[0].v.identifier : undefined;
}
let best: string | undefined;
// Asked once at the start: a browser only speaks when it is told to in the same moment as the tap.
void Promise.resolve().then(() => Speech.getAvailableVoicesAsync()).then((l) => { best = bestVoice(l); }).catch(() => {});

let turn = 0;
export function stopListening() {
  turn++;
  silence();
  void Speech.stop();
  usePlayer.setState({ on: false });
}
export function listen(list: Story[], start: number, show: (i: number) => void) {
  const mine = ++turn;
  silence();
  void Speech.stop();
  const say = (i: number) => {
    if (mine !== turn) return;
    const s = list[i];
    if (!s) return usePlayer.setState({ on: false });
    usePlayer.setState({ on: true, at: i, title: s.headline });
    show(i);
    const { speech: rate, voice } = useStore.getState().settings;
    const done = () => { if (mine === turn) { useStore.getState().markRead(s.id); setTimeout(() => say(i + 1), 500); } };
    const byPhone = () => {
      if (mine !== turn) return;
      const why = s.why || s.known?.why?.text;
      const text = [`${s.headline}.`, s.summary, why ? `Why it matters. ${why}` : '', s.next ? `What to watch. ${s.next}` : ''].join(' ');
      Speech.speak(text, { language: 'en', ...(best ? { voice: best } : {}), rate, onDone: done, onError: () => { if (mine === turn) usePlayer.setState({ on: false }); } });
    };
    const url = recordingOf(s, voice, i);
    if (!url) return byPhone();
    play({ url, rate, onDone: done, onError: byPhone });
    const next = list[i + 1] && recordingOf(list[i + 1], voice, i + 1);
    if (next) getReady(next);
  };
  say(start);
}
