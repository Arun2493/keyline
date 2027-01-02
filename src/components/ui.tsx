import React, { useEffect, useState } from 'react';
import { Platform, Pressable, StyleProp, Text, TextProps, TextStyle, View, ViewStyle } from 'react-native';
import * as Haptics from 'expo-haptics';
import Svg, { Circle, Line, Path, Polygon, Polyline, Rect } from 'react-native-svg';
import icons from '../data/icons.json';
import { webLink } from '../lib/address';
import { FOREIGN, LEFTWARD, roomFor, tongue, tr, trKey } from '../lib/lang';
import { openLink } from '../lib/links';
import { useReducedMotion } from '../lib/move';
import { useStore } from '../store';
import { F, MARKER, MAX_SCALE, useTheme, WEIGHT } from '../theme';
import type { Show, Topic } from '../types';
import { showName, topicName } from '../lib/topics';

export type IconName = keyof typeof icons;
const TAGS: Record<string, any> = { path: Path, circle: Circle, line: Line, rect: Rect, polyline: Polyline, polygon: Polygon };

export function Icon({ name, size = 22, color, fill = 'none', weight = 2 }: { name: IconName; size?: number; color?: string; fill?: string; weight?: number }) {
  const { c } = useTheme();
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke={color ?? c.ink} strokeWidth={weight} strokeLinecap="round" strokeLinejoin="round">
      {(icons[name] as [string, Record<string, string>][]).map(([tag, a], i) => React.createElement(TAGS[tag], { key: i, ...a }))}
    </Svg>
  );
}

type TxtProps = TextProps & { size?: number; lh?: number; font?: keyof typeof F; color?: string; center?: boolean; tight?: boolean; /** Show it as it was written, not in the language of the reader. */ asIs?: boolean };
/** All text goes through here, so the text size, the typeface and the language of the reader reach everything. */
export function Txt({ size = 16, lh, font = 'regular', color, center, tight, asIs, style, children, ...rest }: TxtProps) {
  const { c, sz } = useTheme();
  const say = asIs ? (t: string) => t : tr;
  const list = React.Children.toArray(children), plain = list.every((x) => typeof x === 'string' || typeof x === 'number');
  const shown = plain ? say(list.join('')) : list.map((x) => (typeof x === 'string' ? say(x) : x));
  const text = plain ? (shown as string) : list.map((x) => (typeof x === 'string' ? say(x) : typeof x === 'object' && 'props' in x ? String((x.props as { children?: unknown }).children ?? '') : '')).join('');
  const foreign = FOREIGN.test(text), left = LEFTWARD.test(text);
  const base: TextStyle = {
    ...(foreign ? { fontWeight: WEIGHT[font] } : { fontFamily: F[font] }),
    fontSize: sz(size), lineHeight: sz((lh ?? Math.round(size * 1.42)) * roomFor(text)), color: color ?? c.ink,
    textAlign: center ? 'center' : left || tongue() === 'ar' ? 'right' : undefined, writingDirection: left ? 'rtl' : undefined, letterSpacing: tight && !foreign ? -size * 0.018 : undefined,
  };
  // The headline of a story is the main heading. "The facts" and "Why it matters" stand one step below it, so a screen reader can jump from story to story.
  const level = Platform.OS === 'web' && rest.accessibilityRole === 'header' ? { 'aria-level': size >= 23 ? 1 : 2 } : undefined;
  return <Text maxFontSizeMultiplier={MAX_SCALE} {...rest} {...level} accessibilityLabel={rest.accessibilityLabel ? tr(rest.accessibilityLabel) : undefined} style={[base, style]}>{shown}</Text>;
}

/** The letters of a field to write in. Ours has no Russian, Hindi or Chinese ones, so there they come from the phone. */
export const typing = (): TextStyle => (/^(?:zh|hi|ar|bn|ru|ja|te|ta|ml)$/.test(tongue()) ? { fontWeight: '500' } : { fontFamily: F.medium });
/** 1 where reading goes to the right, and -1 in Arabic. */
export const ahead = () => (tongue() === 'ar' ? -1 : 1);
/** Arabic is read from the right, so the parts of a page stand the other way round. Rows that slide sideways keep their direction. */
export const along = (): ViewStyle | undefined => (tongue() === 'ar' ? { direction: 'rtl' } : undefined);
export const ACROSS: ViewStyle = { direction: 'ltr' };

export const tick = () => { if (Platform.OS !== 'web') void Haptics.selectionAsync().catch(() => {}); };

