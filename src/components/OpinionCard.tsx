import React, { memo, useEffect, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { fit, lines, textWidth } from '../lib/fit';
import { countryName } from '../lib/geo';
import { shareItem } from '../lib/links';
import { DRAWINGS, guessScene } from '../lib/scenes';
import { ago } from '../lib/time';
import { markOf, useStore } from '../store';
import { MARKER, useTheme } from '../theme';
import type { Opinion } from '../types';
import { Rise } from './Rise';
import { MAX_WIDTH } from './Sheet';
import { Drawing, paler } from './StoryArt';
import { ReadMark } from './StoryCard';
import { Icon, Marked, Press, Swatch, tick, Txt } from './ui';

const SIDE = 22, HEAD = 66, FOOT = 64;
export const sceneFor = (x: { scene?: Opinion['scene']; topic: Opinion['topic'] }, title: string, body: string) => (x.scene && DRAWINGS[x.scene] ? x.scene : guessScene(title, body, x.topic));

/** Someone's view. The serif typeface and a drawing in one colour show that it is no news. Editorials stand on paper, because black on white reads best. */
export const OpinionCard = memo(function OpinionCard({ item, active, height }: { item: Opinion; active: boolean; height: number }) {
  const { c, k } = useTheme();
  const full = Math.min(useWindowDimensions().width, MAX_WIDTH), width = full - 2 * SIDE;
  const mark = useStore((s) => markOf(item, s.read));
  const saved = useStore((s) => s.saved.some((x) => x.id === item.id));
  const { markRead, toggleSaved } = useStore.getState();
  const [art, setArt] = useState(0);
  useEffect(() => {
    if (!active) return;
    const t = setTimeout(() => markRead(item.id), 3000);
    return () => clearTimeout(t);
  }, [active, item.id]);
  const mag = item.kind === 'Magazine';
  const bg = mag ? MARKER[item.topic] : c.bg, fg = mag ? '#000000' : c.ink, soft = mag ? '#2B2B2B' : c.soft, field = mag ? bg : c.field;
  const word = item.words[0], point = item.points[0];
  // What stands under the view: the answer of someone else, or else a fact or a word that helps.
  const foot = item.other?.text ?? point ?? word?.meaning;
  const text = (x: number) => lines(item.headline, x * 1.72 * k, width, 'serifMedium', true) * x * 1.88 * k + lines(item.summary, x * k, width, 'serif') * x * 1.42 * k + 40;
  const under = (x: number) => (foot ? lines(foot, x * k, width - 32, 'semi') * x * 1.36 * k + x * 1.4 * k + 38 + (item.other ? x * 1.5 * k + 10 : 0) : 0);
  const sizes = [20.5, 19.5, 18.5, 17.5, 16.5, 15.5, 14.5, 13.5, 12.5, 11.8], room = height - HEAD - FOOT;
  // The drawing gives way first. On very short screens the note below goes too, so the view itself always fits.
  const small = (x: number) => Math.max(13, Math.min(16.5, x * 0.9));
  const plans: [number, boolean][] = [[Math.max(118, height * 0.24), true], [Math.max(84, height * 0.15), true], [0, true], [0, false]];
  let size = 11.8, note = false;
  for (const [picture, withNote] of plans) {
    const rest = (s: number) => picture + (withNote ? under(small(s)) : item.other ? 38 : 0);
    const x = fit(sizes, (s) => text(s) + rest(s), room);
    if (text(x) + rest(x) <= room && x >= (picture ? 15.5 : 12.5)) { size = x; note = withNote; break; }
  }
  const b = size, n = small(b), answer = !!item.other && note;
  return (
    <View style={{ height, backgroundColor: bg }}>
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
        <Marked text={item.summary} keyline={item.keyline} marker={mag ? '#FFFFFF' : MARKER.world} size={b} lh={b * 1.42} font="serif" color={fg} />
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
        <View style={{ marginHorizontal: SIDE - 6, backgroundColor: mag ? paler(bg) : c.surface, borderRadius: 14, paddingHorizontal: 17, paddingTop: 12, paddingBottom: 14, gap: 4 }}>
          {point ? <Txt size={n * 0.9} lh={n * 1.4} font="extra" color={fg}>Good to know</Txt> : <Swatch color={mag ? '#FFFFFF' : MARKER.world} size={n} font="extra">{word.term}</Swatch>}
          <Txt size={n} lh={n * 1.36} font="medium" color={fg}>{foot}</Txt>
        </View>
      ) : item.other ? (
        <Press href={item.other.url} label={`The other side: read ${item.other.outlet}`} style={{ height: 38, marginHorizontal: SIDE, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Txt size={14.5} lh={20} font="bold" color={fg} numberOfLines={1} style={{ textDecorationLine: 'underline', flexShrink: 1 }}>The other side: {item.other.outlet}</Txt>
          <Icon name="external-link" size={14} color={fg} />
        </Press>
      ) : null}
      <View style={{ height: FOOT, flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: SIDE }}>
        <Press href={item.url} onPress={() => markRead(item.id)} label={`Read it at ${item.outlet}`} style={{ backgroundColor: fg, borderRadius: 8, height: 42, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 }}>
          <Txt size={15} lh={20} font="bold" color={bg} numberOfLines={1}>Read it in full</Txt>
          <Icon name="external-link" size={16} color={bg} />
        </Press>
        <View style={{ flex: 1 }} />
        <Press label={saved ? 'Remove from saved' : 'Save'} selected={saved} onPress={() => { tick(); toggleSaved(item); }} style={btn}><Icon name="bookmark" color={fg} fill={saved ? fg : 'none'} /></Press>
        <Press label="Share" onPress={() => void shareItem(item)} style={btn}><Icon name="share-2" size={21} color={fg} /></Press>
      </View>
    </View>
  );
});
const btn = { width: 42, height: 46, alignItems: 'center', justifyContent: 'center' } as const;
