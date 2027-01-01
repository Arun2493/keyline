import { AudioPlaylist, createAudioPlaylist, setAudioModeAsync } from 'expo-audio';
import { SCREEN_OFF } from '../config';

/** One recording of the radio. Most are a story, and some are what is said between two stories. */
export interface Track { url: string; title: string; by: string; art?: string }
export interface Hearer { onTrack: (i: number) => void; onPlaying: (on: boolean) => void; onTime: (sec: number, of: number) => void; onEnd: () => void; /** This recording does not come: no connection, or a broken file. */ onFail: () => void }
export interface Programme { play: () => void; pause: () => void; go: (i: number) => void; rate: (r: number) => void }

let list: AudioPlaylist | undefined;
let turn = 0;
let slow: ReturnType<typeof setTimeout> | undefined;

/**
 * Plays many recordings in a row on a phone. In a browser, play.web.ts does this. The phone itself goes from one to the next, so the
 * radio also plays on with the screen off, when the app sleeps. Where the app may do that, it stands on the lock screen with its buttons.
 */
export function programme(tracks: Track[], from: number, rate: number, h: Hearer): Programme {
  silence();
  const mine = ++turn;
  const sign = (i: number) => { const t = tracks[i]; return t && { title: t.title, artist: t.by, albumTitle: 'Keyline', ...(t.art ? { artworkUrl: t.art } : {}) }; };
  let now = from;
  const fail = () => { if (mine !== turn) return; silence(); h.onFail(); };
  /** No connection, or a very slow one: the phone reads the story itself. */
  const hurry = () => { clearTimeout(slow); slow = setTimeout(fail, 9000); };
  try {
    // Somebody who starts the radio wants to hear it, also when the phone is on silent.
    void setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: SCREEN_OFF, interruptionMode: 'doNotMix' }).catch(() => {});
    const p = createAudioPlaylist({ sources: tracks.map((t) => ({ uri: t.url })), updateInterval: 1000 });
    list = p;
    p.addListener('trackChanged', ({ currentIndex }) => {
      if (mine !== turn || currentIndex === now) return;
      now = currentIndex;
      h.onTrack(now);
      const m = mine === turn && SCREEN_OFF && sign(now);
      if (m) p.updateLockScreenMetadata(m);
    });
    p.addListener('playlistStatusUpdate', (s) => {
      if (mine !== turn) return;
      if ((s as { error?: unknown }).error) return fail();
      if (s.currentTime > 0.05) clearTimeout(slow);
      if (s.didJustFinish && now >= tracks.length - 1) { silence(); return h.onEnd(); }
      h.onTime(s.currentTime, s.duration);
      if (mine === turn) h.onPlaying(s.playing);
    });
    if (from) p.skipTo(from);
    p.playbackRate = rate;
    p.play();
    if (SCREEN_OFF) p.setActiveForLockScreen(true, sign(from), { showNextTrack: true, showPreviousTrack: true });
    hurry();
    return { play: () => p.play(), pause: () => { clearTimeout(slow); p.pause(); }, go: (i) => { p.skipTo(i); p.play(); hurry(); }, rate: (r) => { p.playbackRate = r; } };
  } catch { setTimeout(fail, 0); return { play: () => {}, pause: () => {}, go: () => {}, rate: () => {} }; }
}

export function silence() {
  turn++;
  clearTimeout(slow);
  const old = list;
  list = undefined;
  try { old?.pause(); if (SCREEN_OFF) old?.clearLockScreenControls(); old?.destroy(); } catch { /* It is gone already. */ }
}
