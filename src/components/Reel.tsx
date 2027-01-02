import { Calm } from '../lib/calm';
import { isGrave } from '../lib/rest';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from '../lib/move';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { fit, lines, textWidth } from '../lib/fit';
import { regionName } from '../lib/geo';
import { lastWeek, now, shortDay, weekday } from '../lib/time';
import { editionKey, likes, markOf, useStore } from '../store';
import { MARKER, useTheme } from '../theme';
import type { Story } from '../types';
import { Rise } from './Rise';
import { MAX_WIDTH } from './Sheet';
import { StoryArt } from './StoryArt';
import { focus, from, Photo } from './StoryPicture';
import { ACROSS, Icon, Marked, Press, Swatch, tick, Txt } from './ui';

/** One screen of the recap. With a story there is a picture behind the words, with a number there is a poster. */
interface Slide { key: string; color: string; tag?: string; text: string; keyline?: string; title?: string; story?: Story; number?: { value: string; label: string }; steps?: { date: string; text: string }[]; all?: Story[]; end?: boolean }

const count = (t: string) => t.split(/\s+/).length;
/** Long enough to read it calmly. */
const time = (s: Slide) => Math.min(13000, 2600 + (count(s.text) + (s.title ? 3 : 0) + (s.steps ?? []).reduce((n, x) => n + count(x.text) + 2, 0) + (s.number ? 6 : 0)) * 300);

function useSlides(kind: 'day' | 'week'): Slide[] {
  const edition = useStore((s) => s.edition), picks = useStore((s) => s.picks), key = useStore(editionKey);
  return useMemo(() => {
    const story = (id?: string) => edition?.stories.find((s) => s.id === id);
    const numbers = (list: { value: string; label: string; storyId?: string }[]) => list.map((n, i): Slide => { const s = story(n.storyId); return { key: `n${i}`, color: s ? MARKER[s.topic] : MARKER.world, text: n.label, number: n, story: s }; });
    if (kind === 'day') {
      const d = edition?.day;
      if (!d) return [];
      return [
        { key: 'top', color: MARKER.health, title: `${weekday(now())} around the world`, text: d.lead, keyline: d.keyline, all: d.lines.flatMap((l) => story(l.storyId) ?? []) },
        ...d.lines.map((l): Slide => { const s = story(l.storyId); return { key: l.region, color: s ? MARKER[s.topic] : MARKER.world, tag: regionName(l.region), text: l.text, story: s }; }),
        ...numbers(d.numbers), { key: 'end', color: MARKER.health, text: '', end: true },
      ];
    }
    const w = edition?.week;
    if (!w) return [];
    const more = w.more.filter((m) => likes(m.topic, picks));
    return [
      { key: 'top', color: MARKER.tech, title: lastWeek(), text: w.lead, keyline: w.keyline, all: [...w.threads.map((t) => t.storyIds[0]), ...more.map((m) => m.storyId)].flatMap((id) => story(id) ?? []) },
      ...w.threads.map((t): Slide => ({ key: t.title, color: MARKER[t.topic], title: t.title, text: '', story: story(t.storyIds[0]), steps: t.steps })),
      ...more.slice(0, 4).map((m, i): Slide => ({ key: `m${i}`, color: MARKER[m.topic], tag: 'Also this week', text: m.text, story: story(m.storyId) })),
      ...numbers(w.numbers), { key: 'end', color: MARKER.tech, text: '', end: true },
    ];
  }, [key, kind, picks]);
}

/** With a screen reader on, nothing moves on by itself. A browser cannot tell, and what it answers is always yes, so there we do not ask. */
function useReader(): boolean {
  const [on, set] = useState(false);
  useEffect(() => { if (Platform.OS !== 'web') void AccessibilityInfo.isScreenReaderEnabled().then(set).catch(() => {}); }, []);
  return on;
}

/** What the film in the page shows. The words above it and the numbers below it stand on the page already. */
const inPage = (x: Slide) => !x.end && !x.number && x.key !== 'top';
export const useHasFilm = (kind: 'day' | 'week'): boolean => useSlides(kind).some(inPage);

