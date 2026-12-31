import React, { useEffect } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from '../lib/move';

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
