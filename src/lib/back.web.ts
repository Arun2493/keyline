import { useEffect, useRef } from 'react';
import type { Step } from './back';

/**
 * In a browser the back button closes what lies on top, as in an app, and leaves Keyline only from the first page.
 * For that the browser keeps one extra step in its history for as long as something is open.
 */
export type { Step };
const layers: { close: () => void }[] = [];
let first: Step | undefined, quiet = 0;
const ours = () => (window.history.state as { keyline?: number } | null)?.keyline === 1;
const count = () => layers.length + (first?.open() ? 1 : 0);
function settle() {
  if (quiet) return;
  if (count() && !ours()) window.history.pushState({ keyline: 1 }, '');
  // Nothing is open any more, so the extra step goes away without anybody noticing.
  else if (!count() && ours()) { quiet = 1; window.history.back(); window.setTimeout(() => { if (quiet) { quiet = 0; settle(); } }, 1500); }
}
if (typeof window !== 'undefined') window.addEventListener('popstate', () => {
  if (quiet) { quiet = 0; settle(); return; }
  if (ours()) { settle(); return; }
  const open = count(), top = layers[layers.length - 1];
  // Something else is still open below it, so the next press of the button must find a step too.
  if (open > 1) window.history.pushState({ keyline: 1 }, '');
  if (top) top.close(); else first?.back();
  window.setTimeout(settle, 700);
});

/** A panel closes with the back button. */
export function useBack(open: boolean, close: () => void) {
  const now = useRef(close);
  now.current = close;
  useEffect(() => {
    if (!open) return;
    const me = { close: () => now.current() };
    layers.push(me);
    settle();
    return () => { const at = layers.indexOf(me); if (at >= 0) layers.splice(at, 1); settle(); };
  }, [open]);
}
/** On a computer the Escape key does the same. Panels listen to it by themselves. */
if (typeof window !== 'undefined') window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !e.defaultPrevented && !layers.length && document.querySelector('[role="dialog"]')) first?.back(); });
/** The pages below the panels. */
export function onBack(step: Step, watch: (tell: () => void) => () => void): () => void {
  first = step;
  const stop = watch(settle);
  settle();
  return () => { first = undefined; stop(); };
}
/** What lies below a film or a game can neither be reached with the keyboard nor be read aloud. */
export function useQuiet(covered: boolean) {
  const box = useRef<HTMLElement | null>(null);
  useEffect(() => { const el = box.current; if (el) el.inert = covered; }, [covered]);
  return box as never;
}
/** The browser says that the internet is back. */
export function onceOnline(tell: () => void): () => void {
  window.addEventListener('online', tell);
  return () => window.removeEventListener('online', tell);
}