/** The day or the week as a short film of pictures. It plays by itself. Tap to go on, hold to stop. */
export function Reel({ kind }: { kind: 'day' | 'week' }) {
  const slides = useSlides(kind);
  const inset = useSafeAreaInsets();
  const win = useWindowDimensions();
  const W = Math.min(win.width, MAX_WIDTH), H = win.height;
  const still = useReducedMotion(), reader = useReader();
  const [i, setI] = useState(() => Math.max(0, slides.findIndex((x) => x.key === useStore.getState().reelAt)));
  const [held, setHeld] = useState(false);
  const rest = useRef(0), since = useRef(0), down = useRef(0);
  const p = useSharedValue(0);
  const close = useCallback(() => useStore.getState().set({ reel: undefined, reelAt: undefined }), []);
  const go = useCallback((d: number) => setI((n) => Math.max(0, Math.min(slides.length - 1, n + d))), [slides.length]);
  const s = slides[i];
  useEffect(() => { if (!slides.length) close(); }, [slides.length]);
  useEffect(() => { if (s) { rest.current = time(s); p.value = 0; } }, [i, s]);
  useEffect(() => {
    if (!s || s.end || held || reader) return;
    since.current = Date.now();
    p.value = withTiming(1, { duration: rest.current, easing: Easing.linear });
    const t = setTimeout(() => go(1), rest.current);
    return () => { clearTimeout(t); cancelAnimation(p); rest.current = Math.max(300, rest.current - (Date.now() - since.current)); };
  }, [i, s, held, reader, go]);
  // The next picture is ready before it is needed.
  useEffect(() => { const u = slides[i + 1]?.story?.picture?.url; if (u) void Image.prefetch(u).catch(() => {}); }, [i, slides]);
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const key = (e: KeyboardEvent) => { if (e.key === 'ArrowRight') go(1); else if (e.key === 'ArrowLeft') go(-1); };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [go, close]);
  if (!s) return null;
  const zone = (d: number, style: object) => (
    <Press label={d > 0 ? 'Next' : 'Back'} hit={0} style={[{ position: 'absolute', top: 0, bottom: 0 }, style]}
      onPressIn={() => { down.current = Date.now(); setHeld(true); }} onPressOut={() => setHeld(false)} onPress={() => { if (Date.now() - down.current < 350) go(d); }}><View /></Press>
  );
  const dark = !s.number && !s.end;
  const fg = dark ? '#FFFFFF' : '#000000';
  return (
    <View accessibilityViewIsModal role="dialog" aria-modal style={[StyleSheet.absoluteFill, { backgroundColor: dark ? '#000000' : s.color }]}>
      {s.end ? null : s.number ? <Poster key={s.key} slide={s} width={W} top={inset.top + 74} height={H - inset.top - 74 - inset.bottom} still={still} /> : <Scene key={s.key} slide={s} width={W} height={H} bottom={inset.bottom} ms={time(s)} still={still} />}
      {zone(-1, { left: 0, width: '32%' })}
      {s.end ? null : zone(1, { right: 0, width: '68%' })}
      {s.end ? <End kind={kind} onAgain={() => setI(0)} onClose={close} top={inset.top + 70} /> : null}
      <View pointerEvents="box-none" style={{ position: 'absolute', top: inset.top + 10, left: 14, right: 14, gap: 8 }}>
        <View style={{ flexDirection: 'row', gap: 4 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {slides.map((x, n) => <Bar key={x.key} state={n < i || s.end ? 'done' : n === i ? 'now' : 'next'} p={p} color={fg} />)}
        </View>
        <View pointerEvents="box-none" style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Txt size={14.5} lh={20} font="bold" color={fg}>{kind === 'day' ? 'The day' : 'The week'}</Txt>
          <Press label="Close" onPress={() => { tick(); close(); }} style={{ width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: dark ? 'rgba(0,0,0,0.45)' : 'rgba(255,255,255,0.5)' }}><Icon name="x" size={22} weight={2.6} color={fg} /></Press>
        </View>
      </View>
    </View>
  );
}

/**
 * The same film inside the page. It starts by itself, without a sound, and rests at the end. A tap opens the story you see.
 */
export function Film({ kind, width, onStory }: { kind: 'day' | 'week'; width: number; onStory: (id: string) => void }) {
  const all = useSlides(kind), slides = useMemo(() => all.filter(inPage), [all]);
  const height = Math.round(Math.max(350, Math.min(width * 1.2, useWindowDimensions().height * 0.62)));
  const still = useReducedMotion(), reader = useReader(), full = useStore((x) => !!x.reel);
  const [at, setAt] = useState(0);
  const [on, setOn] = useState(!still);
  const [seen, setSeen] = useState(true);
  const box = useRef<React.ComponentRef<typeof View>>(null), rest = useRef(0), since = useRef(0), p = useSharedValue(0);
  const i = Math.min(at, slides.length - 1), s = slides[i], run = on && seen && !full && !reader;
  // Nobody watches a film that is not on the screen.
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof IntersectionObserver === 'undefined' || !box.current) return;
    const o = new IntersectionObserver((l) => setSeen(l[l.length - 1].isIntersecting), { threshold: 0.25 });
    o.observe(box.current as unknown as Element);
    return () => o.disconnect();
  }, [!s]);
  useEffect(() => { if (s) { rest.current = time(s); p.value = 0; } }, [i, s]);
  useEffect(() => {
    if (!s || !run) return;
    since.current = Date.now();
    p.value = withTiming(1, { duration: rest.current, easing: Easing.linear });
    const t = setTimeout(() => { if (i + 1 < slides.length) setAt(i + 1); else { setAt(0); setOn(false); } }, rest.current);
    return () => { clearTimeout(t); cancelAnimation(p); rest.current = Math.max(300, rest.current - (Date.now() - since.current)); };
  }, [i, s, run, slides.length]);
  useEffect(() => { const u = slides[i + 1]?.story?.picture?.url; if (u) void Image.prefetch(u).catch(() => {}); }, [i, slides]);
  if (!s) return null;
  const round = (label: string, icon: 'play' | 'pause' | 'maximize-2', act: () => void) => (
    <Press label={label} hit={3} onPress={() => { tick(); act(); }} style={{ width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.55)' }}>
      <Icon name={icon} size={18} weight={2.4} color="#FFFFFF" fill={icon === 'maximize-2' ? 'none' : '#FFFFFF'} />
    </Press>
  );
  return (
    <View ref={box} style={[{ width, height, borderRadius: 14, overflow: 'hidden', backgroundColor: '#000000' }, ACROSS]}>
      <Press disabled={!s.story} label={[s.tag, s.title, s.text].filter(Boolean).join(': ')} hit={0} onPress={() => { tick(); if (s.story) onStory(s.story.id); }} style={{ width, height }}>
        <Scene key={s.key} slide={s} width={width} height={height} bottom={-8} side={16} ms={time(s)} still={still || !run} />
      </Press>
      <View pointerEvents="box-none" style={{ position: 'absolute', top: 11, left: 12, right: 12, gap: 9 }}>
        <View style={{ flexDirection: 'row', gap: 4 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {slides.map((x, n) => <Bar key={x.key} state={n < i ? 'done' : n === i ? 'now' : 'next'} p={p} color="#FFFFFF" />)}
        </View>
        <View pointerEvents="box-none" style={{ flexDirection: 'row', gap: 8, justifyContent: 'flex-end' }}>
          {round(on ? 'Pause' : 'Play', on ? 'pause' : 'play', () => setOn(!on))}
          {round('Show it on the whole screen', 'maximize-2', () => useStore.getState().set({ reel: kind, reelAt: s.key }))}
        </View>
      </View>
    </View>
  );
}

function Bar({ state, p, color }: { state: 'done' | 'now' | 'next'; p: { value: number }; color: string }) {
  const w = useAnimatedStyle(() => ({ width: `${(state === 'done' ? 1 : state === 'now' ? p.value : 0) * 100}%` }));
  return <View style={{ flex: 1, height: 3.5, borderRadius: 2, overflow: 'hidden', backgroundColor: color === '#FFFFFF' ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.2)' }}><Animated.View style={[{ height: '100%', backgroundColor: color }, w]} /></View>;
}

/** A picture that fills the screen and moves very slowly, with the words on it. */
/** A part about deaths or war stands still. */
function Scene(p: React.ComponentProps<typeof Part>) {
  const grave = !!p.slide.story && isGrave(p.slide.story);
  return <Calm.Provider value={grave}><Part {...p} still={p.still || grave} /></Calm.Provider>;
}
function Part({ slide: s, width, height, bottom, ms, still, side = 22 }: { slide: Slide; width: number; height: number; bottom: number; ms: number; still: boolean; side?: number }) {
  const { k } = useTheme();
  const pictures = useStore((x) => x.settings.pictures);
  const [tried, setTried] = useState(0);
  const pic = pictures ? s.story?.picture : undefined, uri = [pic?.url, pic?.back].filter(Boolean)[tried] as string | undefined;
  const z = useSharedValue(1);
  useEffect(() => { if (!still) z.value = withTiming(1.09, { duration: ms + 600, easing: Easing.linear }); }, []);
  const zoom = useAnimatedStyle(() => ({ transform: [{ scale: z.value }] }));
  // One day alone has the whole width for its words. Several days stand beside their dates.
  const room = width - 2 * side, steps = s.steps ?? [], tall = steps.length > 0, one = steps.length === 1, wide = one ? room : room - 86, high = (x: number) => steps.reduce((n, t) => n + lines(t.text, x * k, wide, 'medium') * x * 1.38 * k + 12, one ? 32 : 0);
  // A picture is wide and a phone is high, so the picture keeps the upper part and the words get the rest.
  const size = fit([31, 29, 27, 25, 23, 21, 19, 17, 15, 13.5], (x) => lines(s.text || ' ', x * k, room, 'bold', true) * x * 1.24 * k, height * (s.title ? 0.27 : 0.32));
  const small = fit([18, 17, 16, 15, 14, 13], high, height * (one ? 0.36 : 0.44));
  // A long headline gets smaller letters, so that it never runs over the top.
  const big = tall ? fit([33, 30, 27, 24, 22, 20, 18], (x) => lines(s.title ?? '', x * k, room, 'extra', true) * x * 1.12 * k, height * 0.27) : 40;
  // The picture reaches down to where the words begin.
  const words = high(small) + lines(s.title ?? '', big * k, room, 'extra', true) * big * 1.12 * k + 74 + bottom;
  const box = Math.round(tall ? Math.max(height * 0.3, Math.min(height * 0.62, height - words + 34)) : height * 0.68);
  return (
    <View style={StyleSheet.absoluteFill}>
      <View style={{ height: box, overflow: 'hidden', backgroundColor: s.color }}>
        <Animated.View style={[{ width, height: box }, zoom]}>
          {s.all ? <Mosaic list={s.all} width={width} height={box} /> : uri ? <Image source={from(uri)} style={{ width, height: box }} contentFit="cover" contentPosition={focus(pic?.focusY)} onError={() => setTried((n) => n + 1)} accessibilityLabel={pic?.caption} /> : s.story ? <StoryArt story={s.story} width={width} height={box} /> : null}
        </Animated.View>
        <Svg width={width} height={box} style={StyleSheet.absoluteFill}>
          <Defs>
            <LinearGradient id="up" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#000000" stopOpacity={0.62} /><Stop offset="0.24" stopColor="#000000" stopOpacity={0} /><Stop offset="0.52" stopColor="#000000" stopOpacity={0} /><Stop offset="1" stopColor="#000000" stopOpacity={1} /></LinearGradient>
          </Defs>
          <Rect width={width} height={box} fill="url(#up)" />
        </Svg>
      </View>
      <View style={{ position: 'absolute', left: side, right: side, bottom: bottom + 26, gap: 12 }}>
        <Rise>
          {s.title ? <Txt size={big} lh={tall ? big * 1.12 : 43} font="extra" tight color="#FFFFFF" accessibilityRole="header">{s.title}</Txt> : s.tag ? <Swatch color={s.color} size={17} font="extra">{s.tag}</Swatch> : null}
        </Rise>
        {s.text ? <Rise after={140}><Marked text={s.text} keyline={s.keyline} marker={s.color} size={s.title ? Math.min(size, 23) : size} lh={(s.title ? Math.min(size, 23) : size) * 1.24} font={s.title ? 'medium' : 'bold'} tight={!s.title} color="#FFFFFF" /></Rise> : null}
        {steps.map((t, i) => (
          <Rise key={i} after={220 + i * 520}>
            <View style={{ flexDirection: one ? 'column' : 'row', gap: one ? 6 : 12 }}>
              <View style={{ width: one ? undefined : 74 }}><Swatch color={s.color} size={13.5} font="extra">{shortDay(Date.parse(t.date))}</Swatch></View>
              <Txt size={small} lh={small * 1.38} font="medium" color="#FFFFFF" style={one ? undefined : { flex: 1 }}>{t.text}</Txt>
            </View>
          </Rise>
        ))}
        {uri && pic ? <Txt size={11.5} lh={15} color="#FFFFFF" numberOfLines={2} style={{ opacity: 0.72 }}>{[pic.caption, pic.credit, pic.license].filter(Boolean).join(', ')}</Txt> : null}
      </View>
    </View>
  );
}

/** Pictures of several stories side by side. */
export function Mosaic({ list, width, height, rows: want = 3 }: { list: Story[]; width: number; height: number; rows?: number }) {
  // High on a full screen, wide on a card.
  const across = want === 3 ? 2 : 3, six = [...list.filter((s) => s.picture), ...list.filter((s) => !s.picture)].slice(0, want * across), rows = Math.max(1, Math.ceil(six.length / across));
  const w = (width - (across - 1) * 4) / across - 0.01, h = (height - (rows - 1) * 4) / rows;
  return (
    <View style={{ width, height, flexDirection: 'row', flexWrap: 'wrap', gap: 4, backgroundColor: '#000000' }}>
      {six.map((s) => <Photo key={s.id} story={s} width={w} height={h} />)}
    </View>
  );
}

/** A number as large as the screen allows. */
function Poster({ slide: s, width, top, height, still }: { slide: Slide; width: number; top: number; height: number; still: boolean }) {
  const { k } = useTheme();
  const room = width - 44, n = s.number!, direct = useStore((x) => x.edition?.mode === 'direct');
  const size = fit([190, 170, 150, 132, 118, 104, 92, 80, 70, 60, 50], (x) => textWidth(n.value, x * k, 'extra', true), room - 4);
  const art = Math.min(300, height * 0.42);
  return (
    <View style={[StyleSheet.absoluteFill, { paddingTop: top, justifyContent: 'space-between' }]}>
      {s.story ? <Rise><StoryArt story={s.story} width={width} height={art} /></Rise> : <View />}
      <View style={{ paddingHorizontal: 22, paddingBottom: 54 }}>
        <Rise after={160}><Txt size={size} lh={size * 1.2} font="extra" tight color="#000000" numberOfLines={1} style={{ marginVertical: -size * 0.08 }}>{n.value}</Txt></Rise>
        <Rise after={320}><Txt size={26} lh={34} font="semi" color="#000000">{n.label}</Txt></Rise>
        {direct && s.story && !s.story.headline.startsWith(n.label) ? <Rise after={420}><Txt size={18} lh={25} font="medium" color="#000000" style={{ opacity: 0.75, paddingTop: 10 }}>{s.story.headline}</Txt></Rise> : null}
      </View>
    </View>
  );
}

function End({ kind, onAgain, onClose, top }: { kind: 'day' | 'week'; onAgain: () => void; onClose: () => void; top: number }) {
  const { edition, read, set } = useStore();
  const all = edition?.stories ?? [], done = all.filter((s) => markOf(s, read) === 'read').length, left = all.length - done;
  const line = !left ? 'You have read every story. Well done.' : done ? `You have read ${done} of ${all.length} stories.` : `${all.length} stories are waiting for you.`;
  const B = ({ children, onPress, dark }: { children: string; onPress: () => void; dark?: boolean }) => (
    <Press label={children} onPress={() => { tick(); onPress(); }} style={{ minHeight: 56, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: dark ? '#000000' : 'transparent', borderWidth: 2, borderColor: '#000000' }}><Txt size={17.5} lh={23} font="bold" color={dark ? '#FFFFFF' : '#000000'}>{children}</Txt></Press>
  );
  return (
    <View style={[StyleSheet.absoluteFill, { paddingTop: top, paddingHorizontal: 22, paddingBottom: 40, justifyContent: 'space-between' }]} pointerEvents="box-none">
      <View style={{ gap: 14, paddingTop: 24 }}>
        <Txt size={54} lh={55} font="extra" tight color="#000000" accessibilityRole="header">{kind === 'day' ? `That was ${weekday(now())}.` : 'That was the week.'}</Txt>
        <Txt size={21} lh={29} font="medium" color="#000000">{line}</Txt>
        <View style={{ flexDirection: 'row', gap: 3 }} accessibilityElementsHidden>{all.map((s, i) => <View key={s.id} style={{ flex: 1, height: 22, backgroundColor: i < done ? '#000000' : 'rgba(0,0,0,0.18)' }} />)}</View>
      </View>
      <View style={{ gap: 10 }}>
        {left ? <B dark onPress={() => { onClose(); set(done ? { tab: 'today', visit: [], unread: true } : { tab: 'today', visit: undefined, unread: false }); }}>{done ? 'Read what you missed' : 'Start reading'}</B> : null}
        <B onPress={onAgain}>Play it again</B>
        <B onPress={onClose}>Close</B>
      </View>
    </View>
  );
}
