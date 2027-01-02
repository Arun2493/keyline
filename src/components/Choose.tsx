import React, { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { fit, textWidth } from '../lib/fit';
import { tr } from '../lib/lang';
import { EVERYWHERE, inCountry, REGIONS } from '../lib/geo';
import { TOPICS } from '../lib/topics';
import { Choice, choiceName, deckFor, editionKey, flip, homeOf, useStore } from '../store';
import { GOOD, MARKER, REGION_COLOR, useTheme } from '../theme';
import type { Scene, Show, Topic } from '../types';
import { RegionMap } from './DotMap';
import { Sheet, useRoom } from './Sheet';
import { Drawing } from './StoryArt';
import { Where } from './Where';
import { Button, Icon, Option, Options, Press, tick, Toggle, Txt } from './ui';

export const ART: Record<Topic, Scene | Show> = { world: 'world', politics: 'government', lifestyle: 'food', business: 'market', tech: 'chip', science: 'space', health: 'health', climate: 'storm', sport: 'football', entertainment: 'film', culture: 'museum' };
export const GAP = 8;

/** What do you want to read? Any number of topics and places. A second tap takes one away again. */
export function Choose({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { c } = useTheme();
  const s = useStore(), home = homeOf(s);
  const [asking, setAsking] = useState(false);
  const [room, measure] = useRoom(), third = Math.floor((room - 2 * GAP) / 3);
  // The deck behind this sheet changes when the sheet closes, so every tap here is instant.
  const [picks, setPicks] = useState<Choice[]>(s.picks);
  const [unread, setUnread] = useState(s.unread);
  useEffect(() => { if (open) { setPicks(s.picks); setUnread(s.unread); } }, [open]);
  const counts = useMemo(() => {
    const n = (p: Choice[]) => (open && s.edition ? deckFor({ picks: p }, s.edition, s).length : undefined);
    return new Map<Choice | 'top', number | undefined>([['top', n([])], ...(['following', 'mine', 'near', 'good', ...TOPICS.map((t) => t.key), ...REGIONS.map((r) => `at:${r.key}`)] as Choice[]).map((p) => [p, n([p])] as const)]);
  }, [open, editionKey(s), s.mine.length, s.follows.join(), s.home, s.tracks.length, s.minutes]);
  const same = (a: Choice[], b: Choice[]) => [...a].sort().join() === [...b].sort().join();
  const leave = (show: boolean) => {
    if (show) s.set({ picks, unread, visit: undefined, tab: 'today' });
    else if (!same(picks, s.picks) || unread !== s.unread) s.set({ picks, unread, visit: undefined });
    onClose();
  };
  const n = open ? deckFor({ picks, unread }, s.edition, s).length : 0, top = !picks.length, here = picks.includes('near'), ink = top ? c.bg : c.ink;
  const one = (p: Choice) => <Option key={p} on={picks.includes(p)} count={counts.get(p)} onPress={() => setPicks((l) => flip(l, p))}>{choiceName(p)}</Option>;
  const head = (t: string) => <Txt size={19} lh={24} font="extra" tight accessibilityRole="header" style={{ paddingTop: 22, paddingBottom: 10 }}>{t}</Txt>;
  const tile = (p: Choice, color: string, width: number, art: React.ReactNode) => <Tile key={p} name={choiceName(p)} count={counts.get(p)} on={picks.includes(p)} color={color} width={width} onPress={() => setPicks((l) => flip(l, p))}>{art}</Tile>;
  return (
    <Sheet open={open} onClose={() => leave(false)} title="What do you want to read?"
      footer={<Button onPress={() => leave(true)}>{n ? `Show ${n} ${n === 1 ? 'story' : 'stories'}` : 'Save my choice'}</Button>}>
      <Txt size={16} lh={23} color={c.soft} style={{ paddingBottom: 14 }}>Tap as many as you like. Tap again to undo.</Txt>
      <Press role="checkbox" selected={top} label={`Top stories, ${counts.get('top') ?? 0} stories`} onPress={() => { tick(); setPicks([]); }}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 13, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, backgroundColor: top ? c.pen : c.surface }}>
        <Sign on={top} color={ink} back={top ? c.pen : c.surface} />
        <View style={{ flex: 1 }}>
          <Txt size={18} lh={23} font="extra" tight color={ink}>Top stories</Txt>
          <Txt size={14.5} lh={20} font="medium" color={ink} style={{ opacity: 0.85 }}>{counts.get('top') ? `The ${counts.get('top')} most important from everywhere` : ' '}</Txt>
        </View>
      </Press>
      {s.edition?.good?.length ? (
        <Press role="checkbox" selected={picks.includes('good')} label={`Good news, ${counts.get('good') ?? 0} stories`} onPress={() => { tick(); setPicks((l) => flip(l, 'good')); }}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 13, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, marginTop: GAP, backgroundColor: picks.includes('good') ? c.ink : GOOD }}>
          <Icon name="smile" size={27} color={picks.includes('good') ? c.bg : '#000000'} />
          <View style={{ flex: 1 }}>
            <Txt size={18} lh={23} font="extra" tight color={picks.includes('good') ? c.bg : '#000000'}>Good news</Txt>
            <Txt size={14.5} lh={20} font="medium" color={picks.includes('good') ? c.bg : '#000000'}>{counts.get('good') ?? 0} {counts.get('good') === 1 ? 'story' : 'stories'}</Txt>
          </View>
          <Sign on={picks.includes('good')} color={picks.includes('good') ? c.bg : '#000000'} back={c.ink} />
        </Press>
      ) : null}
      {s.follows.length || s.tracks.length || s.mySources.length ? <View style={{ paddingTop: 10 }}><Options>{s.follows.length || s.tracks.length ? one('following') : null}{s.mySources.length ? one('mine') : null}</Options></View> : null}
      {head('Topics')}
      <View onLayout={measure} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: GAP }}>
        {TOPICS.map((t) => tile(t.key, MARKER[t.key], third, <Drawing art={ART[t.key]} marker={MARKER[t.key]} width={third} height={PIC} />))}
      </View>
      {head('Places')}
      <Press role="checkbox" selected={here} label={home ? `Near you, ${counts.get('near') ?? 0} stories` : 'Near you. Set your place'} onPress={() => { tick(); if (home) setPicks((l) => flip(l, 'near')); else setAsking(true); }}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 13, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, marginBottom: GAP, backgroundColor: here ? c.pen : c.surface }}>
        {home ? <Sign on={here} color={here ? c.bg : c.ink} back={here ? c.pen : c.surface} /> : <Icon name="map-pin" size={27} />}
        <View style={{ flex: 1 }}>
          <Txt size={18} lh={23} font="extra" tight color={here ? c.bg : c.ink}>Near you</Txt>
          <Txt size={14.5} lh={20} font="medium" color={here ? c.bg : c.ink} style={{ opacity: 0.85 }}>{home ? `${counts.get('near') ?? 0} ${counts.get('near') === 1 ? 'story' : 'stories'} about ${inCountry(home.country)}` : 'Tell the app where you are'}</Txt>
        </View>
        {home ? null : <Icon name="chevron-right" size={19} />}
      </Press>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: GAP }}>
        {REGIONS.map((r, i) => {
          // The last one has the longest name, so it gets a row of its own.
          const width = i === REGIONS.length - 1 && i % 3 === 0 ? room : third;
          return tile(`at:${r.key}`, REGION_COLOR[r.key], width, <View style={{ height: PIC, alignItems: 'center', justifyContent: 'center' }}><RegionMap region={r.key} lit={EVERYWHERE} width={width - 26} height={PIC - 10} middle /></View>);
        })}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingTop: 24 }}>
        <Txt size={17} lh={23} font="bold" style={{ flex: 1 }}>Only what I have not read</Txt>
        <Toggle on={unread} onPress={() => setUnread(!unread)} label="Only what I have not read" />
      </View>
      <Where open={asking} onClose={() => setAsking(false)} />
    </Sheet>
  );
}

