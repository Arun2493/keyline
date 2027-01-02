import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';

/** The sound of the welcome page: three notes, and in English a voice as well. It stays quiet when the phone is on silent, and music goes on. */
export function hello(spoken: boolean): void {
  void (async () => {
    await setAudioModeAsync({ playsInSilentMode: false, shouldPlayInBackground: false, interruptionMode: 'mixWithOthers' });
    const p = createAudioPlayer(spoken ? require('../../assets/welcome.mp3') : require('../../assets/chime.mp3'));
    p.volume = 0.7;
    p.play();
    setTimeout(() => p.remove(), 6000);
  })().catch(() => {});
}
