import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { said } from '../lib/lang';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSpring, withTiming } from '../lib/move';
import { fit, lines, textWidth } from '../lib/fit';
import { guessOf } from '../lib/guess';
import { guessScene } from '../lib/scenes';
import { MARKER, useTheme } from '../theme';
import type { Story } from '../types';
import { Alive } from './Rise';
import { Drawing, kindOf, StoryArt, SWAYS } from './StoryArt';
import { Icon, Press, Swatch, tick, Txt } from './ui';

type Panel = { story: Story; width: number; height: number };
const SIDE = 22, GAP = 10, PAD = 13;

/** Why it matters: a drawing, the reason in one line, and what changes. `on` is true while the reader looks at it. */
export function Reason({ story: s, width, height, on }: Panel & { on: boolean }) {
  const { c, k } = useTheme();
  const room = width - 2 * SIDE, card = (room - GAP) / 2 - 2 * PAD - 4, marker = MARKER[s.topic];
  const hook = s.hook ?? s.why, why = s.hook ? s.why : '';
  const need = (b: number) => {
    const h = b * (s.hook ? 1.78 : 1.35);
    return 14 + 21 * k + lines(hook, h * k, room, 'extra', true) * h * 1.12 * k + 16
      + (why ? lines(why, b * k, room, 'medium') * b * 1.44 * k + 16 : 0)
      + (s.shift ? Math.max(lines(s.shift.before, b * 0.94 * k, card, 'medium'), lines(s.shift.now, b * 0.94 * k, card, 'semi')) * b * 0.94 * 1.34 * k + 22 * k + 2 * PAD + 16 : 0) + 18;
  };
  // The text comes first. The drawing takes the room that is left.
  const b = fit([19, 18, 17, 16.2, 15.4, 14.6, 13.8, 13, 12.2], (x) => need(x) + (x > 16 ? 132 : x > 14 ? 88 : 0), height);
  const art = Math.floor(height - need(b));
  return (
    <View style={{ flex: 1 }}>
      <View style={{ backgroundColor: marker, flex: s.shift || why ? undefined : 1 }}>
        {art > 60 ? <View style={{ height: art }}><StoryArt story={s} width={width} height={art} /></View> : null}
        <View style={{ paddingHorizontal: SIDE, paddingTop: 14, paddingBottom: 16 }}>
          <Txt size={15} lh={21} font="bold" color="#000000" accessibilityRole="header">Why it matters</Txt>
          <Txt size={b * (s.hook ? 1.78 : 1.35)} lh={b * (s.hook ? 1.78 : 1.35) * 1.12} font="extra" tight color="#000000">{hook}</Txt>
        </View>
      </View>
      <View style={{ paddingHorizontal: SIDE, paddingTop: 16, gap: 16 }}>
        {why ? <Txt size={b} lh={b * 1.44} font="medium">{why}</Txt> : null}
        {s.shift ? <Shift before={s.shift.before} now={s.shift.now} marker={marker} size={b * 0.94} on={on} back={c.surface} /> : null}
      </View>
    </View>
  );
}

/** How it was, and how it is now. The new side slides in when the reader gets here. */
function Shift({ before, now, marker, size, on, back }: { before: string; now: string; marker: string; size: number; on: boolean; back: string }) {
  const { c } = useTheme();
  const still = useReducedMotion();
  const t = useSharedValue(still ? 1 : 0), pop = useSharedValue(still ? 1 : 0);
  useEffect(() => {
    if (!on || still) return;
    t.value = withDelay(180, withTiming(1, { duration: 320 }));
    pop.value = withDelay(380, withSpring(1, { damping: 13, stiffness: 220 }));
  }, [on, still]);
  const slide = useAnimatedStyle(() => ({ opacity: t.value, transform: [{ translateX: (t.value - 1) * 26 }] }));
  const dot = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));
  const box = { flex: 1, borderRadius: 10, padding: PAD } as const;
  return (
    <View style={{ flexDirection: 'row', gap: GAP }} accessible accessibilityLabel={said('Before', before, 'Now', now)}>
      <View style={[box, { backgroundColor: back }]}>
        <Txt size={14} lh={22} font="bold" color={c.soft}>Before</Txt>
        <Txt size={size} lh={size * 1.34} font="medium">{before}</Txt>
      </View>
      <Animated.View style={[box, { backgroundColor: marker, paddingLeft: PAD + 4 }, slide]}>
        <Txt size={14} lh={22} font="bold" color="#000000">Now</Txt>
        <Txt size={size} lh={size * 1.34} font="semi" color="#000000">{now}</Txt>
      </Animated.View>
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View style={[{ width: 34, height: 34, borderRadius: 17, backgroundColor: c.ink, borderWidth: 3, borderColor: c.bg, alignItems: 'center', justifyContent: 'center' }, dot]}>
          <Icon name="chevron-right" size={18} weight={3} color={c.bg} />
        </Animated.View>
      </View>
    </View>
  );
}

