import React, { useContext, useLayoutEffect, useRef, useState } from 'react';
import { StyleProp, StyleSheet, View, ViewProps, ViewStyle } from 'react-native';
import { Calm } from './calm';

/** The few parts of Reanimated that this app needs, in a size that loads quickly in a browser. */
interface Run { run: (from: number, set: (v: number) => void) => () => void }
type Curve = (t: number) => number;

/** Calls `step` with the time since the start, in ms, on every frame until it returns false. */
function frames(step: (ms: number) => boolean): () => void {
  let id = 0, start = 0;
  const tick = (now: number) => { start ||= now; if (step(now - start)) id = requestAnimationFrame(tick); };
  id = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(id);
}
export const Easing = { linear: (t: number) => t, cubic: (t: number) => t ** 3, quad: (t: number) => t ** 2, in: (f: Curve): Curve => f, out: (f: Curve): Curve => (t) => 1 - f(1 - t), inOut: (f: Curve): Curve => (t) => (t < 0.5 ? f(t * 2) / 2 : 1 - f((1 - t) * 2) / 2) };
const make = (x: Run) => x as unknown as number;
export const withTiming = (to: number, { duration = 300, easing = Easing.inOut(Easing.quad) }: { duration?: number; easing?: Curve } = {}) => make({
  run: (from, set) => frames((ms) => { const t = Math.min(1, ms / duration); set(from + (to - from) * easing(t)); return t < 1; }),
});
export const withSpring = (to: number, { damping = 10, stiffness = 100, mass = 1 }: { damping?: number; stiffness?: number; mass?: number } = {}) => make({
  run: (from, set) => {
    const w = Math.sqrt(stiffness / mass), z = damping / (2 * Math.sqrt(stiffness * mass)), d = w * Math.sqrt(Math.max(1e-6, 1 - z * z));
    return frames((ms) => {
      const t = ms / 1000, left = Math.exp(-z * w * t);
      if (left < 0.002) { set(to); return false; }
      set(to + (from - to) * (z < 1 ? left * (Math.cos(d * t) + ((z * w) / d) * Math.sin(d * t)) : left * (1 + w * t)));
      return true;
    });
  },
});
export const withDelay = (ms: number, then: number) => make({
  run: (from, set) => {
    let stop = () => clearTimeout(timer);
    const timer = setTimeout(() => { stop = (then as unknown as Run).run(from, set); }, ms);
    return () => stop();
  },
});

let watching: Set<Shared> | undefined;
class Shared {
  private now: number;
  private stop = () => {};
  readonly heard = new Set<() => void>();
  constructor(v: number) { this.now = v; }
  get value(): number { watching?.add(this); return this.now; }
  set value(v: number) {
    this.stop();
    this.stop = () => {};
    if (typeof v === 'number') this.put(v);
    else this.stop = (v as Run).run(this.now, (n) => this.put(n));
  }
  halt() { this.stop(); }
  private put(n: number) { this.now = n; this.heard.forEach((f) => f()); }
}
export const useSharedValue = (v: number) => useState(() => new Shared(v))[0];
export const cancelAnimation = (x: { value: number }) => (x as Shared).halt();
export const useReducedMotion = (): boolean => { const calm = useContext(Calm); return calm || lessMotion(); };
const lessMotion = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

const LIVE = Symbol('live');
type Live = { [LIVE]: () => Record<string, any> };
export const useAnimatedStyle = (f: () => ViewStyle): ViewStyle => ({ [LIVE]: f }) as unknown as ViewStyle;

const css = (style: Record<string, any>) => Object.entries(style).map(([k, v]) => [k, k === 'transform'
  ? (v as Record<string, number | string>[]).map((x) => Object.entries(x).map(([name, n]) => `${name}(${typeof n === 'number' && name.startsWith('translate') ? `${n}px` : n})`).join(' ')).join(' ')
  : typeof v === 'number' && (k === 'width' || k === 'height') ? `${v}px` : String(v)] as const);
/** A view whose live styles are written straight to the page, without drawing it again. */
function Moving({ style, ...rest }: ViewProps) {
  const node = useRef<any>(null);
  const parts = ([style].flat(9) as unknown[]).filter(Boolean), live = parts.filter((x) => (x as Live)[LIVE]) as Live[];
  const write = useRef(() => {});
  write.current = () => { const s = (node.current as HTMLElement | null)?.style; if (s) for (const l of live) for (const [k, v] of css(l[LIVE]())) (s as any)[k] = v; };
  useLayoutEffect(() => {
    const seen = (watching = new Set<Shared>());
    write.current();
    watching = undefined;
    const hear = () => write.current();
    seen.forEach((x) => x.heard.add(hear));
    return () => seen.forEach((x) => x.heard.delete(hear));
  });
  return <View ref={node} {...rest} style={StyleSheet.flatten(parts.filter((x) => !(x as Live)[LIVE]) as StyleProp<ViewStyle>)} />;
}
export default { View: Moving };