export const PIC = 66;
const STORIES = ['story', 'stories'] as const;
/** One choice with its picture. A choice that is on turns its name around and has a tick. */
export function Tile({ name, count, bare, on, color, width, onPress, children, unit = STORIES }: { name: string; count?: number; /** No number of stories, not even for those who listen. */ bare?: boolean; on: boolean; color: string; width: number; onPress: () => void; children: React.ReactNode; unit?: readonly [string, string] }) {
  const { c, k } = useTheme();
  // The heavy letters of Indian scripts are wider than the average that we reckon with.
  const size = fit([16, 15, 14, 13, 12, 11], (x) => textWidth(name, x * k, 'extra', true) * (/[\u0900-\u0DFF]/.test(tr(name)) ? 1.2 : 1), width - 20);
  return (
    <Press role="checkbox" selected={on} label={bare ? name : `${name}, ${count ?? 0} ${unit[count === 1 ? 0 : 1]}`} hit={3} onPress={() => { tick(); onPress(); }}
      style={{ width, borderRadius: 13, overflow: 'hidden', backgroundColor: color }}>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">{children}</View>
      <View style={{ paddingHorizontal: 10, paddingTop: 6, paddingBottom: 9, backgroundColor: on ? c.ink : color }}>
        <Txt size={size} lh={21} font="extra" tight color={on ? c.bg : '#000000'} numberOfLines={1}>{name}</Txt>
        {count === undefined ? null : <Txt size={13} lh={17} font="medium" color={on ? c.bg : '#000000'}>{count} {unit[count === 1 ? 0 : 1]}</Txt>}
      </View>
      {on ? <View style={{ position: 'absolute', top: 7, right: 7 }}><Sign on color={c.ink} back={c.bg} /></View> : null}
    </Press>
  );
}

/** A plus before, a tick after. */
export function Sign({ on, color, back }: { on: boolean; color: string; back: string }) {
  return (
    <View style={{ width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? color : 'transparent', borderWidth: on ? 0 : 2, borderColor: color }}>
      <Icon name={on ? 'check' : 'plus'} size={17} weight={on ? 3.8 : 2.8} color={on ? back : color} />
    </View>
  );
}
