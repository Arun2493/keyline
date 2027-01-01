import { AppState } from 'react-native';
import * as Speech from 'expo-speech';
import { create } from 'zustand';
import { useStore } from '../store';
import type { Story } from '../types';
import { said, tongue, tongueOf } from './lang';
import { programme, Programme, silence } from './play';
import { pureStory } from './pure';
import { Part, partsOf, tracksOf } from './radio';
import { now } from './time';
import { recordingOf } from './voices';

/** When the radio stops by itself: after this story, or after so many minutes. */
export type Sleep = 'story' | 15 | 30 | 60;
/** The radio reads the stories aloud, one after another. It plays on while the reader looks at other pages. */
export interface Player {
  on: boolean; playing: boolean;
  list: Story[];
  /** The story it reads now. */
  at: number;
  /** How many seconds of it are over, and how many there are. The voice of the phone does not say. */
  sec: number; of: number;
  /** The phone reads with its own voice. */
  phone: boolean;
  sleep?: Sleep; until?: number;
}
const OFF: Player = { on: false, playing: false, list: [], at: 0, sec: 0, of: 0, phone: false, sleep: undefined, until: undefined };
export const usePlayer = create<Player>(() => OFF);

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

const put = usePlayer.setState, me = usePlayer.getState;
let turn = 0;
let radio: Programme | undefined, tracks: ReturnType<typeof tracksOf> = [], parts: Part[] = [];
/** Stories whose recording does not come. The phone reads them, and after three of them it reads the whole show. */
let lost = new Set<string>();
/** Stories that papers wrote in the language of the reader. They are fine as they are. */
let own = new Set<string>();
const inMine = (s: Story) => (tongue() === 'en' || own.has(s.id) ? s : pureStory(s));

/** Starts the radio with a story of this list. From the first one it is a whole show, with a greeting. `glad` is good news for the end. */
export function listen(all: Story[], start: number, glad?: Story) {
  const code = tongue();
  // The newsroom records in English. Other languages have the voice of the phone, when it has one.
  if (code !== 'en' && voices.length && !voices.some((v) => speaks(v, code))) return useStore.getState().say(`This phone has no voice for ${tongueOf(code)?.own} yet. You can add one in its settings.`);
  own = new Set(code === 'en' ? [] : (useStore.getState().more[`~${code}`]?.stories ?? []).map((x) => x.id));
  // A voice reads one language only. Every story without a translation is left out, and so are the few that are too new for a recording.
  const sound = (s: Story) => !!s.voice?.by.length, most = code === 'en' && all.filter(sound).length > all.length / 2;
  const can = (s: Story) => (!most || sound(s)) && !!inMine(s), from = all.findIndex((s, i) => i >= start && (i === start ? inMine(s) : can(s)));
  if (from < 0) return;
  const list = all.filter((s, i) => i === from || can(s)), last = glad && can(glad) && !list.some((s) => s.id === glad.id) ? list.push(glad) - 1 : -1, { sleep, until } = me();
  lost = new Set();
  parts = partsOf(list, now(), last);
  put({ ...OFF, list, sleep, until });
  begin(list.indexOf(all[from]), !from);
}
export function stopListening() {
  turn++;
  radio = undefined;
  silence();
  void Speech.stop();
  put(OFF);
}

function begin(at: number, greet = false) {
  const mine = ++turn, { list } = me(), { voice } = useStore.getState().settings, s = list[at];
  radio = undefined;
  silence();
  void Speech.stop();
  if (!s) return stopListening();
  put({ on: true, playing: true, at, sec: 0, of: 0 });
  if (tongue() === 'en' && lost.size < 3 && !lost.has(s.id) && recordingOf(s, voice, at)) byRecording(mine, at, greet);
  else byPhone(mine, at, greet);
}
/** What happens after a story: it is read, and the radio stops when it was told to. */
function finished(at: number): boolean {
  const { list, sleep, until } = me();
  useStore.getState().markRead(list[at].id);
  const over = sleep === 'story' || (!!until && Date.now() >= until);
  if (over) stopListening();
  return !over;
}

