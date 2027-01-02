import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from '../lib/move';
import { MARKER } from '../theme';

const COLORS = ['#000000', '#FFFFFF', MARKER.tech, MARKER.sport, MARKER.health, MARKER.climate].filter(Boolean), PIECES = 30, MS = 1900;
/** One piece of paper on its way down. Its place, its turn and its colour come from its number, so nothing has to be kept. */
function Piece({ i, width, height }: { i: number; width: number; height: number }) {
  const r = (n: number) => { const x = Math.sin((i + 1) * n) * 9973; return x - Math.floor(x); }, t = useSharedValue(0);
  const x0 = r(12.9) * width, by = (r(7.7) - 0.5) * 120, low = height * (0.55 + r(3.1) * 0.5), turn = (r(5.3) - 0.5) * 900, wide = 7 + r(9.1) * 6;
  useEffect(() => { t.value = withDelay(r(2.3) * 380, withTiming(1, { duration: MS * (0.7 + r(4.9) * 0.3) - 380, easing: Easing.out(Easing.quad) })); }, []);
  const look = useAnimatedStyle(() => ({ opacity: t.value < 0.72 ? 1 : (1 - t.value) / 0.28, transform: [{ translateX: t.value * by }, { translateY: t.value * low }, { rotate: `${t.value * turn}deg` }] }));
  return <Animated.View style={[{ position: 'absolute', left: x0, top: -18, width: wide, height: wide * 1.5, borderRadius: 2, backgroundColor: COLORS[i % COLORS.length] }, look]} />;
}
/** Confetti for two seconds, once, when `on` turns true. It lies over the page and lets every tap through. */
export function Party({ on, width, height }: { on: boolean; width: number; height: number }) {
  const still = useReducedMotion(), [state, setState] = useState<'not yet' | 'now' | 'over'>('not yet');
  useEffect(() => { if (on && !still && state === 'not yet') setState('now'); }, [on, still]);
  useEffect(() => { if (state !== 'now') return; const t = setTimeout(() => setState('over'), MS + 100); return () => clearTimeout(t); }, [state]);
  if (state !== 'now') return null;
  return <View aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ position: 'absolute', left: 0, top: 0, width, height, overflow: 'hidden', pointerEvents: 'none' }}>{Array.from({ length: PIECES }, (_, i) => <Piece key={i} i={i} width={width} height={height} />)}</View>;
}
