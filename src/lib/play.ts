import { AudioPlayer, clearPreloadedSource, createAudioPlayer, preload, setAudioModeAsync } from 'expo-audio';

export interface Recording {
  url: string;
  /** 1 is normal speed. The voice does not get higher or lower. */
  rate: number;
  onDone: () => void;
  onError: () => void;
}

/** Plays recordings on a phone. In a browser, play.web.ts does this. */
let player: AudioPlayer | undefined;
let turn = 0;
let slow: ReturnType<typeof setTimeout> | undefined;

export function play({ url, rate, onDone, onError }: Recording) {
  silence();
  const mine = ++turn;
  const fail = () => { if (mine === turn) { silence(); onError(); } };
  try {
    // Somebody who taps "Read aloud" wants to hear it, also when the phone is on silent.
    void setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
    const p = createAudioPlayer({ uri: url });
    player = p;
    p.addListener('playbackStatusUpdate', (s) => {
      if (mine !== turn) return;
      if (s.isLoaded) clearTimeout(slow);
      if (s.error) fail();
      else if (s.didJustFinish) onDone();
    });
    p.setPlaybackRate(rate, 'high');
    p.play();
    // No connection, or a very slow one: the phone reads the story itself.
    slow = setTimeout(fail, 8000);
  } catch { fail(); }
}

export function silence() {
  turn++;
  clearTimeout(slow);
  const old = player;
  player = undefined;
  try { old?.pause(); old?.remove(); } catch { /* It is gone already. */ }
}

/** Fetches the next recording while this one plays, so there is no gap between two stories. */
export function getReady(url: string) {
  if (waiting.includes(url)) return;
  waiting.push(url);
  void preload({ uri: url }).catch(() => {});
  // Only this one and the one that plays now stay in memory.
  while (waiting.length > 2) void clearPreloadedSource({ uri: waiting.shift()! }).catch(() => {});
}
const waiting: string[] = [];
