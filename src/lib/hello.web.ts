/** A browser may refuse sound until somebody touches the page. Then the sound comes with the first touch, when that is soon. */
export function hello(spoken: boolean): void {
  try {
    const a = new Audio(spoken ? 'welcome.mp3' : 'chime.mp3');
    a.volume = 0.7;
    a.play().catch(() => {
      const on = () => { off(); a.currentTime = 0; a.play().catch(() => {}); }, off = () => { removeEventListener('pointerup', on, true); clearTimeout(t); }, t = setTimeout(off, 6000);
      addEventListener('pointerup', on, true);
    });
  } catch { /* No sound in this browser. */ }
}
