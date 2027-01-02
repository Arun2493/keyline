import React, { useEffect, useState } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSpring, withTiming } from '../lib/move';

/** Comes in from a little below, once, when `on` turns true. For readers who turned motion off it is simply there. */
export function Rise({ children, after = 0, on = true, by = 22, style }: { children?: React.ReactNode; after?: number; on?: boolean; by?: number; style?: StyleProp<ViewStyle> }) {
  const still = useReducedMotion();
  const t = useSharedValue(still ? 1 : 0);
  useEffect(() => { if (on && !still) t.value = withDelay(after, withTiming(1, { duration: 400, easing: Easing.out(Easing.cubic) })); }, [on, still]);
  const move = useAnimatedStyle(() => ({ opacity: t.value, transform: [{ translateY: (1 - t.value) * by }] }));
  return <Animated.View style={[style, move]}>{children}</Animated.View>;
}

/** A bar that grows to its length. */
export function Grow({ to, after = 0, on = true, style }: { to: number; after?: number; on?: boolean; style?: StyleProp<ViewStyle> }) {
  const still = useReducedMotion();
  const w = useSharedValue(still ? to : 0);
  useEffect(() => { if (on) w.value = still ? to : withDelay(after, withTiming(to, { duration: 620, easing: Easing.out(Easing.cubic) })); }, [on, to, still]);
  const bar = useAnimatedStyle(() => ({ width: `${w.value * 100}%` }));
  return <Animated.View style={[style, bar]} />;
}

/** Springs to its full size once, when `on` turns true. Before that it is a little smaller, never away. */
export function Pop({ children, after = 0, on = true, from = 0.5, style }: { children?: React.ReactNode; after?: number; on?: boolean; from?: number; style?: StyleProp<ViewStyle> }) {
  const still = useReducedMotion(), t = useSharedValue(still ? 1 : from);
  useEffect(() => { if (on && !still) t.value = withDelay(after, withSpring(1, { damping: 11, stiffness: 190, mass: 0.7 })); }, [on, still]);
  const look = useAnimatedStyle(() => ({ transform: [{ scale: t.value }] }));
  return <Animated.View style={[style, look]}>{children}</Animated.View>;
}

/** Glides to its place from `x` points beside it, once. */
export function Glide({ children, x, after = 0, on = true, ms = 380, style }: { children?: React.ReactNode; x: number; after?: number; on?: boolean; ms?: number; style?: StyleProp<ViewStyle> }) {
  const still = useReducedMotion(), t = useSharedValue(still ? 1 : 0);
  useEffect(() => { if (on && !still) t.value = withDelay(after, withTiming(1, { duration: ms, easing: Easing.out(Easing.cubic) })); }, [on, still]);
  const look = useAnimatedStyle(() => ({ transform: [{ translateX: (1 - t.value) * x }] }));
  return <Animated.View style={[style, look]}>{children}</Animated.View>;
}

/** A line that runs down. */
export function Run({ after = 0, on = true, ms = 240, style }: { after?: number; on?: boolean; ms?: number; style?: StyleProp<ViewStyle> }) {
  const still = useReducedMotion(), t = useSharedValue(still ? 1 : 0);
  useEffect(() => { if (on && !still) t.value = withDelay(after, withTiming(1, { duration: ms, easing: Easing.linear })); }, [on, still]);
  const look = useAnimatedStyle(() => ({ height: `${t.value * 100}%` }));
  return <Animated.View style={[style, look]} />;
}

/** Steps from 0 to `all`, once, when `on` turns true. It always ends at `all`, also when the phone is too busy for the steps between. */
export function useSteps(all: number, on: boolean, ms: number, after = 0): number {
  const still = useReducedMotion(), [n, setN] = useState(0);
  useEffect(() => {
    if (still || !on || n >= all) return;
    const start = Date.now() + after, gap = Math.max(33, ms / Math.max(1, all));
    const timer = setInterval(() => {
      const t = (Date.now() - start) / ms;
      if (t >= 1) clearInterval(timer);
      setN(t >= 1 ? all : Math.max(0, Math.floor(t * all)));
    }, gap);
    return () => clearInterval(timer);
  }, [on, still, all]);
  return still ? all : Math.min(n, all);
}

/** "1,200" at a part of its height: the signs and the places after the point stay as they are. */
export function partOf(text: string, t: number): string {
  const digits = text.replace(/\D/g, '');
  if (t >= 1 || !digits || digits.length > 12) return text;
  const after = /\d[.,](\d{1,2})(?!\d)(?![.,]\d)/.exec(text)?.[1].length ?? 0, now = String(Math.round(Number(digits) * t)).padStart(after + 1, '0'), first = text.search(/\d/);
  let left = now.length, out = '';
  for (let i = text.length - 1; i >= 0; i--) {
    if (/\d/.test(text[i])) { if (left) out = now[--left] + out; } else if (left || i < first || !/[.,\s]/.test(text[i])) out = text[i] + out;
  }
  return out;
}

/** A drawing that comes to life for a moment: it settles into its field, and with `sway` it rocks like a ship until it lies still. */
export function Alive({ children, on, sway, style }: { children?: React.ReactNode; on: boolean; sway?: boolean; style?: StyleProp<ViewStyle> }) {
  const still = useReducedMotion(), t = useSharedValue(still ? 0 : 1);
  useEffect(() => { if (on && !still) t.value = sway ? withSpring(0, { damping: 2.6, stiffness: 26, mass: 1 }) : withTiming(0, { duration: 1100, easing: Easing.out(Easing.cubic) }); }, [on, still]);
  // While it is turned it is a little larger, so no edge ever shows.
  const look = useAnimatedStyle(() => ({ transform: [{ scale: 1 + Math.abs(t.value) * 0.13 }, { rotate: `${sway ? t.value * -3.4 : 0}deg` }] }));
  return <Animated.View style={[style, look]}>{children}</Animated.View>;
}

/** A dot that sends out a ring three times. */
export function Pulse({ size, color, on }: { size: number; color: string; on: boolean }) {
  const still = useReducedMotion(), t = useSharedValue(1);
  useEffect(() => {
    if (!on || still) return;
    let n = 0;
    const beat = () => { t.value = 0; t.value = withTiming(1, { duration: 1000, easing: Easing.out(Easing.quad) }); if (++n >= 3) clearInterval(timer); }, timer = setInterval(beat, 1150);
    beat();
    return () => clearInterval(timer);
  }, [on, still]);
  const ring = useAnimatedStyle(() => ({ opacity: 0.8 * (1 - t.value), transform: [{ scale: 1 + t.value * 1.7 }] }));
  return <Animated.View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color }}><Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: size, height: size, borderRadius: size / 2, backgroundColor: color }, ring]} /></Animated.View>;
}