type PressProps = {
  onPress?: () => void; href?: string; label?: string; children: React.ReactNode; style?: StyleProp<ViewStyle>;
  onPressIn?: () => void; onPressOut?: () => void;
  disabled?: boolean; selected?: boolean; role?: 'button' | 'link' | 'tab' | 'switch' | 'radio' | 'checkbox'; hit?: number;
};
/** A touch target. With `href` it opens the outlet's own page. */
export function Press({ onPress, onPressIn, onPressOut, href: raw, label, children, style, disabled, selected, role, hit = 4 }: PressProps) {
  const web = Platform.OS === 'web', href = webLink(raw);
  const link = web && href ? { href, hrefAttrs: { target: '_blank', rel: 'noreferrer' } } : {};
  return (
    <Pressable
      accessibilityRole={role ?? (href ? 'link' : 'button')}
      accessibilityLabel={label ? tr(label) : undefined}
      accessibilityState={{ disabled, selected }}
      aria-selected={role === 'tab' ? !!selected : undefined}
      aria-checked={role === 'switch' || role === 'radio' || role === 'checkbox' ? !!selected : undefined}
      disabled={disabled}
      hitSlop={hit}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      onPress={() => { onPress?.(); if (href && !web) openLink(href); }}
      style={({ pressed }) => [style, pressed && { opacity: 0.55 }]}
      {...(link as object)}
    >
      {/* A browser knows no room around a button, so small ones get a part that cannot be seen. */}
      {web && hit ? <View aria-hidden style={{ position: 'absolute', top: -hit, bottom: -hit, left: -hit, right: -hit }} /> : null}
      {children}
    </Pressable>
  );
}

/** How much of the key line is under the highlighter already, word by word, once `draw` turns true. Without `draw` all of it is. */
function useDrawn(keyline: string, draw?: boolean): number {
  const still = useReducedMotion() || draw === undefined, ends = [...keyline.matchAll(/\S+\s*/g)].map((m) => (m.index ?? 0) + m[0].trimEnd().length), [n, setN] = useState(0), all = ends.length;
  const waits = useStore((s) => !!s.greets);
  useEffect(() => setN(0), [keyline]);
  useEffect(() => {
    if (still || waits || !draw || n >= all) return;
    const t = setTimeout(() => setN(n + 1), n ? Math.min(60, 900 / all) : 500);
    return () => clearTimeout(t);
  }, [draw, still, waits, n, all]);
  return still ? keyline.length : n ? ends[Math.min(n, all) - 1] ?? 0 : 0;
}
const LETTER = /[\p{L}\p{N}]/u;
/** Where a word stands by itself in a text. */
function placeOf(term: string, text: string): number {
  const t = text.toLowerCase(), w = term.toLowerCase();
  for (let i = w ? t.indexOf(w) : -1; i >= 0; i = t.indexOf(w, i + 1)) if (!LETTER.test(text[i - 1] ?? ' ') && !LETTER.test(text[i + w.length] ?? ' ')) return i;
  return -1;
}
/** Text with its key line under the highlighter. Hard words in it are underlined, and a tap says what they mean. */
export function Marked({ text: raw, keyline: key, marker, draw, words, ...rest }: TxtProps & { text: string; keyline?: string; marker: string; draw?: boolean; words?: { term: string; meaning: string }[] }) {
  const { text, key: keyline } = trKey(raw, key), i = keyline ? text.indexOf(keyline) : -1, to = useDrawn(i < 0 ? '' : keyline ?? '', draw);
  const hard = (words ?? []).slice(0, 3).flatMap((w) => { const a = placeOf(w.term, text); return a < 0 ? [] : [{ ...w, a, b: a + w.term.length }]; });
  if (i < 0 && !hard.length) return <Txt {...rest} asIs>{text}</Txt>;
  const cuts = [...new Set([0, text.length, ...(i < 0 ? [] : [i, i + to]), ...hard.flatMap((w) => [w.a, w.b])])].sort((x, y) => x - y);
  return (
    <Txt {...rest} asIs>
      {cuts.slice(0, -1).map((a, n) => {
        const b = cuts[n + 1], on = i >= 0 && a >= i && b <= i + to, w = hard.find((x) => a >= x.a && b <= x.b), part = text.slice(a, b);
        if (!on && !w) return part;
        return <Text key={a} {...(w ? { onPress: () => { tick(); useStore.getState().set({ toast: { text: w.meaning, word: w.term[0].toUpperCase() + w.term.slice(1), key: Date.now() } }); } } : {})} style={[on ? { backgroundColor: marker, color: '#000000' } : undefined, w ? { textDecorationLine: 'underline', textDecorationStyle: 'dotted' } : undefined]}>{part}</Text>;
      })}
    </Txt>
  );
}

/** A word swiped with the highlighter. Used for topics and terms. */
export function Swatch({ children, color, ink = '#000000', size = 14, font = 'bold' }: { children: React.ReactNode; color: string; /** Black, unless the field is no marker colour. */ ink?: string; size?: number; font?: keyof typeof F }) {
  return (
    <View style={{ backgroundColor: color, paddingHorizontal: 6, paddingVertical: 2, alignSelf: 'flex-start' }}>
      <Txt size={size} lh={Math.round(size * 1.35)} font={font} color={ink}>{children}</Txt>
    </View>
  );
}
/** "Climate", or "Film" and "Music" for entertainment. */
export const TopicTag = ({ topic, show, size }: { topic: Topic; show?: Show; size?: number }) => <Swatch color={MARKER[topic]} size={size}>{show ? showName(show) : topicName(topic)}</Swatch>;

