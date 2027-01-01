import * as Speech from 'expo-speech';
import { create } from 'zustand';
import { useStore } from '../store';
import { tongue, tongueOf, tr } from './lang';
import { pureStory } from './pure';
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
const speaks = (v: Voice, code: string) => (v.language ?? '').toLowerCase().split(/[-_]/)[0] === code;
export function bestVoice(list: Voice[], code = 'en'): string | undefined {
  const score = (v: Voice) => GOOD.reduce((n, [re, x]) => n + (re.test(`${v.name} ${v.identifier} ${v.quality}`) ? x : 0), /^en[-_](us|gb)|^pt[-_]br|^es[-_](es|mx|us)|^zh[-_]cn/i.test(v.language ?? '') ? 1 : 0);
  const fit = list.filter((v) => speaks(v, code)).map((v) => ({ v, n: score(v) })).sort((a, b) => b.n - a.n);
  return fit.length && fit[0].n > 1 ? fit[0].v.identifier : undefined;
}
/** Where a language is spoken most, because phones name their voices by country. */
const LAND: Record<string, string> = { en: 'en', zh: 'zh-CN', hi: 'hi-IN', es: 'es-ES', ar: 'ar-SA', fr: 'fr-FR', bn: 'bn-IN', pt: 'pt-BR', ru: 'ru-RU', id: 'id-ID', de: 'de-DE', ja: 'ja-JP', te: 'te-IN', ta: 'ta-IN', ml: 'ml-IN' };
let voices: Voice[] = [];
// Asked once at the start: a browser only speaks when it is told to in the same moment as the tap.
void Promise.resolve().then(() => Speech.getAvailableVoicesAsync()).then((l) => { voices = l; }).catch(() => {});

let turn = 0;
export function stopListening() {
  turn++;
  silence();
  void Speech.stop();
  usePlayer.setState({ on: false });
}
export function listen(list: Story[], start: number, show: (i: number) => void) {
  const mine = ++turn, code = tongue();
  silence();
  void Speech.stop();
  // The newsroom records in English. Other languages have the voice of the phone, when it has one.
  if (code !== 'en' && voices.length && !voices.some((v) => speaks(v, code))) return useStore.getState().say(`This phone has no voice for ${tongueOf(code)?.own} yet. You can add one in its settings.`);
  // A voice reads one language only. Stories that papers wrote in it are fine as they are. Every other one is left out when it has no translation.
  const own = new Set(code === 'en' ? [] : (useStore.getState().more[`~${code}`]?.stories ?? []).map((x) => x.id)), there = (x: Story) => (code === 'en' || own.has(x.id) ? x : pureStory(x));
  const say = (from: number) => {
    if (mine !== turn) return;
    let i = from;
    while (list[i] && !there(list[i])) i++;
    const s = list[i] && there(list[i]);
    if (!s) return usePlayer.setState({ on: false });
    usePlayer.setState({ on: true, at: i, title: s.headline });
    show(i);
    const { speech: rate, voice } = useStore.getState().settings;
    const done = () => { if (mine === turn) { useStore.getState().markRead(s.id); setTimeout(() => say(i + 1), 500); } };
    const byPhone = () => {
      if (mine !== turn) return;
      const why = s.why || s.known?.why?.text;
      const text = [`${s.headline}.`, s.summary, ...(why ? ['Why it matters.', why] : []), ...(s.next ? ['What to watch.', s.next] : [])].map(tr).join(' '), best = bestVoice(voices, code);
      Speech.speak(text, { language: LAND[code] ?? code, ...(best ? { voice: best } : {}), rate, onDone: done, onError: () => { if (mine === turn) usePlayer.setState({ on: false }); } });
    };
    const url = code === 'en' ? recordingOf(s, voice, i) : undefined;
    if (!url) return byPhone();
    play({ url, rate, onDone: done, onError: byPhone });
    const next = list[i + 1] && recordingOf(list[i + 1], voice, i + 1);
    if (next) getReady(next);
  };
  say(start);
}
