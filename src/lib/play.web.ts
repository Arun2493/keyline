import type { Hearer, Programme, Track } from './play';

/**
 * Plays many recordings in a row in a browser. There is one player for all of them: a browser only lets sound start after a tap, and
 * it remembers the player that was started by that tap.
 */
let player: HTMLAudioElement | undefined;
let turn = 0;

export function programme(tracks: Track[], from: number, rate: number, h: Hearer): Programme {
  silence();
  const mine = ++turn, p = (player ??= new Audio());
  let now = from, speed = rate;
  const fail = () => { if (mine !== turn) return; silence(); h.onFail(); };
  const play = () => void p.play().catch((e: Error) => { if (e.name !== 'AbortError') fail(); });
  const go = (i: number) => {
    if (mine !== turn) return;
    const t = tracks[i];
    if (!t) { silence(); return h.onEnd(); }
    now = i;
    h.onTrack(i);
    if (mine !== turn) return;
    p.src = t.url;
    p.defaultPlaybackRate = speed;
    p.playbackRate = speed;
    onScreen(t, { play, pause: () => p.pause(), previoustrack: () => go(Math.max(0, now - 1)), nexttrack: () => go(now + 1), stop: () => { silence(); h.onEnd(); } });
    play();
    // The next one is fetched while this one plays, so there is no gap between them.
    if (tracks[i + 1]) { const next = new Audio(); next.preload = 'auto'; next.src = tracks[i + 1].url; }
  };
  p.onended = () => go(now + 1);
  p.onerror = fail;
  p.ontimeupdate = () => { if (mine === turn) h.onTime(p.currentTime, p.duration || 0); };
  p.onplay = () => { if (mine === turn) h.onPlaying(true); };
  p.onpause = () => { if (mine === turn && !p.ended) h.onPlaying(false); };
  go(from);
  return { play, pause: () => p.pause(), go, rate: (r) => { speed = r; p.defaultPlaybackRate = r; p.playbackRate = r; } };
}

export function silence() {
  turn++;
  if (!player) return;
  player.onended = player.onerror = player.ontimeupdate = player.onplay = player.onpause = null;
  player.pause();
  onScreen();
}

/** The buttons on the lock screen, and in the bar of the browser. */
function onScreen(t?: Track, act?: Record<string, () => void>) {
  const ms = (navigator as { mediaSession?: MediaSession }).mediaSession;
  if (!ms) return;
  try {
    ms.metadata = t ? new MediaMetadata({ title: t.title, artist: t.by, album: 'Keyline', ...(t.art ? { artwork: [{ src: new URL(t.art, location.href).href }] } : {}) }) : null;
    for (const k of ['play', 'pause', 'previoustrack', 'nexttrack', 'stop'] as const) ms.setActionHandler(k, act?.[k] ?? null);
  } catch { /* An old browser knows only some of them. */ }
}
