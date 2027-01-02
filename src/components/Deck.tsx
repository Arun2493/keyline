import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { AccessibilityInfo, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { cancelAnimation, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { GAP, landing, PACE, PULL, stretch } from '../lib/motion';
import { useTheme } from '../theme';
import { Edge } from './Edge';
import { PullNote } from './PullNote';
import { Press, tick, Txt } from './ui';

export interface DeckHandle { goTo: (i: number, animated?: boolean) => void }
export interface DeckProps<T> {
  items: T[];
  render: (item: T, index: number, active: boolean, height: number) => React.ReactElement;
  onIndex?: (i: number) => void;
  onRefresh?: () => void;
  refreshing?: boolean;
  /** Lift the deck a little once, to show there is more below. */
  hint?: boolean;
  /** Colour behind the cards. */
  bg?: string;
}

/** Comes to rest without a bounce, as fast as the web version. */
const GLIDE = { stiffness: PACE * PACE, damping: PACE * 2, mass: 1, overshootClamping: true };

/**
 * One story per screen. The story stays under your finger and the next one follows right behind it.
 * The whole move runs on the phone's drawing thread, so loading news in the background cannot make it stutter.
 */
export const Deck = forwardRef(function Deck<T extends { id: string }>({ items, render, onIndex, onRefresh, refreshing, hint, bg }: DeckProps<T>, ref: React.Ref<DeckHandle>) {
  const { c } = useTheme();
  const [h, setH] = useState(0);
  const [at, setAt] = useState(0);
  const [pull, setPull] = useState<'idle' | 'pull' | 'go'>('idle');
  const reader = useScreenReader();
  const last = items.length - 1;
  const step = h + GAP;
  /** Where the deck is, counted in stories. */
  const pos = useSharedValue(0);
  const from = useSharedValue(0);
  const index = useSharedValue(0);
  const start = useSharedValue(0);
  const note = useSharedValue(0);
  const live = useSharedValue(false);
  const now = useRef(0);

  const tell = useCallback((i: number) => {
    if (i === now.current) return;
    now.current = i;
    onIndex?.(i);
    setAt(i);
  }, [onIndex]);
  const notice = useCallback((s: number) => { if (s === 2) tick(); setPull(s === 2 ? 'go' : s === 1 ? 'pull' : 'idle'); }, []);
  const fetchNew = useCallback(() => onRefresh?.(), [onRefresh]);
  const canPull = !!onRefresh;

  const pan = usePanGesture({
    activeOffsetY: [-10, 10],
    // Sideways belongs to the panels of the story.
    failOffsetX: [-16, 16],
    maxPointers: 1,
    onBegin: () => {
      'worklet';
      // A finger on the screen stops a glide where it is.
      cancelAnimation(pos);
      from.value = pos.value;
      live.value = false;
    },
    onActivate: (e) => {
      'worklet';
      live.value = true;
      start.value = e.translationY;
    },
    onUpdate: (e) => {
      'worklet';
      pos.value = stretch(from.value - (e.translationY - start.value) / step, last);
      if (!canPull) return;
      const far = -pos.value * step, s = far > PULL ? 2 : far > 8 ? 1 : 0;
      if (s !== note.value) { note.value = s; scheduleOnRN(notice, s); }
    },
    onDeactivate: (e) => {
      'worklet';
      const speed = -e.velocityY / step;
      if (canPull && !e.canceled && -pos.value * step > PULL) scheduleOnRN(fetchNew);
      if (note.value) { note.value = 0; scheduleOnRN(notice, 0); }
      const to = e.canceled ? index.value : landing(pos.value, from.value, index.value, speed, last);
      if (to !== index.value) { index.value = to; scheduleOnRN(tell, to); }
      pos.value = withSpring(to, { ...GLIDE, velocity: speed });
    },
    onFinalize: () => {
      'worklet';
      // Only a tap: if it stopped a glide, let that finish.
      if (!live.value && Math.abs(pos.value - index.value) > 0.0001) pos.value = withSpring(index.value, GLIDE);
    },
  });

  const goTo = useCallback((i: number, animated = true) => {
    const to = Math.max(0, Math.min(last, i));
    const near = Math.abs(to - index.value) <= 1;
    index.value = to;
    pos.value = animated && near ? withSpring(to, GLIDE) : to;
    tell(to);
  }, [last, tell]);
  useImperativeHandle(ref, () => ({ goTo }), [goTo]);

  // The first time, the deck lifts a little to show that more is waiting below.
  useEffect(() => {
    if (!hint || !h || last < 1) return;
    const t = setTimeout(() => {
      if (now.current === 0 && pos.value === 0) pos.value = withSequence(withTiming(76 / step, { duration: 520 }), withTiming(0, { duration: 630 }));
    }, 1300);
    return () => clearTimeout(t);
  }, [hint, h > 0, last > 0]);

  const move = useAnimatedStyle(() => ({ transform: [{ translateY: -pos.value * step }] }), [step]);
  const first = Math.max(0, at - 2), shown = items.slice(first, at + 4);
  return (
    <View style={{ flex: 1, backgroundColor: bg ?? c.bg }}>
      <GestureDetector gesture={pan} touchAction="pan-x">
        <View collapsable={false} style={{ flex: 1, overflow: 'hidden' }} onLayout={(e) => setH(Math.round(e.nativeEvent.layout.height))}>
          <Animated.View testID="strip" style={[{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }, move]}>
            {canPull ? <View style={{ position: 'absolute', left: 0, right: 0, top: -48, height: 40 }}><PullNote state={refreshing ? 'busy' : pull} /></View> : null}
            {h > 0 ? shown.map((x, n) => {
              const i = first + n;
              return (
                <View key={x.id} accessibilityElementsHidden={i !== at} importantForAccessibility={i === at ? 'auto' : 'no-hide-descendants'}
                  style={{ position: 'absolute', left: 0, right: 0, top: i * step, height: h, borderTopLeftRadius: 16, borderTopRightRadius: 16, backgroundColor: bg ?? c.bg, boxShadow: '0 -1px 11px rgba(0,0,0,0.16)' }}>
                  <View style={{ flex: 1, overflow: 'hidden', borderTopLeftRadius: 16, borderTopRightRadius: 16 }}>{render(x, i, i === at, h)}<Edge /></View>
                </View>
              );
            }) : null}
          </Animated.View>
        </View>
      </GestureDetector>
      {reader ? (
        // Swiping up means something else to a screen reader, so there are buttons as well.
        <View style={{ flexDirection: 'row', backgroundColor: c.bg, borderTopWidth: 1, borderTopColor: c.line }}>
          {([['Previous story', -1], ['Next story', 1]] as const).map(([name, by]) => (
            <Press key={name} label={name} disabled={by < 0 ? at === 0 : at === last} onPress={() => goTo(at + by)} style={{ flex: 1, height: 52, alignItems: 'center', justifyContent: 'center' }}>
              <Txt size={16} lh={22} font="bold" color={c.pen}>{name}</Txt>
            </Press>
          ))}
        </View>
      ) : null}
    </View>
  );
}) as <T extends { id: string }>(p: DeckProps<T> & { ref?: React.Ref<DeckHandle> }) => React.ReactElement;

function useScreenReader() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    let here = true;
    AccessibilityInfo.isScreenReaderEnabled().then((v) => { if (here) setOn(v); }).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('screenReaderChanged', setOn);
    return () => { here = false; sub.remove(); };
  }, []);
  return on;
}
