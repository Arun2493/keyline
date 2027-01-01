import React, { memo, useEffect, useRef, useState } from 'react';
import { Platform, ScrollView, useWindowDimensions, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { fit, lines, textWidth } from '../lib/fit';
import { countryName } from '../lib/geo';
import { tr } from '../lib/lang';
import { shareItem } from '../lib/links';
import { isPaid } from '../lib/paid';
import { DRAWINGS, guessScene } from '../lib/scenes';
import { cleanStart, pointIn, without } from '../lib/takeaway';
import { shorten } from '../lib/text';
import { ago } from '../lib/time';
import { markOf, useStore } from '../store';
import { MARKER, useTheme } from '../theme';
import type { Opinion } from '../types';
import { Behind, hasBehind } from './Behind';
import { Rise } from './Rise';
import { MAX_WIDTH } from './Sheet';
import { Drawing, paler } from './StoryArt';
import { ReadMark } from './StoryCard';
import { ACROSS, along, Icon, Press, Swatch, tick, Txt } from './ui';

const SIDE = 22, HEAD = 66, FOOT = 64;
export const sceneFor = (x: { scene?: Opinion['scene']; topic: Opinion['topic'] }, title: string, body: string) => (x.scene && DRAWINGS[x.scene] ? x.scene : guessScene(title, body, x.topic));

/** Someone's view. The serif typeface and a drawing in one colour show that it is no news. Editorials stand on light blue paper with black letters. */
export const OpinionCard = memo(function OpinionCard({ item, active, height, onNext }: { item: Opinion; active: boolean; height: number; onNext?: () => void }) {
  const { c, k } = useTheme();
  const full = Math.min(useWindowDimensions().width, MAX_WIDTH), width = full - 2 * SIDE;
  const mark = useStore((s) => markOf(item, s.read));
  const saved = useStore((s) => s.saved.some((x) => x.id === item.id));
  const { markRead, toggleSaved } = useStore.getState();
  const [art, setArt] = useState(0), [panel, setPanel] = useState(0);
  const pager = useRef<React.ComponentRef<typeof ScrollView>>(null), more = hasBehind(item);
  useEffect(() => {
    if (!active) return;
    const t = setTimeout(() => markRead(item.id), 3000);
    return () => clearTimeout(t);
  }, [active, item.id]);
  const mag = item.kind === 'Magazine';
  const bg = mag ? MARKER[item.topic] : c.view, fg = mag ? '#000000' : c.ink, soft = mag ? '#2B2B2B' : c.softView, field = mag ? bg : c.field;
  const word = item.words[0], point = item.points[0];
  // What stands under the view: the answer of someone else, or else a fact or a word that helps.
  // Most readers cannot open the article of a magazine, so its background comes before that.
  const about = item.known?.context?.[0], report = item.reads?.find((r) => r.text);
  const foot = item.other?.text ?? about?.text ?? report?.text ?? point ?? word?.meaning;
  // The one thing to remember stands right under the headline. A sentence of the piece itself stands in quotation marks.
  const main = item.takeaway ?? cleanStart(pointIn(item.summary, item.headline)), say = item.quoted ? `“${tr(main)}”` : main;
  const whole = without(item.summary, main), brief = shorten(whole, 26);
  const text = (x: number, body: string) => lines(item.headline, x * 1.72 * k, width, 'serifMedium', true) * x * 1.88 * k + (main ? lines(say, x * 1.04 * k, width - 34, 'semi') * x * 1.42 * k + x * 1.36 * k + 36 : 0) + (body ? lines(body, x * k, width, 'serif') * x * 1.42 * k + 10 : 0) + 30;
  const under = (x: number) => (foot ? lines(foot, x * k, width - 32, 'semi') * x * 1.36 * k + x * 1.4 * k + 38 + (item.other ? x * 1.5 * k + 10 : 0) : 0);
  const sizes = [20.5, 19.5, 18.5, 17.5, 16.5, 15.5, 14.5, 13.5, 12.5, 11.8], room = height - HEAD - FOOT;
  // The drawing gives way first. On very short screens the note below goes too, so the view itself always fits.
  const small = (x: number) => Math.max(13, Math.min(16.5, x * 0.9));
  const plans: [number, boolean, string, number][] = [[Math.max(118, height * 0.22), true, whole, 16.5], [Math.max(84, height * 0.13), true, whole, 16], [Math.max(84, height * 0.13), true, brief, 15.5], [Math.max(84, height * 0.13), false, whole, 15.5], [0, true, brief, 15], [0, false, whole, 15], [0, false, brief, 13], [0, false, '', 11.8]];
  let size = 11.8, note = false, body = '';
  for (const [picture, withNote, words, least] of plans) {
    const rest = (s: number) => picture + (withNote ? under(small(s)) : item.other ? 38 : 0);
    const x = fit(sizes, (s) => text(s, words) + rest(s), room);
    if (text(x, words) + rest(x) <= room && x >= least) { size = x; note = withNote; body = words; break; }
  }
  const b = size, n = small(b), answer = !!item.other && note;
  const go = (i: number) => {
    pager.current?.scrollTo({ x: i * full, animated: true });
    if (Platform.OS === 'web') setPanel(i);
    if (i) markRead(item.id);
  };
  const view = (
    <View style={[{ width: full, height: height - FOOT }, along()]}>
      <View style={{ height: HEAD, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: SIDE, paddingTop: 6 }}>
        <View style={{ flex: 1 }}>
          <Txt size={fit([18, 17, 16, 15, 14, 13], (x) => textWidth(item.outlet, x * k, 'extra', true), width - 96 * k)} lh={24} font="extra" tight color={fg} numberOfLines={1}>{item.outlet}</Txt>
          <Txt size={14} lh={19} color={soft} numberOfLines={1}>{[item.kind, item.author === 'Editorial board' ? '' : item.author, item.country ? countryName(item.country) : '', item.author === 'Editorial board' || !item.author ? ago(item.publishedAt) : ''].filter(Boolean).join(', ')}</Txt>
        </View>
        <ReadMark id={item.id} mark={mark} on={fg} />
      </View>
      <View style={{ flex: 1, minHeight: 0, overflow: 'hidden', backgroundColor: art > 60 ? field : undefined }} onLayout={(e) => setArt(Math.floor(e.nativeEvent.layout.height))} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {art > 60 ? <Drawing art={sceneFor(item, item.headline, item.summary)} marker={field} width={full} height={art} chalk={!mag} /> : null}
      </View>
      <View style={{ paddingHorizontal: SIDE, paddingTop: 16, paddingBottom: 14, gap: 10 }}>
        <Txt size={b * 1.72} lh={b * 1.88} font="serifMedium" tight color={fg} accessibilityRole="header">{item.headline}</Txt>
        {main ? (
          <View style={{ backgroundColor: mag ? '#FFFFFF' : MARKER.world, borderRadius: 14, marginHorizontal: 6 - SIDE, paddingHorizontal: SIDE - 5, paddingTop: 10, paddingBottom: 13, marginVertical: 2 }}>
            <Txt size={b * 0.86} lh={b * 1.36} font="extra" color="#000000">{item.kind === 'Magazine' ? 'The big idea' : 'The argument'}</Txt>
            <Txt size={b * 1.04} lh={b * 1.42} font="semi" color="#000000" asIs={item.quoted}>{say}</Txt>
          </View>
        ) : null}
        {body ? <Txt size={b} lh={b * 1.42} font="serif" color={fg}>{body}</Txt> : null}
      </View>
      {answer ? (
        <Rise on={active} after={420} style={{ marginHorizontal: SIDE - 6, marginTop: 6 }}>
          <Svg width={28} height={14} viewBox="0 0 28 14" style={{ marginLeft: 22, marginBottom: -1 }}><Path d="M2 14L8 0L26 14Z" fill={mag ? '#FFFFFF' : MARKER.world} /></Svg>
          <View style={{ backgroundColor: mag ? '#FFFFFF' : MARKER.world, borderRadius: 18, paddingHorizontal: 17, paddingTop: 11, paddingBottom: 13 }}>
            <Txt size={n * 0.9} lh={n * 1.4} font="extra" color="#000000">The other side</Txt>
            <Txt size={n} lh={n * 1.36} font="semi" color="#000000">{item.other!.text}</Txt>
            <Press href={item.other!.url} hit={9} label={`Read ${item.other!.outlet}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingTop: 7, alignSelf: 'flex-start' }}>
              <Txt size={n * 0.96} lh={n * 1.4} font="extra" color="#000000" style={{ textDecorationLine: 'underline' }}>Read {item.other!.outlet}</Txt>
              <Icon name="external-link" size={14} color="#000000" weight={2.5} />
            </Press>
          </View>
        </Rise>
      ) : foot && note ? (
        <View style={{ marginHorizontal: SIDE - 6, backgroundColor: mag ? paler(bg) : c.onView, borderRadius: 14, paddingHorizontal: 17, paddingTop: 12, paddingBottom: 14, gap: 4 }}>
          {about || report || point ? <Txt size={n * 0.9} lh={n * 1.4} font="extra" color={fg}>{about ? 'What it is about' : report ? `${report.outlet} reports:` : 'Good to know'}</Txt> : <Swatch color={mag ? '#FFFFFF' : MARKER.world} size={n} font="extra">{word.term}</Swatch>}
          <Txt size={n} lh={n * 1.36} font="medium" color={fg}>{foot}</Txt>
        </View>
      ) : item.other ? (
        <Press href={item.other.url} label={`The other side: read ${item.other.outlet}`} style={{ height: 38, marginHorizontal: SIDE, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Txt size={14.5} lh={20} font="bold" color={fg} numberOfLines={1} style={{ textDecorationLine: 'underline', flexShrink: 1 }}>The other side: {item.other.outlet}</Txt>
          <Icon name="external-link" size={14} color={fg} />
        </Press>
      ) : null}
    </View>
  );
  const paid = isPaid(item.outlet);
  return (
    <View style={{ height, backgroundColor: bg }}>
      {more ? (
        <ScrollView ref={pager} horizontal pagingEnabled showsHorizontalScrollIndicator={false} scrollEventThrottle={32} style={[{ flex: 1 }, SIDEWAYS]}
          onScroll={(e) => { const i = Math.round(e.nativeEvent.contentOffset.x / full); if (i !== panel && (i === 0 || i === 1)) { setPanel(i); if (i) markRead(item.id); } }}>
          {view}
          <View style={[{ width: full, height: height - FOOT }, along()]}><Behind item={item} width={full} height={height - FOOT} bg={mag ? paler(bg) : c.view} chip={mag ? bg : MARKER.world} /></View>
        </ScrollView>
      ) : view}
      <View style={{ height: FOOT, flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: SIDE }}>
        {more ? (
          <Press label={panel ? 'Next' : 'Context'} onPress={() => { tick(); if (!panel) go(1); else if (onNext) onNext(); else go(0); }} style={{ backgroundColor: fg, borderRadius: 8, height: 42, paddingLeft: 16, paddingRight: 11, flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 }}>
            <Txt size={15} lh={20} font="bold" color={bg} numberOfLines={1}>{panel ? 'Next' : 'Context'}</Txt>
            <Icon name={panel ? 'chevron-down' : 'chevron-right'} size={19} color={bg} weight={2.4} />
          </Press>
        ) : (
          <Press href={item.url} onPress={() => markRead(item.id)} label={`Read it at ${item.outlet}`} style={{ backgroundColor: fg, borderRadius: 8, height: 42, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 }}>
            <Txt size={15} lh={20} font="bold" color={bg} numberOfLines={1}>Read it in full</Txt>
            <Icon name={paid ? 'lock' : 'external-link'} size={16} color={bg} />
          </Press>
        )}
        {more ? <View style={{ flexDirection: 'row', gap: 5, paddingLeft: 8 }} accessibilityLabel={tr(`Panel ${panel + 1} of 2`)}>{[0, 1].map((i) => <View key={i} style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: fg, opacity: i === panel ? 1 : 0.3 }} />)}</View> : null}
        <View style={{ flex: 1 }} />
        {more ? <Press href={item.url} onPress={() => markRead(item.id)} label={`Read it at ${item.outlet}`} style={btn}><Icon name={paid ? 'lock' : 'external-link'} size={20} color={fg} /></Press> : null}
        <Press label={saved ? 'Remove from saved' : 'Save'} selected={saved} onPress={() => { tick(); toggleSaved(item); }} style={btn}><Icon name="bookmark" color={fg} fill={saved ? fg : 'none'} /></Press>
        <Press label="Share" onPress={() => void shareItem(item)} style={btn}><Icon name="share-2" size={21} color={fg} /></Press>
      </View>
    </View>
  );
});
/** On the web, up and down belongs to the deck and only sideways to the panels. */
const SIDEWAYS = Platform.OS === 'web' ? ({ ...ACROSS, touchAction: 'pan-x', overscrollBehaviorX: 'contain' } as object) : ACROSS;
const btn = { width: 42, height: 46, alignItems: 'center', justifyContent: 'center' } as const;
