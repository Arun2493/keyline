import type { Recording } from './play';

/**
 * Plays recordings in a browser. There is one player for all of them: a browser only lets sound start after a tap, and it remembers
 * the player that was started by that tap.
 */
let player: HTMLAudioElement | undefined;
let turn = 0;

export function play({ url, rate, onDone, onError }: Recording) {
  const mine = ++turn;
  // Several things can go wrong for one recording. We say so once.
  const fail = () => { if (mine === turn) { silence(); onError(); } };
  try {
    player ??= new Audio();
    player.onended = () => { if (mine === turn) onDone(); };
    player.onerror = fail;
    player.src = url;
    player.defaultPlaybackRate = rate;
    player.playbackRate = rate;
    void player.play().catch(fail);
  } catch { fail(); }
}

export function silence() {
  turn++;
  if (!player) return;
  player.onended = null;
  player.onerror = null;
  player.pause();
}

/** Fetches the next recording while this one plays, so there is no gap between two stories. */
export function getReady(url: string) {
  const next = new Audio();
  next.preload = 'auto';
  next.src = url;
}