export const Line1 = ({ color, style }: { color?: string; style?: StyleProp<ViewStyle> }) => {
  const { c } = useTheme();
  return <View style={[{ height: 1, backgroundColor: color ?? c.line }, style]} />;
};

export function Button({ children, onPress, href, icon, kind = 'solid', style, label }: {
  children: string; onPress?: () => void; href?: string; icon?: IconName; kind?: 'solid' | 'quiet' | 'marker' | 'ink' | 'line'; style?: StyleProp<ViewStyle>; label?: string;
}) {
  const { c } = useTheme();
  // "ink" and "line" stand on a coloured field, which looks the same by day and by night.
  const bg = { solid: c.ink, quiet: c.surface, marker: MARKER.world, ink: '#000000', line: 'transparent' }[kind];
  const fg = { solid: c.bg, quiet: c.ink, marker: '#000000', ink: '#FFFFFF', line: '#000000' }[kind];
  return (
    <Press onPress={onPress} href={href} label={label ?? children} style={[{ minHeight: 48, borderRadius: 8, backgroundColor: bg, paddingHorizontal: 18, flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center' }, kind === 'line' && { borderWidth: 2, borderColor: '#000000' }, style]}>
      {icon ? <Icon name={icon} size={19} color={fg} /> : null}
      <Txt size={16} lh={21} font="bold" color={fg}>{children}</Txt>
    </Press>
  );
}

export function Toggle({ on, onPress, label }: { on: boolean; onPress: () => void; label: string }) {
  const { c } = useTheme();
  return (
    <Press onPress={() => { tick(); onPress(); }} role="switch" selected={on} label={label} hit={10}>
      <View style={{ width: 50, height: 30, borderRadius: 15, backgroundColor: on ? c.pen : c.tick, padding: 3, alignItems: on ? 'flex-end' : 'flex-start' }}>
        <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: '#FFFFFF' }} />
      </View>
    </Press>
  );
}

/** One choice of many. A tap switches it on, the next tap switches it off. The sign keeps its room, so nothing moves. */
export function Option({ on, onPress, children, color, count, label }: { on: boolean; onPress: () => void; children: string; color?: string; count?: number; label?: string }) {
  const { c } = useTheme();
  const fg = !on ? c.ink : color ? '#000000' : c.bg;
  return (
    <Press role="checkbox" selected={on} label={label ?? (count === undefined ? children : `${children}, ${count} ${count === 1 ? 'story' : 'stories'}`)} hit={3} onPress={() => { tick(); onPress(); }}
      style={{ minHeight: 44, paddingLeft: 11, paddingRight: 14, gap: 7, flexDirection: 'row', alignItems: 'center', borderRadius: 6, backgroundColor: on ? color ?? c.pen : c.surface }}>
      <Icon name={on ? 'check' : 'plus'} size={17} weight={on ? 3.2 : 2.2} color={on ? fg : c.soft} />
      <Txt size={16} lh={21} font="bold" color={fg}>{children}</Txt>
      {count === undefined ? null : <Txt size={14} lh={21} font="medium" color={on ? fg : c.soft}>{count}</Txt>}
    </Press>
  );
}
export const Options = ({ children }: { children: React.ReactNode }) => <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{children}</View>;
/** One of several, of which only one can be chosen. */
export function Chip({ on, onPress, children }: { on: boolean; onPress: () => void; children: string }) {
  const { c } = useTheme();
  return (
    <Press role="radio" selected={on} label={children} onPress={() => { tick(); onPress(); }} style={{ minHeight: 42, paddingHorizontal: 14, justifyContent: 'center', borderRadius: 6, backgroundColor: on ? c.ink : c.surface }}>
      <Txt size={15.5} lh={21} font="bold" color={on ? c.bg : c.soft}>{children}</Txt>
    </Press>
  );
}

export function Row({ title, note, right, onPress, href, icon }: { title: string; note?: string; right?: React.ReactNode; onPress?: () => void; href?: string; icon?: IconName }) {
  const { c } = useTheme();
  const body = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 58, paddingVertical: 10 }}>
      {icon ? <View style={{ width: 38, height: 38, borderRadius: 11, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} size={19} color={c.pen} weight={2.3} /></View> : null}
      <View style={{ flex: 1 }}>
        <Txt size={17} lh={23} font="medium">{title}</Txt>
        {note ? <Txt size={14} lh={20} color={c.soft}>{note}</Txt> : null}
      </View>
      {right ?? (onPress || href ? <Icon name={href ? 'external-link' : 'chevron-right'} size={18} color={c.soft} /> : null)}
    </View>
  );
  return onPress || href ? <Press onPress={onPress} href={href} label={title}>{body}</Press> : body;
}
