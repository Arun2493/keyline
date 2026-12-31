import * as Speech from 'expo-speech';
import { create } from 'zustand';
import { useStore } from '../store';
import type { Story } from '../types';

/** Reads the deck aloud, one story after another, like a small radio programme. */
interface Player { on: boolean; at: number; title: string }
export const usePlayer = create<Player>(() => ({ on: false, at: 0, title: '' }));

let turn = 0;
export function stopListening() {
  turn++;
  void Speech.stop();
  usePlayer.setState({ on: false });
}
export function listen(list: Story[], start: number, show: (i: number) => void) {
  const mine = ++turn;
  void Speech.stop();
  const say = (i: number) => {
    if (mine !== turn) return;
    const s = list[i];
    if (!s) return usePlayer.setState({ on: false });
    usePlayer.setState({ on: true, at: i, title: s.headline });
    show(i);
    const text = [`${s.headline}.`, s.summary, s.why ? `Why it matters. ${s.why}` : '', s.next ? `What to watch. ${s.next}` : ''].join(' ');
    Speech.speak(text, {
      language: 'en',
      rate: useStore.getState().settings.speech,
      onDone: () => { if (mine === turn) { useStore.getState().markRead(s.id); setTimeout(() => say(i + 1), 500); } },
      onError: () => { if (mine === turn) usePlayer.setState({ on: false }); },
    });
  };
  say(start);
}