function byRecording(mine: number, at: number, greet: boolean) {
  const { settings: { voice, speech }, edition } = useStore.getState(), { list } = me();
  tracks = tracksOf(parts, list, edition?.radio, voice);
  const from = greet ? 0 : storyTrack(at);
  let now = from;
  put({ phone: false });
  radio = programme(tracks, from, speech, {
    onTrack: (k) => {
      now = k;
      const to = tracks[k].part.i, { at: was, sec, of } = me();
      if (to === was) return;
      // Somebody who goes on in the middle has not heard it.
      if (of && sec > of * 0.8 && !finished(was)) return;
      put({ at: to, sec: 0, of: 0 });
    },
    onTime: (sec, of) => {
      if (tracks[now]?.part.kind !== 'story') return;
      const a = Math.floor(sec), b = Math.round(of || 0), p = me();
      if (p.sec !== a || p.of !== b) put({ sec: a, of: b });
    },
    onPlaying: (on) => { if (mine === turn && me().playing !== on) put({ playing: on }); },
    onEnd: () => { if (finished(me().at)) stopListening(); },
    onFail: () => { const p = me(); lost.add(p.list[p.at].id); begin(p.at, greet && now === from); },
  });
}
const storyTrack = (i: number) => tracks.findIndex((t) => t.part.i === i && t.part.kind === 'story');

function byPhone(mine: number, at: number, greet: boolean) {
  const code = tongue(), { list } = me(), s = inMine(list[at])!, { speech: rate } = useStore.getState().settings, best = bestVoice(voices, code);
  const words = (kinds: Part['kind'][]) => parts.filter((p) => p.i === at && p.text && kinds.includes(p.kind)).map((p) => p.text);
  const why = s.why || s.known?.why?.text;
  const text = said(...words(greet ? ['hello', 'turn'] : ['turn']), s.headline, s.summary, why && 'Why it matters', why, s.next && 'What to watch', s.next, ...words(['end']));
  const next = () => { if (mine === turn) begin(at + 1); };
  const done = () => {
    if (mine !== turn || !finished(at)) return;
    // A short silence between two stories. With the screen off there are no clocks, so it goes on at once.
    if (AppState.currentState === 'active') setTimeout(next, 500); else next();
  };
  put({ phone: true });
  Speech.speak(text, { language: LAND[code] ?? code, ...(best ? { voice: best } : {}), rate, onDone: done, onError: () => { if (mine === turn) stopListening(); } });
}

export function pause() {
  const { on, playing } = me();
  if (!on || !playing) return;
  put({ playing: false });
  // Not every phone can hold its own voice, so it starts this story again later.
  if (radio) radio.pause(); else { turn++; void Speech.stop(); }
}
export function resume() {
  const { on, playing, at } = me();
  if (!on || playing) return;
  if (!radio) return begin(at);
  put({ playing: true });
  radio.play();
}
/** To another story of the show. */
export function hear(i: number) {
  const k = radio ? storyTrack(i) : -1;
  if (k < 0) return begin(i);
  put({ at: i, sec: 0, of: 0, playing: true });
  radio!.go(k);
}
export const next = () => hear(me().at + 1);
/** Back to the start of this story, and from there to the one before. */
export const back = () => { const { at, sec } = me(); hear(sec > 4 ? at : Math.max(0, at - 1)); };
/** After a change of the speed or the voice. */
export function tune() {
  const { on, playing, at } = me();
  if (!on) return;
  if (radio) radio.rate(useStore.getState().settings.speech);
  else if (playing) begin(at);
}
export const voiceChanged = () => { const { on, playing, at } = me(); if (on && playing) begin(at); else if (on) { turn++; radio = undefined; silence(); } };
export const setSleep = (sleep?: Sleep) => put({ sleep, until: typeof sleep === 'number' ? Date.now() + sleep * 60000 : undefined });
