import React, { memo, useEffect, useRef, useState } from 'react';
import { Platform, ScrollView, useWindowDimensions, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { fit, lines, textWidth } from '../lib/fit';
import { countryName } from '../lib/geo';
import { tr } from '../lib/lang';
import { shareItem } from '../lib/links';
import { byState, ownerOf } from '../lib/owners';
import { isPaid } from '../lib/paid';
import { claimOf, cleanStart, partIn, pointIn, without } from '../lib/takeaway';
import { sentences, shorten } from '../lib/text';
import { ago } from '../lib/time';
import { markOf, useStore } from '../store';
import { MARKER, useTheme } from '../theme';
import { placesIn } from '../lib/geo';
import type { Opinion } from '../types';
import { Behind, hasBehind } from './Behind';
import { Rise } from './Rise';
import { Shrink } from './Shrink';
import { MAX_WIDTH } from './Sheet';
import { paler } from './StoryArt';
import { Out, ownerLine } from './Out';
import { ReadMark } from './StoryCard';
import { Framed, useAddress } from './StoryPicture';
import { ViewArt } from './ViewArt';
import { ACROSS, along, Icon, Press, Swatch, tick, Txt } from './ui';

const SIDE = 22, HEAD = 66, FOOT = 64;

/** What stands below a view: what could follow from it, what it is about, or what somebody else says. */
interface Note { key: string; title: string; text: string; /** In the author's own words. */ own?: boolean; by?: { name: string; url: string }; /** A hard word with its meaning. */ word?: boolean }
const notesOf = (o: Opinion, main: string): Note[] => {
  // A free paper may print the same article. Then its first lines say what stands above already.
  const again = (t: string) => sentences(t).some((x) => partIn(x, main) >= 0.6 || sentences(o.summary).some((y) => partIn(x, y) >= 0.7));
  // "The government has offered tax breaks": nobody knows which one, when the text stands alone.
  const lost = (t: string) => /^(?:the (?:government|country|president|prime minister|ministry|minister|capital|state|city|company|bill|law|court|party|group|report|study)|he|she|it|they|this|these|that)\b/i.test(t) && !placesIn(t).length;
  const about = o.known?.context?.[0], report = o.reads?.find((r) => r.text && !lost(r.text) && !(o.means && r.text.includes(o.means.text)) && !again(r.text)), word = o.words[0], m = o.means;
  return [
    ...(m ? [{ key: 'means', title: 'What it could mean', text: m.text, ...(m.by === o.outlet ? { own: true } : { by: { name: m.by, url: m.url } }) }] : []),
    ...(about ? [{ key: 'about', title: 'What it is about', text: about.text, by: { name: about.by, url: about.url } }] : []),
    ...(report ? [{ key: report.url, title: `${report.outlet} reports:`, text: report.text!, by: { name: report.outlet, url: report.url } }] : []),
    ...(o.points[0] ? [{ key: 'point', title: 'Good to know', text: o.points[0] }] : []),
    ...(word ? [{ key: 'word', title: word.term, text: word.meaning, word: true }] : []),
  ];
};
/** A sentence that wants something is an argument. One that only tells something is not. */
const argues = (t: string) => claimOf(t) > 0.5;

/** Someone's view. The serif typeface and a drawing in one colour show that it is no news. Editorials stand on light blue paper with black letters. */
export const OpinionCard = memo(function OpinionCard({ item, active, height, onNext }: { item: Opinion; active: boolean; height: number; onNext?: () => void }) {
  const { c, k } = useTheme();
  const full = Math.min(useWindowDimensions().width, MAX_WIDTH), width = full - 2 * SIDE;
  const mark = useStore((s) => markOf(item, s.read));
  const saved = useStore((s) => s.saved.some((x) => x.id === item.id));
  const { markRead, toggleSaved } = useStore.getState();
  const [art, setArt] = useState(0), [panel, setPanel] = useState(0);
  const pager = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const pictures = useStore((s) => s.settings.pictures), [uri, failed] = useAddress(pictures ? [item.picture?.url, item.picture?.back] : []);
  useEffect(() => {
    if (!active) return;
    const t = setTimeout(() => markRead(item.id), 3000);
    return () => clearTimeout(t);
  }, [active, item.id]);
  const mag = item.kind === 'Magazine';
  const bg = mag ? MARKER[item.topic] : c.view, fg = mag ? '#000000' : c.ink, soft = mag ? '#2B2B2B' : c.softView, field = mag ? bg : c.field;
  // The one thing to remember stands right under the headline. A sentence of the piece itself stands in quotation marks.
  const main = item.takeaway ?? cleanStart(pointIn(item.summary, item.headline)), say = item.quoted ? `“${tr(main)}”` : main;
  const whole = without(item.summary, main), brief = shorten(whole, 26), notes = notesOf(item, main), other = item.other;
  const text = (x: number, body: string) => lines(item.headline, x * 1.72 * k, width, 'serifMedium', true) * x * 1.88 * k + (main ? lines(say, x * 1.04 * k, width - 34, 'semi') * x * 1.42 * k + x * 1.36 * k + 36 : 0) + (body ? lines(body, x * k, width, 'serif') * x * 1.42 * k + 10 : 0) + 30;
  const noteTall = (n: Note, x: number) => lines(n.own ? `“${n.text}”` : n.text, x * k, width - 32, 'medium') * x * 1.36 * k + x * 1.4 * k + 30 + (n.by ? 22 * k : 0);
  const otherTall = (x: number) => (other ? lines(other.text, x * k, width - 32, 'semi') * x * 1.36 * k + x * 2.9 * k + 58 : 0);
  // The answer of the other side comes before everything else, so that nobody hears only one of them.
  const under = (x: number, n: number) => (n && other ? otherTall(x) : 0) + notes.slice(0, Math.max(0, other ? n - 1 : n)).reduce((h, y) => h + noteTall(y, x) + 9, 0);
  const sizes = [22, 21, 20, 19, 18, 17, 16.5, 16, 15.5, 15, 14.5, 13.5, 12.5, 11.8], room = height - HEAD - FOOT - 8;
  const small = (x: number) => Math.max(13, Math.min(16.5, x * 0.9));
  // A photo shows something, so it gets room. A drawing is only a sign of the subject and stays small. The words come before both.
  const shape = uri ? { best: Math.min(full * 0.52, height * 0.34), good: Math.max(120, full * 0.36), most: full * 0.64 } : { best: Math.min(132, height * 0.2), good: 92, most: 150 };
  const most = Math.min(2, notes.length + (other ? 1 : 0)), one = Math.min(1, most);
  const plans: { art: number; notes: number; body: string; least: number }[] = [
    { art: shape.best, notes: most, body: whole, least: 17 }, { art: shape.best, notes: one, body: whole, least: 17 }, { art: shape.good, notes: one, body: whole, least: 16 }, { art: shape.good, notes: one, body: brief, least: 15.5 },
    { art: shape.good, notes: 0, body: whole, least: 15.5 }, { art: 0, notes: one, body: brief, least: 15 }, { art: 0, notes: 0, body: whole, least: 15 }, { art: 0, notes: 0, body: brief, least: 13 }, { art: 0, notes: 0, body: '', least: 11.8 },
  ];
  // The drawing gives way first. On very short screens the notes below go too, so the view itself always fits.
  let size = 11.8, shown = 0, body = '', top = 0, fits = false;
  for (const p of plans) {
    const rest = (s: number) => p.art + under(small(s), p.notes) + (other && !p.notes ? 38 : 0), x = fit(sizes, (s) => text(s, p.body) + rest(s), room);
    if (text(x, p.body) + rest(x) > room || x < p.least) continue;
    // What is left goes to the picture, as far as that helps it.
    size = x; fits = true; shown = p.notes; body = p.body; top = p.art ? Math.min(Math.max(p.art, shape.most), p.art + room - text(x, p.body) - rest(x)) : 0;
    break;
  }
  const b = size, n = small(b), answer = !!other && shown > 0, below = notes.slice(0, Math.max(0, other ? shown - 1 : shown));
  const told = new Set(below.map((x) => x.key)), more = hasBehind(item, told);
  const go = (i: number) => {
    pager.current?.scrollTo({ x: i * full, animated: true });
    if (Platform.OS === 'web') setPanel(i);
    if (i) markRead(item.id);
  };
  const inside = (
    <>
      <View style={{ height: HEAD, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: SIDE, paddingTop: 6 }}>
        <View style={{ flex: 1 }}>
          <Txt size={fit([18, 17, 16, 15, 14, 13], (x) => textWidth(item.outlet, x * k, 'extra', true), width - 96 * k)} lh={24} font="extra" tight color={fg} numberOfLines={1}>{item.outlet}</Txt>
          <Txt size={14} lh={19} color={soft} numberOfLines={1}>{[item.kind, byState(ownerOf(item.outlet, item.url)) ? ownerLine(item.outlet, item.url, item.country) : '', item.author === 'Editorial board' ? '' : item.author, item.country ? countryName(item.country) : '', item.author === 'Editorial board' || !item.author ? ago(item.publishedAt) : ''].filter(Boolean).join(', ')}</Txt>
        </View>
        <ReadMark id={item.id} mark={mark} on={fg} />
      </View>
      {top > 60 ? (
        <View style={{ flexGrow: 999, flexShrink: 1, flexBasis: top, maxHeight: Math.max(top, shape.most), minHeight: 0, marginHorizontal: 6, borderRadius: 14, overflow: 'hidden', backgroundColor: field }} onLayout={(e) => setArt(Math.floor(e.nativeEvent.layout.height))}>
          {art > 9 && uri && item.picture ? <Framed picture={item.picture} uri={uri} onError={failed} width={full - 12} height={art} side={SIDE - 6} label={tr(`Picture: ${item.headline}`)} /> : art > 9 ? <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants"><ViewArt item={item} field={field} width={full - 12} height={art} chalk={!mag} /></View> : null}
        </View>
      ) : null}
      <View style={{ paddingHorizontal: SIDE, paddingTop: 16, paddingBottom: 14, gap: 10 }}>
        <Txt size={b * 1.72} lh={b * 1.88} font="serifMedium" tight color={fg} accessibilityRole="header">{item.headline}</Txt>
        {main ? (
          <View style={{ backgroundColor: mag ? '#FFFFFF' : MARKER.world, borderRadius: 14, marginHorizontal: 6 - SIDE, paddingHorizontal: SIDE - 5, paddingTop: 10, paddingBottom: 13, marginVertical: 2 }}>
            <Txt size={Math.max(12, b * 0.86)} lh={Math.max(16.5, b * 1.36)} font="extra" color="#000000">{!argues(main) ? 'In one line' : mag ? 'The big idea' : 'The argument'}</Txt>
            <Txt size={b * 1.04} lh={b * 1.42} font="semi" color="#000000" asIs={item.quoted}>{say}</Txt>
          </View>
        ) : null}
        {body ? <Txt size={b} lh={b * 1.42} font="serif" color={fg}>{body}</Txt> : null}
      </View>
      <View style={{ flex: 1 }} />
      {answer ? (
        <Rise on={active} after={420} style={{ marginHorizontal: SIDE - 6, marginTop: 6 }}>
          <Svg width={28} height={14} viewBox="0 0 28 14" style={{ marginLeft: 22, marginBottom: -1 }}><Path d="M2 14L8 0L26 14Z" fill={mag ? '#FFFFFF' : MARKER.world} /></Svg>
          <View style={{ backgroundColor: mag ? '#FFFFFF' : MARKER.world, borderRadius: 18, paddingHorizontal: 17, paddingTop: 11, paddingBottom: 13 }}>
            <Txt size={n * 0.9} lh={n * 1.4} font="extra" color="#000000">The other side</Txt>
            <Txt size={n} lh={n * 1.36} font="semi" color="#000000">{item.other!.text}</Txt>
            <Press href={item.other!.url} hit={9} label={`Read ${item.other!.outlet}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingTop: 7, alignSelf: 'flex-start' }}>
              <Txt size={n * 0.96} lh={n * 1.4} font="extra" color="#000000" style={{ textDecorationLine: 'underline' }}>Read {item.other!.outlet}</Txt>
              <Out outlet={item.other!.outlet} size={14} color="#000000" weight={2.5} />
            </Press>
          </View>
        </Rise>
      ) : item.other ? (
        <Press href={item.other.url} label={`The other side: read ${item.other.outlet}`} style={{ height: 38, marginHorizontal: SIDE, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Txt size={14.5} lh={20} font="bold" color={fg} numberOfLines={1} style={{ textDecorationLine: 'underline', flexShrink: 1 }}>The other side: {item.other.outlet}</Txt>
          <Out outlet={item.other.outlet} size={14} color={fg} />
        </Press>
      ) : null}
      {below.map((x) => (
        <View key={x.key} style={{ marginHorizontal: SIDE - 6, marginTop: 9, backgroundColor: mag ? paler(bg) : c.onView, borderRadius: 14, paddingHorizontal: 16, paddingTop: 11, paddingBottom: 12, gap: 3 }}>
          {x.word ? <Swatch color={mag ? '#FFFFFF' : MARKER.world} size={n} font="extra">{x.title}</Swatch> : <Txt size={n * 0.9} lh={n * 1.4} font="extra" color={fg}>{x.title}</Txt>}
          <Txt size={n} lh={n * 1.36} font="medium" color={fg} asIs={x.own}>{x.own ? `“${tr(x.text)}”` : x.text}</Txt>
          {x.by ? <Press href={x.by.url} hit={12} label={`Read it at ${x.by.name}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start', maxWidth: '100%', paddingTop: 2 }}><Txt size={13.5} lh={20} font="semi" color={mag ? '#2B2B2B' : soft} numberOfLines={1} style={{ flexShrink: 1 }}>{x.by.name}</Txt><Out outlet={x.by.name} size={12.5} color={mag ? '#2B2B2B' : soft} /></Press> : null}
        </View>
      ))}
    </>
  );
  const view = <View style={[{ width: full, height: height - FOOT }, along()]}>{fits ? inside : <Shrink height={height - FOOT}>{inside}</Shrink>}</View>;
  const paid = isPaid(item.outlet), btn = { width: full < 350 ? 36 : 42, height: 46, alignItems: 'center', justifyContent: 'center' } as const, go1 = panel ? 'Next' : 'Context';
  // The word on the button is as large as the row allows, also on the narrowest phones and in languages with long words.
  const go1Size = fit([15, 14, 13, 12, 11], (x) => textWidth(go1, x * k, 'bold'), full - 2 * SIDE - 3 * btn.width - 47 - 54);
  return (
    <View style={{ height, backgroundColor: bg }}>
      {more ? (
        <ScrollView ref={pager} horizontal pagingEnabled showsHorizontalScrollIndicator={false} scrollEventThrottle={32} style={[{ flex: 1 }, SIDEWAYS]}
          onScroll={(e) => { const i = Math.round(e.nativeEvent.contentOffset.x / full); if (i !== panel && (i === 0 || i === 1)) { setPanel(i); if (i) markRead(item.id); } }}>
          {view}
          <View style={[{ width: full, height: height - FOOT }, along()]}><Behind item={item} shown={told} width={full} height={height - FOOT} bg={mag ? paler(bg) : c.view} chip={mag ? bg : MARKER.world} /></View>
        </ScrollView>
      ) : view}
      <View style={{ height: FOOT, flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: SIDE }}>
        {more ? (
          <Press label={go1} onPress={() => { tick(); if (!panel) go(1); else if (onNext) onNext(); else go(0); }} style={{ backgroundColor: fg, borderRadius: 8, height: 42, paddingLeft: 16, paddingRight: 11, flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 }}>
            <Txt size={go1Size} lh={20} font="bold" color={bg} numberOfLines={1} style={{ flexShrink: 1 }}>{go1}</Txt>
            <Icon name={panel ? 'chevron-down' : 'chevron-right'} size={19} color={bg} weight={2.4} />
          </Press>
        ) : (
          <Press href={item.url} onPress={() => markRead(item.id)} label={`Read it at ${item.outlet}`} style={{ backgroundColor: fg, borderRadius: 8, height: 42, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 }}>
            <Txt size={15} lh={20} font="bold" color={bg} numberOfLines={1}>Read it in full</Txt>
            <Icon name={paid ? 'lock' : 'external-link'} size={16} color={bg} />
          </Press>
        )}
        {more ? <View style={{ flexDirection: 'row', gap: 5, paddingLeft: 8 }} role="group" accessibilityLabel={tr(`Panel ${panel + 1} of 2`)}>{[0, 1].map((i) => <View key={i} style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: fg, opacity: i === panel ? 1 : 0.3 }} />)}</View> : null}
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