const ART = (b: number) => Math.round(b * 3.5);
const rowHeight = (x: { text: string }, b: number, room: number, k: number) => Math.max(ART(b), b * 1.4 * k + lines(x.text, b * k, room - ART(b) - 14, 'medium') * b * 1.36 * k);
const whoHeight = (s: Story, b: number, room: number, k: number) => (s.who?.length ? 46 * k + s.who.reduce((n, x) => n + rowHeight(x, b, room, k) + 16, 0) : 0);
const rootHeight = (s: Story, b: number, room: number, k: number) => (s.background ? 34 * k + 42 + lines(s.background, b * 0.96 * k, room - 34, 'medium') * b * 0.96 * 1.44 * k : 0);
/** Whether both parts fit on one panel in a size that is easy to read. */
export const peopleFit = (s: Story, width: number, height: number, k: number) => whoHeight(s, 15.4, width - 2 * SIDE, k) + rootHeight(s, 15.4, width - 2 * SIDE, k) + 54 <= height;

/** Who feels it in daily life, and how it all began. */
export function People({ story: s, width, height, only }: Panel & { only?: 'who' | 'root' }) {
  const { c, k } = useTheme();
  const room = width - 2 * SIDE, marker = MARKER[s.topic];
  const who = only === 'root' ? undefined : s.who, root = only === 'who' ? undefined : s.background, part = { ...s, who, background: root };
  const b = fit([22, 21, 20, 19, 18, 17, 16.2, 15.4, 14.6, 13.8, 13, 12.2], (x) => whoHeight(part, x, room, k) + rootHeight(part, x, room, k) + (who?.length && root ? 54 : 40), height);
  return (
    <View style={{ flex: 1, paddingHorizontal: SIDE, paddingVertical: 18, justifyContent: 'space-evenly', gap: 12 }}>
      {who?.length ? (
        <View>
          <Txt size={29} lh={34} font="extra" tight accessibilityRole="header" style={{ paddingBottom: 12 }}>Who feels it</Txt>
          <View style={{ gap: 16 }}>
            {who.map((x, i) => {
              const you = /^you$/i.test(x.name), art = x.art ?? guessScene(x.name, x.text, s.topic), color = you ? '#8FA2FF' : marker;
              return (
                <View key={x.name} style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
                  <View style={{ borderRadius: 12, overflow: 'hidden' }}><Drawing art={art} marker={color} width={ART(b)} height={ART(b)} n={who.slice(0, i).filter((y) => y.art === x.art).length + (art === 'film' ? 3 : 0)} /></View>
                  <View style={{ flex: 1 }}>
                    <Txt size={b * 1.04} lh={b * 1.4} font="extra" color={you ? c.pen : c.ink}>{x.name}</Txt>
                    <Txt size={b} lh={b * 1.36} font="medium">{x.text}</Txt>
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      ) : null}
      {root ? (
        <View style={{ backgroundColor: c.surface, borderRadius: 16, paddingHorizontal: 17, paddingTop: 16, paddingBottom: 17, gap: 9 }}>
          <Swatch color={marker} size={only ? 25 : 19} font="extra">How it began</Swatch>
          <Txt size={b * 0.96} lh={b * 0.96 * 1.44} font="medium">{root}</Txt>
        </View>
      ) : null}
    </View>
  );
}

const ROW = 56;
/** One answer. Afterwards it becomes a bar, as long as its number is large. */
function Answer({ text, state, size, onPress, room }: { text: string; state: 'open' | 'best' | 'mine' | 'rest'; size: number; onPress: () => void; room: number }) {
  const { k } = useTheme();
  const still = useReducedMotion();
  const w = useSharedValue(0);
  useEffect(() => { w.value = state === 'open' ? 0 : still ? size : withTiming(size, { duration: 520 }); }, [state, size, still]);
  const bar = useAnimatedStyle(() => ({ width: `${w.value * 100}%` }));
  // The words stand inside their bar, or right after it when it is short.
  const on = state !== 'open', inside = size * room > textWidth(text, 19 * k, 'extra') + 30;
  return (
    <Press label={on ? `${text}${state === 'best' ? ', the right answer' : ''}` : `Guess ${text}`} disabled={on} onPress={onPress}
      style={{ height: ROW, borderRadius: 10, overflow: 'hidden', backgroundColor: on ? 'rgba(255,255,255,0.45)' : '#FFFFFF', borderWidth: 2, borderColor: on && state !== 'mine' ? 'transparent' : '#000000', justifyContent: 'center' }}>
      <Animated.View style={[{ position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: state === 'best' ? '#000000' : 'rgba(0,0,0,0.16)' }, bar]} />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingRight: 16, paddingLeft: on && !inside ? size * room + 12 : 16 }}>
        <Txt size={19} lh={26} font="extra" color={state === 'best' && inside ? '#FFFFFF' : '#000000'}>{text}</Txt>
        {state === 'best' ? <Icon name="check" size={22} weight={3.4} color={size > 0.94 ? '#FFFFFF' : '#000000'} /> : state === 'mine' ? <Icon name="x" size={20} weight={3} color="#000000" /> : null}
      </View>
    </Press>
  );
}

/** One more number, to guess where that is fitting, and what to watch. */
export function Numbers({ story: s, width, height, on }: Panel & { on: boolean }) {
  const { k } = useTheme();
  const room = width - 2 * SIDE, n = s.number, guess = guessOf(s);
  const [pick, setPick] = useState<number>();
  // Alone on the page it can be large.
  const NEXT = n ? 21 : 31;
  const open = !guess || pick !== undefined, right = pick === guess?.answer;
  // As large as the width allows, on one line.
  const base = n ? fit(guess ? [118, 104, 92, 80, 70, 60, 52, 44] : [176, 160, 146, 132, 118, 104, 92, 80, 70, 60, 52, 44], (x) => textWidth(n.value, x * k, 'extra', true), room - 10) : 0;
  const need = (q: number) => 44 + (n ? (guess ? 28 * k : 0) + base * q * 1.02 * k + lines(n.label, 22 * q * k, room, 'medium') * 22 * q * 1.34 * k + (guess ? 3 * ROW + 16 + 20 : 0) : 0) + (s.next ? 40 * k + lines(s.next, NEXT * q * k, room, 'extra') * NEXT * q * 1.4 * k + 18 : 0);
  const q = fit([1, 0.92, 0.84, 0.76, 0.68, 0.6, 0.52], need, height), art = n ? 0 : Math.min(height * 0.42, height - need(q) - 30);
  return (
    <View style={{ flex: 1, backgroundColor: MARKER[s.topic], padding: SIDE, justifyContent: n && s.next ? 'space-between' : 'center' }}>
      {art > 90 ? <View style={{ height: art, marginHorizontal: -SIDE, marginTop: -SIDE, marginBottom: 26, overflow: 'hidden' }}><Alive on={on} sway={SWAYS.has(kindOf(s))}><Drawing art={kindOf(s)} marker={MARKER[s.topic]} width={width} height={art} /></Alive></View> : null}
      {n ? (
        <View>
          {guess ? <Txt size={17} lh={24} font="bold" color="#000000" accessibilityRole="header" style={{ paddingBottom: 4 }}>{!open ? 'Take a guess' : right ? 'That is right' : 'Not this time'}</Txt> : null}
          <Txt size={base * q} lh={base * q * 1.2} font="extra" tight color="#000000" numberOfLines={1} style={{ marginVertical: -base * q * 0.09 * k }}>{open ? n.value : '?'}</Txt>
          <Txt size={22 * q} lh={22 * q * 1.34} font="medium" color="#000000">{n.label}</Txt>
          {guess ? (
            <View style={{ gap: 8, paddingTop: 20 }}>
              {guess.options.map((o, i) => <Answer key={o} text={o} room={room} size={guess.sizes?.[i] ?? 1} state={!open ? 'open' : i === guess.answer ? 'best' : i === pick ? 'mine' : 'rest'} onPress={() => { tick(); setPick(i); }} />)}
            </View>
          ) : null}
        </View>
      ) : null}
      {s.next ? (
        <View style={{ gap: 4, borderTopWidth: n ? 2 : 0, borderTopColor: '#000000', paddingTop: n ? 13 : 0 }}>
          <Txt size={17} lh={24} font="bold" color="#000000" accessibilityRole="header">What to watch</Txt>
          <Txt size={NEXT * q} lh={NEXT * q * (n ? 1.4 : 1.25)} font={n ? 'medium' : 'extra'} tight={!n} color="#000000">{s.next}</Txt>
        </View>
      ) : null}
    </View>
  );
}
