import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Deck } from '../components/Deck';
import { DotMap } from '../components/DotMap';
import { Me } from '../components/Me';
import { Safe } from '../components/Safe';
import { OpinionCard, sceneFor } from '../components/OpinionCard';
import { MAX_WIDTH } from '../components/Sheet';
import { Drawing } from '../components/StoryArt';
import { Button, Icon, IconName, Press, tick, Txt } from '../components/ui';
import { countryName } from '../lib/geo';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from '../lib/move';
import { ago } from '../lib/time';
import { useStore } from '../store';
import { MARKER, useTheme } from '../theme';
import type { FactCheck, Opinion } from '../types';

export function Switch2<T extends string>({ value, options, onPick, fg, bg }: { value: T; options: { key: T; name: string }[]; onPick: (k: T) => void; fg: string; bg: string }) {
  const many = options.length > 2, narrow = useWindowDimensions().width < 390;
  return (
    // Slides sideways on small phones and with large text.
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ gap: many ? (narrow ? 12 : 16) : 20 }}>
      {options.map((o) => (
        <Press key={o.key} role="tab" selected={value === o.key} label={o.name} onPress={() => { tick(); onPick(o.key); }} style={{ paddingVertical: 8, borderBottomWidth: 4, borderBottomColor: value === o.key ? fg : bg }}>
          <Txt size={many ? (narrow ? 16 : 18) : 21} lh={26} font="extra" tight color={fg} maxFontSizeMultiplier={1.05} style={{ opacity: value === o.key ? 1 : 0.6 }}>{o.name}</Txt>
        </Press>
      ))}
    </ScrollView>
  );
}

/** Editorials and magazines: what people think, kept apart from what happened. */
export function Views({ visible }: { visible: boolean }) {
  const { c } = useTheme();
  const inset = useSafeAreaInsets();
  const opinions = useStore((s) => s.edition?.opinions);
  const read = useStore((s) => s.read);
  const [part, setPart] = useState<'editorials' | 'magazines' | 'facts'>('editorials');
  const [at, setAt] = useState(0);
  const list = useMemo(() => (opinions ?? []).filter((o) => (o.kind === 'Magazine') === (part === 'magazines')), [opinions, part]);
  const mag = part === 'magazines';
  const facts = part === 'facts';
  const bg = facts ? MARKER.sport : mag && list[at] ? MARKER[list[at].topic] : mag ? MARKER.world : c.field;
  const fg = facts || mag ? '#000000' : c.onField;
  const cards: (Opinion | { id: string; end: true })[] = [...list, { id: 'end', end: true }];
  return (
    <View style={{ flex: 1, backgroundColor: bg, paddingTop: inset.top }}>
      <StatusBar style={mag || facts ? 'dark' : 'light'} />
      <View style={{ height: 56, paddingLeft: 22, paddingRight: 11, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <View style={{ flex: 1 }}><Switch2 value={part} fg={fg} bg="transparent" onPick={(p) => { setPart(p); setAt(0); }} options={[{ key: 'editorials', name: 'Editorials' }, { key: 'magazines', name: 'Magazines' }, { key: 'facts', name: 'Fact checks' }]} /></View>
        <Me color={fg} />
      </View>
      {facts ? <Facts /> : null}
      {facts ? null : <View style={{ flexDirection: 'row', gap: 3, paddingHorizontal: 22, height: 9 }}>
        {list.map((x, i) => <View key={x.id} style={{ flex: 1, height: 5, backgroundColor: fg, opacity: i === at ? 1 : read[x.id] ? 0.6 : 0.25 }} />)}
      </View>}
      {facts ? null : list.length ? (
        <Deck key={part} items={cards} onIndex={setAt} bg={bg} render={(x, _i, active, h) => <Safe what="story" link={'end' in x ? undefined : x.url}>{'end' in x ? <ViewsEnd height={h} list={list} mag={mag} onSwap={() => { setPart(mag ? 'editorials' : 'magazines'); setAt(0); }} onFacts={() => { setPart('facts'); setAt(0); }} /> : <OpinionCard item={x} active={active && visible} height={h} />}</Safe>} />
      ) : (
        <View style={{ flex: 1, padding: 28, justifyContent: 'center', gap: 12 }}>
          <Txt size={32} lh={36} font="serifMedium" color={fg}>{mag ? 'No magazine pieces in this edition' : 'No editorials in this edition'}</Txt>
          <Txt size={18} lh={26} color={fg}>New ones are added through the day.</Txt>
        </View>
      )}
    </View>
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
        <Drawing art={sceneFor(f, f.claim, f.truth)} marker={color} width={width} height={height} n={n} />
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
function ViewsEnd({ height, list, mag, onSwap, onFacts }: { height: number; list: Opinion[]; mag: boolean; onSwap: () => void; onFacts: () => void }) {
  const { k } = useTheme();
  const width = Math.min(useWindowDimensions().width, MAX_WIDTH);
  const places = [...new Set(list.map((o) => o.country).filter(Boolean))], short = height / k < 520;
  return (
    <View style={{ height, backgroundColor: MARKER.world, padding: 24, paddingBottom: 18, justifyContent: 'space-between' }}>
      <View style={{ gap: 14, paddingTop: short ? 0 : 12 }}>
        <Txt size={short ? 31 : 40} lh={short ? 34 : 43} font="serifMedium" tight color="#000000" accessibilityRole="header">{mag ? 'That is all from the magazines.' : 'You heard them. What do you think?'}</Txt>
        <Txt size={18} lh={26} font="medium" color="#000000">{mag ? 'Each piece is shortened to its main idea. The full version is always one tap away.' : `These ${list.length} views came from ${places.length === 1 ? 'one country' : `${places.length} countries`}. They belong to the writers, not to us.`}</Txt>
      </View>
      {height / k > 470 ? <DotMap lit={places} width={width - 48} color="#000000" dim="rgba(0,0,0,0.2)" /> : null}
      <View style={{ gap: 10 }}>
        <Button kind="ink" onPress={onSwap}>{mag ? 'Go to the editorials' : 'Go to the magazines'}</Button>
        <Button kind="line" onPress={onFacts}>See the fact checks</Button>
      </View>
    </View>
  );
}
