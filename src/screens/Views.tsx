import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChooseViews } from '../components/ChooseViews';
import { Deck, DeckHandle } from '../components/Deck';
import { Edge } from '../components/Edge';
import { DotMap, QUIET } from '../components/DotMap';
import { Me } from '../components/Me';
import { Safe } from '../components/Safe';
import { OpinionCard } from '../components/OpinionCard';
import { MAX_WIDTH, Sheet, useLow } from '../components/Sheet';
import { Drawing } from '../components/StoryArt';
import { Button, Icon, IconName, Line1, Press, tick, TopicTag, Txt } from '../components/ui';
import { said, tr } from '../lib/lang';
import { fit, textWidth } from '../lib/fit';
import { countryName } from '../lib/geo';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from '../lib/move';
import { DRAWINGS, matchScene } from '../lib/scenes';
import { ago } from '../lib/time';
import { editionKey, piecesOf, useStore, viewName, ViewPart, viewsFor } from '../store';
import { MARKER, useTheme } from '../theme';
import type { FactCheck, Opinion } from '../types';

export function Switch2<T extends string>({ value, options, onPick, fg, bg }: { value: T; options: { key: T; name: string }[]; onPick: (k: T) => void; fg: string; bg: string }) {
  // As large as all the names allow beside the round button. Only very long names still slide sideways.
  const room = Math.min(useWindowDimensions().width, MAX_WIDTH) - 22 - 11 - 42 - 8, k = useTheme().k, gap = options.length > 2 ? 14 : 20;
  const wide = (list: { name: string }[], x: number) => list.reduce((w, o) => w + textWidth(o.name, x * Math.min(k, 1.05), 'extra', true), 0) + gap * (list.length - 1);
  const shown = wide(options, 14) > room ? options.map((o) => (o.name === 'Editorials' ? { ...o, name: 'Opinion' } : o)) : options;
  const size = fit(options.length > 2 ? [18, 17, 16, 15, 14, 13, 12] : [21, 19, 17, 15], (x) => wide(shown, x), room);
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityRole="tablist" style={{ flexGrow: 0 }} contentContainerStyle={{ gap }}>
      {shown.map((o) => (
        <Press key={o.key} role="tab" selected={value === o.key} label={o.name} onPress={() => { tick(); onPick(o.key); }} style={{ paddingVertical: 8, borderBottomWidth: 4, borderBottomColor: value === o.key ? fg : bg }}>
          <Txt size={size} lh={26} font="extra" tight color={fg} maxFontSizeMultiplier={1.05} style={{ opacity: value === o.key ? 1 : 0.6 }}>{o.name}</Txt>
        </Press>
      ))}
    </ScrollView>
  );
}

