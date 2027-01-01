import { BackHandler, Platform } from 'react-native';

/** One step back in the app, such as from the film to the page. It says whether there was something to go back from. */
export type Step = { open: () => boolean; back: () => void };

/** A panel closes with the back button. Phones do that by themselves. */
export function useBack(_open: boolean, _close: () => void) { /* Only browsers need this. */ }

/** The back button of an Android phone. */
export function onBack(step: Step, _watch: (tell: () => void) => () => void): () => void {
  if (Platform.OS !== 'android') return () => {};
  const sub = BackHandler.addEventListener('hardwareBackPress', () => { if (!step.open()) return false; step.back(); return true; });
  return () => sub.remove();
}
/** Only browsers need this: phones leave out what "aria-hidden" says. */
export const useQuiet = (_covered: boolean) => undefined;
/** A browser tells when the internet is back. A phone is asked every few seconds instead. */
export const onceOnline = (_tell: () => void) => () => {};
