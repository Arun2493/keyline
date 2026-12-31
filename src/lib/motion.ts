/** How the deck of stories moves. Shared by the phone apps and the web version, so both feel the same. */

/** Space between two stories while they move, in points. */
export const GAP = 14;
/** Pull this far past the first story, then let go, to look for new stories. */
export const PULL = 64;
/** How quickly a story settles. Higher is snappier. */
export const PACE = 15;

/**
 * Where a swipe lands. A flick goes one story on from `at`, also when the last glide is still under way.
 * A slow drag goes on after a fifth of the screen. `grabbed` is where the deck was when the finger came down.
 */
export function landing(pos: number, grabbed: number, at: number, speed: number, last: number): number {
  'worklet';
  const dragged = pos - grabbed, moved = pos - at;
  let to = at;
  if (dragged > 0.008 && speed > 0.45) to = at + 1;
  else if (dragged < -0.008 && speed < -0.45) to = at - 1;
  // Flicking back before letting go means "stay here".
  else if (Math.abs(speed) <= 0.45 && moved > 0.2) to = at + 1;
  else if (Math.abs(speed) <= 0.45 && moved < -0.2) to = at - 1;
  return Math.max(0, Math.min(last, to));
}

/** Past the first and the last story the deck gives way less and less. */
export function stretch(pos: number, last: number): number {
  'worklet';
  const soft = (x: number) => (1 - 1 / (x * 0.55 + 1)) * 1;
  if (pos < 0) return -soft(-pos);
  if (pos > last) return last + soft(pos - last);
  return pos;
}

/** Distance left after `t` seconds, for a move that starts `left` away at `speed` and comes to rest without a bounce. */
export function settling(left: number, speed: number, t: number): number {
  const a = Math.abs(left), v = Math.max(0, Math.min(PACE * a, left < 0 ? -speed : speed));
  return Math.sign(left) * (a + (PACE * a - v) * t) * Math.exp(-PACE * t);
}