/** Editorials and magazines: what people think, kept apart from what happened. */
export function Views({ visible }: { visible: boolean }) {
  const { c, dark } = useTheme();
  const inset = useSafeAreaInsets();
  const edition = useStore((s) => s.edition);
  const read = useStore((s) => s.read);
  const off = useStore((s) => s.outletsOff);
  const viewPicks = useStore((s) => s.viewPicks);
  const [part, setPart] = useState<ViewPart | 'facts'>('editorials');
  const [at, setAt] = useState(0);
  const [sheet, setSheet] = useState<'choose' | 'list' | null>(null);
  const deck = useRef<DeckHandle>(null);
  const mag = part === 'magazines', low = useLow();
  const facts = part === 'facts';
  const kind: ViewPart = mag ? 'magazines' : 'editorials', picks = viewPicks[kind];
  const list = useMemo(() => viewsFor(kind, picks, edition, off), [useStore(editionKey), kind, picks, off]);
  const more = useMemo(() => piecesOf(kind, edition, off).length - list.length, [list]);
  const name = viewName(kind, picks), done = list.filter((x) => read[x.id]).length;
  // Another choice is another deck, and that starts at the top.
  const key = `${kind} ${picks.join()}`;
  useEffect(() => setAt(0), [key]);
  // Somebody found a piece with the search. It may be outside the choice, then the choice makes room.
  const wish = useStore((s) => s.view);
  useEffect(() => {
    const o = wish ? edition?.opinions.find((x) => x.id === wish) : undefined, set = useStore.getState().set;
    if (!wish) return;
    if (!o) return set({ view: undefined });
    const home: ViewPart = o.kind === 'Magazine' ? 'magazines' : 'editorials';
    if (part !== home) return setPart(home);
    const i = list.findIndex((x) => x.id === wish);
    if (i < 0 && picks.join() !== `by:${o.outlet}`) return set({ viewPicks: { ...viewPicks, [home]: [`by:${o.outlet}`] } });
    set({ view: undefined });
    if (i >= 0) setTimeout(() => deck.current?.goTo(i, false), 80);
  }, [wish, part, list]);
  const all = () => useStore.getState().set({ viewPicks: { ...viewPicks, [kind]: [] } });
  const bg = facts ? MARKER.sport : mag && list[at] ? MARKER[list[at].topic] : mag ? MARKER.world : c.view;
  const fg = facts || mag ? '#000000' : c.ink;
  const cards: (Opinion | { id: string; end: true })[] = [...list, { id: 'end', end: true }];
  return (
    <View style={{ flex: 1, backgroundColor: bg, paddingTop: inset.top }}>
      <StatusBar style={mag || facts || !dark ? 'dark' : 'light'} />
      <View style={{ height: 56, paddingLeft: 22, paddingRight: 11, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <View style={{ flex: 1 }}><Switch2 value={part} fg={fg} bg="transparent" onPick={(p) => { setPart(p); setAt(0); }} options={[{ key: 'editorials', name: 'Editorials' }, { key: 'magazines', name: 'Magazines' }, { key: 'facts', name: 'Fact checks' }]} /></View>
        <Me color={fg} />
      </View>
      {facts ? <><Facts /><Edge page /></> : null}
      {facts || low ? null : <View style={{ height: 44, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 22, paddingBottom: 6 }}>
        <Press label={`Showing ${name}. Choose topics, places and publications`} onPress={() => { tick(); setSheet('choose'); }} style={{ height: 36, borderRadius: 18, paddingLeft: 15, paddingRight: 11, flexDirection: 'row', alignItems: 'center', gap: 5, flexShrink: 1, backgroundColor: mag ? 'rgba(0,0,0,0.12)' : c.onView }}>
          <Txt size={16} lh={21} font="bold" color={fg} numberOfLines={1} maxFontSizeMultiplier={1.05} style={{ flexShrink: 1 }}>{name}</Txt>
          <Icon name="chevron-down" size={18} weight={2.6} color={fg} />
        </Press>
        <View style={{ flex: 1 }} />
        {list.length ? <Press label={`${done} of ${list.length} read. See the list`} hit={8} onPress={() => { tick(); setSheet('list'); }} style={{ height: 36, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Txt size={14} lh={19} font="bold" color={fg} maxFontSizeMultiplier={1.05}>{`${done} of ${list.length} read`}</Txt>
          <Icon name="list" size={18} color={fg} />
        </Press> : null}
      </View>}
      {facts ? null : <View style={{ flexDirection: 'row', gap: list.length > 40 ? 2 : 3, paddingHorizontal: 22, height: 9 }}>
        {list.map((x, i) => <View key={x.id} style={{ flex: 1, height: 5, backgroundColor: fg, opacity: i === at ? 1 : read[x.id] ? 0.6 : 0.25 }} />)}
      </View>}
      {facts ? null : list.length ? (
        <Deck key={key} ref={deck} items={cards} onIndex={setAt} bg={bg} render={(x, i, active, h) => <Safe what="story" link={'end' in x ? undefined : x.url}>{'end' in x ? <ViewsEnd height={h} list={list} mag={mag} more={more} onChoose={() => setSheet('choose')} onSwap={() => { setPart(mag ? 'editorials' : 'magazines'); setAt(0); }} onFacts={() => { setPart('facts'); setAt(0); }} /> : <OpinionCard item={x} active={active && visible && !sheet} height={h} onNext={() => deck.current?.goTo(i + 1)} />}</Safe>} />
      ) : (
        <View style={{ flex: 1, padding: 28, justifyContent: 'center', gap: 12 }}>
          <Txt size={32} lh={36} font="serifMedium" color={fg}>{picks.length ? `Nothing from ${name} in this edition` : mag ? 'No magazine pieces in this edition' : 'No editorials in this edition'}</Txt>
          <Txt size={18} lh={26} color={fg}>New ones are added through the day.</Txt>
          {picks.length ? <Press onPress={all} label={mag ? 'Show all magazines' : 'Show all editorials'} style={{ minHeight: 48, borderRadius: 8, borderWidth: 2, borderColor: fg, alignItems: 'center', justifyContent: 'center' }}><Txt size={16} lh={21} font="bold" color={fg}>{mag ? 'Show all magazines' : 'Show all editorials'}</Txt></Press> : null}
        </View>
      )}
      <ChooseViews part={kind} open={sheet === 'choose'} onClose={() => setSheet(null)} />
      <Sheet open={sheet === 'list'} onClose={() => setSheet(null)} title={name} tall>
        {list.map((x, i) => <PieceRow key={x.id} x={x} read={!!read[x.id]} onPress={() => { setSheet(null); setTimeout(() => deck.current?.goTo(i, false), 200); }} />)}
      </Sheet>
    </View>
  );
}

/** One line in the list: who wrote it, and what about. */
function PieceRow({ x, read, onPress }: { x: Opinion; read: boolean; onPress: () => void }) {
  const { c } = useTheme();
  return (
    <>
      <Press onPress={onPress} label={said(`${x.outlet}: ${tr(x.headline)}`, read ? 'Read' : 'To read')} style={{ paddingVertical: 13, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <View style={{ flex: 1, gap: 6 }}>
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
            <TopicTag topic={x.topic} size={12.5} />
            <Txt size={13.5} lh={18} font="bold" color={c.soft} numberOfLines={1} style={{ flex: 1 }}>{x.outlet}</Txt>
            {read ? <Icon name="check" size={16} color={c.soft} weight={2.6} /> : <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: c.pen }} />}
          </View>
          <Txt size={18} lh={24} font="serifMedium" color={read ? c.soft : c.ink}>{x.headline}</Txt>
        </View>
      </Press>
      <Line1 />
    </>
  );
}

const VERDICT: Record<FactCheck['verdict'], { color: string; icon: IconName }> = {
  False: { color: MARKER.sport, icon: 'x' }, Faked: { color: MARKER.health, icon: 'x' }, 'Made with AI': { color: MARKER.culture, icon: 'x' },
  Misleading: { color: MARKER.business, icon: 'triangle-alert' }, 'No proof': { color: MARKER.world, icon: 'triangle-alert' }, True: { color: MARKER.climate, icon: 'check' },
};
/** What people share, and what fact-checkers in different countries found out. */
function Facts() {
  const { c } = useTheme();
  const list = useStore((s) => s.edition?.facts) ?? [];
  const win = useWindowDimensions(), width = Math.min(win.width, MAX_WIDTH) - 32;
  // How far down the reader has been. A stamp falls when its card comes into view.
  const [seen, setSeen] = useState(win.height * 0.8);
  return (
    <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={{ paddingBottom: 30 }} scrollEventThrottle={60} onScroll={(e) => { const y = e.nativeEvent.contentOffset.y + win.height * 0.8; if (y > seen + 40) setSeen(y); }}>
      <View style={{ paddingHorizontal: 22, paddingTop: 12, paddingBottom: 24, marginBottom: 18, gap: 8, backgroundColor: MARKER.sport }}>
        <Txt size={38} lh={41} font="extra" tight color="#000000" accessibilityRole="header">Real or not?</Txt>
        <Txt size={18} lh={26} font="medium" color="#000000">What people share online, checked by experts in several countries.</Txt>
      </View>
      <View style={{ paddingHorizontal: 16, gap: 16 }}>
        {list.map((f, i) => <Checked key={f.id} fact={f} width={width} n={i} seen={seen} />)}
        {list.length ? <BeforeYouShare /> : <Txt size={17} lh={25} color={c.soft} style={{ paddingHorizontal: 6 }}>No fact checks in this edition. New ones are added through the day.</Txt>}
      </View>
    </ScrollView>
  );
}

/** The verdict is a stamp across the picture, so nobody reads the claim without it. */
function Checked({ fact: f, width, n, seen }: { fact: FactCheck; width: number; n: number; seen: number }) {
  const { c, dark } = useTheme();
  const [top, setTop] = useState(Infinity);
  const { color, icon } = VERDICT[f.verdict];
  const height = Math.round(width * 0.38);
  return (
    <View onLayout={(e) => setTop(e.nativeEvent.layout.y)} style={{ borderRadius: 18, overflow: 'hidden', backgroundColor: c.surface }}>
      <View>
        <Drawing art={(f.scene && DRAWINGS[f.scene] ? f.scene : matchScene(f.claim, f.truth)) ?? 'phone'} marker={color} width={width} height={height} n={n} />
        <Stamp on={top + height + 90 < seen} turn={n % 2 ? 3 : -3}>
          <Icon name={icon} size={25} weight={4} color="#000000" />
          <Txt size={27} lh={34} font="extra" tight color="#000000">{f.verdict}</Txt>
        </Stamp>
      </View>
      <View style={{ paddingHorizontal: 18, paddingTop: 34, paddingBottom: 18, gap: 10 }}>
        <Txt size={22} lh={28} font="extra" tight accessibilityRole="header">{f.claim}</Txt>
        <Txt size={17} lh={25}>{f.truth}</Txt>
        <Press href={f.url} label={`See how ${f.outlet} checked it`} hit={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 7, alignSelf: 'flex-start', paddingTop: 2 }}>
          <Txt size={15.5} lh={21} font="bold" color={dark ? color : c.pen}>See how {f.outlet} checked it</Txt>
          <Icon name="external-link" size={15} color={dark ? color : c.pen} />
        </Press>
        <Txt size={13.5} lh={18} color={c.soft}>{[countryName(f.country), ago(f.publishedAt)].filter(Boolean).join(', ')}</Txt>
      </View>
    </View>
  );
}

/** It is there from the start, a little larger, and comes down on the card when you see it. */
function Stamp({ on, turn, children }: { on: boolean; turn: number; children: React.ReactNode }) {
  const still = useReducedMotion();
  const t = useSharedValue(still ? 1 : 0);
  useEffect(() => { if (on && !still) t.value = withDelay(160, withTiming(1, { duration: 210, easing: Easing.in(Easing.cubic) })); }, [on, still]);
  const fall = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn * (2.6 - 1.6 * t.value)}deg` }, { scale: 1.32 - 0.32 * t.value }] }));
  return (
    <Animated.View style={[{ position: 'absolute', left: 14, bottom: -17, transformOrigin: 'left center', flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#FFFFFF', borderWidth: 4, borderColor: '#000000', borderRadius: 9, paddingLeft: 9, paddingRight: 13, paddingVertical: 3 }, fall]}>{children}</Animated.View>
  );
}

const ASK = ['Who made this, and how do they know?', 'Do two news sites that you trust say the same?', 'Is the picture older than the story?'];
function BeforeYouShare() {
  return (
    <View style={{ borderRadius: 18, backgroundColor: '#000000', padding: 20, gap: 15 }}>
      <Txt size={27} lh={31} font="extra" tight color="#FFFFFF" accessibilityRole="header">Three questions before you share</Txt>
      {ASK.map((q, i) => (
        <View key={q} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: MARKER.world, alignItems: 'center', justifyContent: 'center' }}><Txt size={21} lh={26} font="extra" color="#000000">{i + 1}</Txt></View>
          <Txt size={18} lh={24} font="semi" color="#FFFFFF" style={{ flex: 1 }}>{q}</Txt>
        </View>
      ))}
    </View>
  );
}

/** The last card: where today's views came from, and the way to the other half. */
function ViewsEnd({ height, list, mag, more, onChoose, onSwap, onFacts }: { height: number; list: Opinion[]; mag: boolean; more: number; onChoose: () => void; onSwap: () => void; onFacts: () => void }) {
  const { k } = useTheme();
  const width = Math.min(useWindowDimensions().width, MAX_WIDTH);
  const places = [...new Set(list.map((o) => o.country).filter(Boolean))], short = height / k < 520;
  return (
    <View style={{ height, backgroundColor: MARKER.world, padding: 24, paddingBottom: 18, justifyContent: 'space-between' }}>
      <View style={{ gap: 14, paddingTop: short ? 0 : 12 }}>
        <Txt size={short ? 31 : 40} lh={short ? 34 : 43} font="serifMedium" tight color="#000000" accessibilityRole="header">{mag ? 'That is all from the magazines.' : 'You heard them. What do you think?'}</Txt>
        <Txt size={18} lh={26} font="medium" color="#000000">{mag ? 'Each piece is shortened to its main idea. The full version is always one tap away.' : `These ${list.length} views came from ${places.length === 1 ? 'one country' : `${places.length} countries`}. They belong to the writers, not to us.`}{more > 0 ? ` ${more} more ${more === 1 ? 'is' : 'are'} waiting under other topics and ${mag ? 'magazines' : 'newspapers'}.` : ''}</Txt>
      </View>
      {height / k > 560 ? <DotMap lit={places} width={width - 48} color="#000000" dim={QUIET} /> : null}
      <View style={{ gap: 10 }}>
        <Button kind="ink" onPress={onChoose}>{mag ? 'Choose topics and magazines' : 'Choose topics and newspapers'}</Button>
        <Button kind="line" onPress={onSwap}>{mag ? 'Go to the editorials' : 'Go to the magazines'}</Button>
        <Button kind="line" onPress={onFacts}>See the fact checks</Button>
      </View>
    </View>
  );
}
